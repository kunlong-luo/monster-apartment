/**
 * Recoverable, two-key summon settlement for browsers using localStorage.
 *
 * localStorage.setItem is atomic PER KEY, not across two keys. A small
 * write-ahead journal lets the next game read resolve interrupted writes.
 * Never silently overwrite a third state that does not match the journal.
 *
 * All recovery and writes use the existing workshop Web Lock. Readers never
 * recover or expose a partial settlement during render. The journal still
 * protects crashes between individual localStorage writes.
 */
import {withWorkshopSaveLock,subscribeSaveNotifications} from '../../../engine/src/workshop-save-transaction';
import {validGachaState} from '../summon/gacha-model';
import {validCharacterCollection} from '../../core/character-collection';
export const SUMMON_GACHA_KEY='monster-apartment:gacha-v2';
export const SUMMON_COLLECTION_KEY='monster-apartment:character-collection:v1';
export const PENDING_SUMMON_KEY='monster-apartment:summon-settlement:v1';

export type SummonStoragePair={gacha:string|null;collection:string|null};
type StoredSettlement={
  version:1;
  before:SummonStoragePair;
  after:{gacha:string;collection:string};
};
export type SettlementOutcome='applied'|'failed'|'pending';

function rawOrNull(value:unknown):value is string|null{
  return value===null||typeof value==='string';
}
/** Decode without rewriting historical bytes. Missing is distinct from invalid. */
function decodeRaw<T>(raw:string|null,guard:(v:unknown)=>v is T):T|null{
  if(raw===null)return null;
  try{const value:unknown=JSON.parse(raw);return guard(value)?value:null;}
  catch{return null;}
}
function pairStatus(pair:SummonStoragePair):'ok'|'corrupt'|'conflict'{
  const gacha=decodeRaw(pair.gacha,validGachaState);
  const collection=decodeRaw(pair.collection,validCharacterCollection);
  if((pair.gacha!==null&&!gacha)||(pair.collection!==null&&!collection))return 'corrupt';
  if(gacha&&!collection&&(gacha.totalSummons>0||gacha.history.length>0||gacha.ownedIds.length>0))return 'conflict';
  if(collection&&!gacha&&(collection.draws.length>0||collection.shards>0||collection.inventory.length>0||Object.keys(collection.equipped).length>0))return 'conflict';
  return 'ok';
}
/** Call inside the common lock for mutations. Storage exceptions propagate
 * to the existing fail-closed transaction entry; never synthesize a new save. */
export function summonPairStatus(pair:SummonStoragePair=readPair()):'ok'|'corrupt'|'conflict'{
  return pairStatus(pair);
}
function validSettlement(value:unknown):value is StoredSettlement{
  if(value===null||typeof value!=='object')return false;
  const s=value as Partial<StoredSettlement>;
  if(s.version!==1||!s.before||!s.after)return false;
  return rawOrNull(s.before.gacha)&&rawOrNull(s.before.collection)&&
    typeof s.after.gacha==='string'&&typeof s.after.collection==='string'&&
    pairStatus(s.before)!=='corrupt'&&pairStatus(s.after)==='ok';
}
function readPair():SummonStoragePair{
  return {
    gacha:window.localStorage.getItem(SUMMON_GACHA_KEY),
    collection:window.localStorage.getItem(SUMMON_COLLECTION_KEY),
  };
}
function equals(a:SummonStoragePair,b:SummonStoragePair):boolean{
  return a.gacha===b.gacha&&a.collection===b.collection;
}
function restore(key:string,raw:string|null){
  if(raw===null)window.localStorage.removeItem(key);
  else window.localStorage.setItem(key,raw);
}

/**
 * Roll back an interrupted partial write. If BOTH target keys were saved,
 * finalize the committed operation instead; its draw must not be rerolled.
 * When restoration or journal cleanup fails, return false so all writers
 * refuse to modify existing player saves.
 */
function recoverPendingSummonLocked():boolean{
  if(typeof window==='undefined')return false;
  try{
    const raw=window.localStorage.getItem(PENDING_SUMMON_KEY);
    if(raw===null)return true;
    const value:unknown=JSON.parse(raw);
    if(!validSettlement(value))return false;
    const actual=readPair();
    const {before,after}=value;
    // Other game actions, including a competing browser tab, may have
    // changed one store. Do not clobber values outside this settlement.
    if(![before.gacha,after.gacha].includes(actual.gacha)||
       ![before.collection,after.collection].includes(actual.collection))return false;
    if(!equals(actual,after)&&!equals(actual,before)){
      if(actual.collection!==before.collection)restore(SUMMON_COLLECTION_KEY,before.collection);
      if(actual.gacha!==before.gacha)restore(SUMMON_GACHA_KEY,before.gacha);
      if(!equals(readPair(),before))return false;
    }
    window.localStorage.removeItem(PENDING_SUMMON_KEY);
    return window.localStorage.getItem(PENDING_SUMMON_KEY)===null;
  }catch{return false;}
}

