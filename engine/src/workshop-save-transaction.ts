import {validWorkshop} from './workshop-engine';
import type {WorkshopState} from './workshop-engine';

/** Preserve existing V2 save and lock names for all open tabs. */
export const WORKSHOP_SAVE_KEY='monster-apartment:workshop-v2-lab';
export const WORKSHOP_CHANGE_EVENT='moonwork:v2-update';
export const WORKSHOP_SAVE_LOCK='monster-apartment:realtime-workshop-v1';

export type WorkshopStorage=Pick<Storage,'getItem'|'setItem'>;
export type WorkshopWriteStatus=
  'applied'|'unchanged'|'missing'|'corrupt'|'unsupported-version'|'unavailable'|'conflict'|'pending'|'busy'|'error';

/** Compatible decoding, never rewriting or inventing default bytes. */
export type DomainSaveRead<T>=
  |{status:'valid';raw:string;value:T}
  |{status:'confirmed-missing';raw:null}
  |{status:'corrupt'|'unsupported-version';raw:string}
  |{status:'unavailable';raw:undefined};
export function decodeDomainSave<T>(raw:string|null|undefined,version:number,guard:(value:unknown)=>value is T):DomainSaveRead<T>{
  if(raw===undefined)return {status:'unavailable',raw};
  if(raw===null)return {status:'confirmed-missing',raw};
  try{
    const value:unknown=JSON.parse(raw);
    if(value&&typeof value==='object'&&'version' in value&&
      Number.isSafeInteger(value.version)&&value.version!==version)return {status:'unsupported-version',raw};
    return guard(value)?{status:'valid',raw,value}:{status:'corrupt',raw};
  }catch{return {status:'corrupt',raw};}
}
export function readDomainSave<T>(storage:Pick<Storage,'getItem'>,key:string,version:number,guard:(value:unknown)=>value is T):DomainSaveRead<T>{
  try{return decodeDomainSave(storage.getItem(key),version,guard);}
  catch{return {status:'unavailable',raw:undefined};}
}
export type DomainWriteStatus='applied'|'unchanged'|'stale'|'corrupt'|'unavailable'|'failed'|'pending';
/** Caller owns the existing lock and has validated the old domain, or
 * authorized explicit recovery. Classify by verified bytes, not exceptions. */
export function writeDomainSaveLocked<T>(storage:WorkshopStorage,key:string,expectedRaw:string|null,next:T,
  guard:(value:unknown)=>value is T):DomainWriteStatus{
  let after:string;
  try{
    if(!guard(next))return 'corrupt';
    after=JSON.stringify(next);
    if(typeof after!=='string'||!guard(JSON.parse(after)))return 'corrupt';
  }catch{return 'corrupt';}
  try{if(storage.getItem(key)!==expectedRaw)return 'stale';}
  catch{return 'unavailable';}
  if(after===expectedRaw)return 'unchanged';
  try{storage.setItem(key,after);}catch{/* Classify by actual stored bytes below. */}
  try{
    const actual=storage.getItem(key);
    return actual===after?'applied':actual===expectedRaw?'failed':'pending';
  }catch{return 'pending';}
}
export function parseWorkshopSnapshot(raw:string|null):WorkshopState|null{
  const decoded=decodeDomainSave(raw,2,validWorkshop);
  return decoded.status==='valid'?decoded.value:null;
}

/** A new identity namespace prevents a restored high-water mark from
 * matching a device quote from before recovery. Only call at an authorized
 * primary creation/replacement while holding the shared save lock.
 * The optional explicit token keeps unit tests deterministic. A failed UUID
 * generation/validation aborts before writing, with no unsafe fallback. */
export function beginWorkshopDeviceEpoch(world:WorkshopState,epoch:string=crypto.randomUUID()):WorkshopState{
  const next={...world,deviceEpoch:epoch};
  if(epoch===world.deviceEpoch||!validWorkshop(next))throw Error('Invalid workshop device epoch');
  return next;
}

/** Call while holding WORKSHOP_SAVE_LOCK, never with a stale snapshot. */
export function writeWorkshopSnapshot(
  storage:WorkshopStorage,expectedRaw:string|null,next:WorkshopState
):'applied'|'unchanged'|'missing'|'conflict'|'pending'|'unavailable'|'error'{
  if(expectedRaw===null)return 'missing';
  const status=writeDomainSaveLocked(storage,WORKSHOP_SAVE_KEY,expectedRaw,next,validWorkshop);
  return status==='stale'?'conflict':status==='corrupt'||status==='failed'?'error':status;
}

type LockedResult<T>=
  |{status:'ok';value:T}
  |{status:'busy'|'unavailable'|'error'};

/** Web Locks is the shared cross-tab exclusion primitive.
 * Fail closed if missing: localStorage compare-and-set isn't atomic. */
export async function withWorkshopSaveLock<T>(
  locks:LockManager|null|undefined,action:()=>T,
  options:{ifAvailable?:boolean}={}
):Promise<LockedResult<T>>{
  if(!locks)return {status:'unavailable'};
  try{
    return await locks.request(
      WORKSHOP_SAVE_LOCK,
      {ifAvailable:Boolean(options.ifAvailable)},
      lock=>lock
        ?({status:'ok',value:action()} as const)
        :({status:'busy'} as const)
    );
  }catch{return {status:'error'};}
}

/** Read latest, reduce, validate and write once while holding the lock. */
export async function transactWorkshopSave(
  storage:WorkshopStorage,locks:LockManager|null|undefined,
  reducer:(current:WorkshopState)=>WorkshopState,
  onApplied?:()=>void,options:{ifAvailable?:boolean}={}
):Promise<WorkshopWriteStatus>{
  const result=await withWorkshopSaveLock(locks,()=>{
    const read=readDomainSave(storage,WORKSHOP_SAVE_KEY,2,validWorkshop);
    if(read.status!=='valid')return read.status==='confirmed-missing'?'missing':read.status;
    const next=reducer(read.value);
    if(next===read.value)return 'unchanged' as const;
    const status=writeWorkshopSnapshot(storage,read.raw,next);
    if(status==='applied'){
      try{onApplied?.();}catch{/* A notification cannot undo a write. */}
    }
    return status;
  },options);
  return result.status==='ok'?result.value:result.status;
}

/** Shared notification bridge, not a store or a mutation path. Every
 * subscriber rereads authoritative bytes; event.newValue is never state.
 * Visible resume handles missed/throttled events and bfcache restoration. */
export type SaveNotificationSource='storage'|'local'|'resume';
export function subscribeSaveNotifications(
  keys:readonly string[],events:readonly string[],
  onChange:(source:SaveNotificationSource)=>void
):()=>void{
  const storage=(event:StorageEvent)=>{
    if(event.storageArea&&event.storageArea!==window.localStorage)return;
    if(event.key===null||keys.includes(event.key))onChange('storage');
  };
  const local=()=>onChange('local');
  const resume=()=>onChange('resume');
  const visibility=()=>{if(!document.hidden)resume();};
  window.addEventListener('storage',storage);
  for(const event of events)window.addEventListener(event,local);
  window.addEventListener('pageshow',resume);
  window.addEventListener('focus',resume);
  document.addEventListener('visibilitychange',visibility);
  return ()=>{
    window.removeEventListener('storage',storage);
    for(const event of events)window.removeEventListener(event,local);
    window.removeEventListener('pageshow',resume);
    window.removeEventListener('focus',resume);
    document.removeEventListener('visibilitychange',visibility);
  };
}