/**
 * Called only inside withSummonSave, holding the shared lock.
 * A failed write is safe to retry only after journal recovery succeeds.
 * The 'pending' state means we cannot prove rollback/commit completion:
 * callers MUST NOT award another card or start another transaction.
 */
export function commitSummonTransaction(
  before:SummonStoragePair,after:{gacha:string;collection:string},
):SettlementOutcome{
  if(typeof window==='undefined')return 'pending';
  try{
    if(window.localStorage.getItem(PENDING_SUMMON_KEY)!==null)return 'pending';
    if(!equals(readPair(),before))return 'failed'; // stale state, retry with fresh state
    const pending:StoredSettlement={version:1,before,after};
    if(!validSettlement(pending)||pairStatus(before)!=='ok')return 'failed';
    const journal=JSON.stringify(pending);
    window.localStorage.setItem(PENDING_SUMMON_KEY,journal);
    if(window.localStorage.getItem(PENDING_SUMMON_KEY)!==journal)return 'pending';
    window.localStorage.setItem(SUMMON_COLLECTION_KEY,after.collection);
    window.localStorage.setItem(SUMMON_GACHA_KEY,after.gacha);
    if(!equals(readPair(),after))return 'pending';
    window.localStorage.removeItem(PENDING_SUMMON_KEY);
    return window.localStorage.getItem(PENDING_SUMMON_KEY)===null?'applied':'pending';
  }catch{
    // Marker removal can fail AFTER both keys were committed. Preserve that
    // result rather than reporting a false failure and risking a duplicate draw.
    if(!recoverPendingSummonLocked())return 'pending';
    try{
      const actual=readPair();
      return equals(actual,after)?'applied':equals(actual,before)?'failed':'pending';
    }catch{return 'pending';}
  }
}

/** Render-safe read: a journal is not permission to recover. */
export function readSettledSummonKey(key:string):string|null{
  if(typeof window==='undefined')return null;
  const storage=window.localStorage;
  if(storage.getItem(PENDING_SUMMON_KEY)!==null)throw Error('Summon settlement pending');
  const raw=storage.getItem(key);
  if(raw===null&&pairStatus(readPair())!=='ok')throw Error('Summon save pair cannot prove a new save');
  if(storage.getItem(PENDING_SUMMON_KEY)!==null)throw Error('Summon settlement pending');
  return raw;
}

export const SUMMON_GACHA_EVENT='monster-apartment:gacha-updated';
export const SUMMON_COLLECTION_EVENT='monster-apartment:collection-updated';
function notifySummonStores(){
  for(const name of [SUMMON_GACHA_EVENT,SUMMON_COLLECTION_EVENT]){
    try{window.dispatchEvent(new Event(name));}catch{/* Observer failure is not a write failure. */}
  }
}

/** No independent mutex or unlocked fallback. All reducers are synchronous
 * inside the same existing cross-tab lock as workshop and character lore. */
export async function withSummonSave<T>(action:()=>T,fallback:T,pendingFallback:T=fallback):Promise<T>{
  if(typeof window==='undefined')return fallback;
  const result=await withWorkshopSaveLock(navigator.locks,()=>{
    const hadJournal=window.localStorage.getItem(PENDING_SUMMON_KEY)!==null;
    if(!recoverPendingSummonLocked())return pendingFallback;
    try{return action();}
    finally{
      // A failed notification or subsequent read cannot undo a committed write.
      try{if(hadJournal||window.localStorage.getItem(PENDING_SUMMON_KEY)!==null)notifySummonStores();}
      catch{/* Storage may have become inaccessible after the write. */}
    }
  });
  return result.status==='ok'?result.value:fallback;
}
export function recoverPendingSummon():Promise<boolean>{
  return withSummonSave(()=>true,false);
}

let recovery:Promise<boolean>|null=null;
function requestRecovery(){
  try{
    if(recovery||window.localStorage.getItem(PENDING_SUMMON_KEY)===null)return;
    recovery=recoverPendingSummon().finally(()=>{recovery=null;});
  }catch{/* Storage is unavailable; reads and writes remain guarded. */}
}
/** The external-store subscription is installed after render. Only this
 * lifecycle/event path may schedule recovery; snapshot reads stay pure. */
export function subscribeSummonStorage(callback:()=>void):()=>void{
  const unsubscribe=subscribeSaveNotifications(
    [SUMMON_GACHA_KEY,SUMMON_COLLECTION_KEY,PENDING_SUMMON_KEY],
    [SUMMON_GACHA_EVENT,SUMMON_COLLECTION_EVENT],
    source=>{
      callback();
      // Recheck the journal after storage or resume notifications. Same-tab
      // notifications may occur inside a held lock; do not recursively recover.
      if(source!=='local')requestRecovery();
    }
  );
  requestRecovery();
  return unsubscribe;
}
