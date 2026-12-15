/**
 * Monster Apartment - Gothic Moonlit Summoning (契约召唤) Engine
 * Implements full 1:1 gacha simulation with exact probability table,
 * pity counter, currency exchange, history logging, and apartment resident sync.
 */

import { COLLECTION_KEY, decodeCollection } from '../game/character-collection-store';
import {SUMMON_GACHA_KEY,SUMMON_GACHA_EVENT,SUMMON_COLLECTION_EVENT,commitSummonTransaction,readSettledSummonKey,withSummonSave,summonPairStatus} from '../game/summon-transaction';
import {decodeCharacterLife,readLifeSnapshot} from '../game/character-life-store';
import {WORKSHOP_SAVE_KEY,parseWorkshopSnapshot,writeDomainSaveLocked} from '../../../engine/src/workshop-save-transaction';
import {CHARACTER_CARDS,validCharacterCollection} from '../../core/character-collection';

import {GACHA_CHARACTERS,GACHA_POOLS,INITIAL_GACHA_STATE,validGachaState} from './gacha-model';
import type {GachaState,SummonableCharacter,SummonRecord} from './gacha-model';
export * from './gacha-model';
export const GACHA_STATE_KEY = SUMMON_GACHA_KEY;

export function gachaSaveStatus(): 'ok'|'corrupt'|'unavailable'{
  if(typeof window==='undefined')return 'unavailable';
  let raw:string|null;
  try{raw=readSettledSummonKey(GACHA_STATE_KEY);}
  catch{return 'unavailable';}
  if(raw===null)return 'ok';
  try{return validGachaState(JSON.parse(raw))?'ok':'corrupt';}
  catch{return 'corrupt';}
}
function readValidGacha(raw=readSettledSummonKey(GACHA_STATE_KEY)):GachaState|null{
  if(raw===null)return INITIAL_GACHA_STATE;
  const parsed:unknown=JSON.parse(raw);
  return validGachaState(parsed)?parsed:null;
}
/** Re-read both authoritative progress sources under the existing shared lock.
 * Neither a stale render nor a competing claimant can manufacture a reward. */
export type GachaWriteOutcome='applied'|'duplicate'|'unavailable'|'pending'|'failed'|'stale'|'corrupt';
type ProgressTicketResult={status:GachaWriteOutcome;granted:number};
/** Read-only projection shared by the order panel and the locked claimant.
 * The existing combined high-water mark is authoritative, including after
 * workshop recovery. This is not a per-order ledger or a new grant rule. */
export function progressTicketEligibility(completed:number,visited:number,state:GachaState){
  const eligible=Math.min(1000,completed+Math.min(4,visited));
  const credited=state.claimedProgressRewards.reduce((highest,n)=>
    Number.isSafeInteger(n)?Math.max(highest,n):highest,0);
  return {eligible,credited,available:Math.max(0,eligible-credited)};
}
export function claimProgressTicketsResult():Promise<ProgressTicketResult>{
  return withSummonSave<ProgressTicketResult>(()=>{
    const raw=readSettledSummonKey(GACHA_STATE_KEY);
    const current=readValidGacha(raw);
    const workshop=parseWorkshopSnapshot(window.localStorage.getItem(WORKSHOP_SAVE_KEY));
    const life=decodeCharacterLife(readLifeSnapshot());
    if(!current||!workshop||life.status!=='ok')return {status:'unavailable',granted:0};
    const {eligible,available:grant}=progressTicketEligibility(workshop.completed,life.progress.visited.length,current);
    if(grant===0)return {status:'duplicate',granted:0};
    if(!Number.isSafeInteger(current.tickets+grant))return {status:'failed',granted:0};
    const markers=current.claimedProgressRewards.filter(n=>Number.isSafeInteger(n)&&n<0);
    const status=saveGachaStateLocked({...current,tickets:current.tickets+grant,
      claimedProgressRewards:[...markers,eligible]},raw);
    return {status,granted:status==='applied'?grant:0};
  },{status:'unavailable',granted:0},{status:'pending',granted:0});
}
export async function claimProgressTickets():Promise<number>{
  return (await claimProgressTicketsResult()).granted;
}

export function claimTrialTicketResult():Promise<GachaWriteOutcome>{
  return withSummonSave<GachaWriteOutcome>(()=>{
    const raw=readSettledSummonKey(GACHA_STATE_KEY);
    const state=readValidGacha(raw);
    if(!state)return 'corrupt';
    if(state.claimedProgressRewards.includes(-1))return 'duplicate';
    return saveGachaStateLocked({...state,tickets:state.tickets+1,
      claimedProgressRewards:[...state.claimedProgressRewards,-1]},raw);
  },'unavailable','pending');
}
export async function claimTrialTicket():Promise<boolean>{
  return (await claimTrialTicketResult())==='applied';
}
export function readGachaState():GachaState{
  if(typeof window==='undefined')return INITIAL_GACHA_STATE;
  try{return readValidGacha()??INITIAL_GACHA_STATE;}
  catch{return INITIAL_GACHA_STATE;}
}
function saveGachaStateLocked(state:GachaState,raw:string|null):GachaWriteOutcome{
  if(summonPairStatus()!=='ok')return 'unavailable';
  const write=writeDomainSaveLocked(window.localStorage,GACHA_STATE_KEY,raw,state,validGachaState);
  if(write==='unchanged')return 'duplicate';
  if(write!=='applied')return write;
  try{window.dispatchEvent(new Event(SUMMON_GACHA_EVENT));}
  catch{/* The save succeeded even if a UI observer failed. */}
  return 'applied';
}
export function selectGachaPoolResult(id:string):Promise<GachaWriteOutcome>{
  if(!GACHA_POOLS.some(pool=>pool.id===id))return Promise.resolve('failed');
  return withSummonSave<GachaWriteOutcome>(()=>{
    const raw=readSettledSummonKey(GACHA_STATE_KEY);
    const current=readValidGacha(raw);
    if(!current||summonPairStatus()!=='ok')return 'unavailable';
    return current.activePoolId===id?'duplicate':saveGachaStateLocked({...current,activePoolId:id},raw);
  },'unavailable','pending');
}
export async function selectGachaPool(id:string):Promise<boolean>{
  const status=await selectGachaPoolResult(id);
  return status==='applied'||status==='duplicate';
}

/**
 * Execute a single gacha pull based on the official probability table
 * and pity system.
 */
export function rollSingleGacha(
  state: GachaState,
  _poolId: string,
  forceAtLeastSR: boolean = false
): { character: SummonableCharacter; nextPity: number } {
  let pity = state.pityCountdown;
  let chosen: SummonableCharacter;

  // Hard pity trigger (pity reached 1)
  if (pity <= 1) {
    // Disclosed hard-pity split: 50% Mythic, 50% Legend, same in every visual theme.
    const ssrPool = GACHA_CHARACTERS.filter((c) => c.rarity.startsWith('SSR'));
    const isUp = Math.random() < 0.5;
    if (isUp) {
      chosen = GACHA_CHARACTERS.find((c) => c.id === 'yuesha-eclipse')!;
    } else {
      const otherSSR = ssrPool.filter((c) => c.id !== 'yuesha-eclipse');
      chosen = otherSSR[Math.floor(Math.random() * otherSSR.length)];
    }
    pity = 90;
    return { character: chosen, nextPity: pity };
  }

  // Standard roll
  const rand = Math.random() * 100;

  if (rand < 1.0) {
    // SSR Mythic (1.00%)
    chosen = GACHA_CHARACTERS.find((c) => c.id === 'yuesha-eclipse')!;
    pity = 90;
  } else if (rand < 6.0) {
    // SSR Legend (5.00%)
    const ssrLegends = GACHA_CHARACTERS.filter((c) => c.rarity === 'SSR-Legend');
    chosen = ssrLegends[Math.floor(Math.random() * ssrLegends.length)];
    pity = 90;
  } else if (rand < 23.0 || forceAtLeastSR) {
    // SR Elite (17.00%)
    const srList = GACHA_CHARACTERS.filter((c) => c.rarity === 'SR');
    chosen = srList[Math.floor(Math.random() * srList.length)];
    pity = Math.max(1, pity - 1);
  } else if (rand < 54.0) {
    // R Rare (31.00%)
    const rList = GACHA_CHARACTERS.filter((c) => c.rarity === 'R');
    chosen = rList[Math.floor(Math.random() * rList.length)];
    pity = Math.max(1, pity - 1);
  } else {
    // N Common (46.00%)
    const nList = GACHA_CHARACTERS.filter((c) => c.rarity === 'N');
    chosen = nList[Math.floor(Math.random() * nList.length)];
    pity = Math.max(1, pity - 1);
  }

  return { character: chosen, nextPity: pity };
}

/**
 * Perform a 1-pull or 10-pull and return the updated state & generated records.
 */
type SummonResult={success:boolean;characters:SummonableCharacter[];error?:string;newState?:GachaState;pending?:true};
const PENDING_DRAW:SummonResult={success:false,characters:[],pending:true,error:'召唤结算暂未确认；请刷新核对余额与历史，不要重复召唤。'};
export function executeSummon(count:1|10,poolId='mythic-eclipse'):Promise<SummonResult>{
  // Reject invalid commands before locking, recovering, drawing or writing.
  if(count!==1&&count!==10)return Promise.resolve({success:false,characters:[],error:'召唤次数无效；未消耗资源。'});
  if(!GACHA_POOLS.some(pool=>pool.id===poolId))return Promise.resolve({success:false,characters:[],error:'召唤卡池无效；未消耗资源。'});
  return withSummonSave<SummonResult>(()=>executeSummonLocked(count,poolId),
    {success:false,characters:[],error:'召唤存档暂不可用，或浏览器不支持安全事务；请检查存储。'},PENDING_DRAW);
}
function executeSummonLocked(count:1|10,poolId:string):SummonResult{
  if(gachaSaveStatus()!=='ok')return {success:false,characters:[],error:'召唤存档不可读取；为保护已有进度，操作已停止。'};
  // Both original saves are read after acquiring the shared lock, before RNG.
  // Keep the journal precondition as protection against external storage edits.
  let previousGacha:string|null;
  let previousCollection:string|null;
  try{
    previousGacha=window.localStorage.getItem(GACHA_STATE_KEY);
    previousCollection=window.localStorage.getItem(COLLECTION_KEY);
  }catch{return {success:false,characters:[],error:'召唤或角色收藏存档无法读取，结算已停止。'};}
  const currentCollection=decodeCollection(previousCollection);
  if(currentCollection.status!=='ok')return {success:false,characters:[],error:'角色收藏存档已损坏或不可用；不会消耗资源。'};
  let parsed:unknown;
  try{parsed=previousGacha===null?INITIAL_GACHA_STATE:JSON.parse(previousGacha);}
  catch{return {success:false,characters:[],error:'召唤存档无法解析，结算已停止。'};}
  if(!validGachaState(parsed))
    return {success:false,characters:[],error:'召唤存档校验失败，结算已停止。'};
  if(summonPairStatus({gacha:previousGacha,collection:previousCollection})!=='ok')
    return {success:false,characters:[],error:'召唤与收藏存档存在缺失冲突，已暂停结算以保护原始进度。'};
  const current=parsed;
  const pool = GACHA_POOLS.find((p) => p.id === poolId);
  if(!pool)return {success:false,characters:[],error:'召唤卡池无效；未消耗资源。'};

  // Currency deduction: Prefer tickets first, then blood crystals
  const ticketsToUse = Math.min(current.tickets, count);
  let crystalsToUse = 0;

  if (current.tickets < count) {
    const needed = count - ticketsToUse;
    const crystalCost = needed * 160;
    if (current.crystals < crystalCost) {
      return {
        success: false,
        characters: [],
        error: `契约信物与血晶不足！还需要 ${needed} 张信物或 ${crystalCost} 颗血晶。`,
      };
    }
    crystalsToUse = crystalCost;
  }

  const results: SummonableCharacter[] = [];
  let currentPity = current.pityCountdown;
  let hasSRorAbove = false;

  for (let i = 0; i < count; i++) {
    const isLastDraw = i === count - 1;
    // Guaranteed SR rule on 10th draw if no SR/SSR was pulled yet
    const forceSR = count === 10 && isLastDraw && !hasSRorAbove;
    const { character, nextPity } = rollSingleGacha(
      { ...current, pityCountdown: currentPity },
      poolId,
      forceSR
    );
    if(!character||!character.baseCardKey||character.id!==character.baseCardKey||
      !CHARACTER_CARDS.some(card=>card.key===character.baseCardKey))
      return {success:false,characters:[],error:'契约卡定义不可读取；未消耗资源。'};
    results.push(character);
    currentPity = nextPity;
    if (character.rarity === 'SSR-Mythic' || character.rarity === 'SSR-Legend' || character.rarity === 'SR') {
      hasSRorAbove = true;
    }
  }

  // Create new history records
  const now = Date.now();
  const newRecords: SummonRecord[] = results.map((c, idx) => ({
    id: `rec-${now}-${current.totalSummons+idx}`,
    timestamp: now,
    poolId: pool.id,
    poolName: pool.name,
    characterId: c.id,
    name: c.name,
    title: c.title,
    rarity: c.rarity,
    rarityZh: c.rarityZh,
  }));

  const updatedOwned = Array.from(new Set([...current.ownedIds, ...results.map((c) => c.id)]));

  const nextState: GachaState = {
    ...current,
    tickets: current.tickets - ticketsToUse,
    crystals: current.crystals - crystalsToUse,
    pityCountdown: currentPity,
    totalSummons: current.totalSummons + count,
    history: [...newRecords, ...current.history].slice(0, 100),
    ownedIds: updatedOwned,
  };

  // A single RNG result owns the visual reveal AND the collected card. Never
  // pre-pull an unrelated item, and never consume tickets on an error.
  const collection=currentCollection.collection;
  const draws=collection.draws.slice();
  let shards=collection.shards;
  for(let i=0;i<results.length;i++){
    const character=results[i];
    if(!character.baseCardKey||character.baseCardKey!==character.id)
      return {success:false,characters:[],error:'契约卡定义不可读取；未消耗资源。'};
    const card=character.baseCardKey;
    const duplicate=draws.includes(card);
    draws.push(card);
    const tier=CHARACTER_CARDS.find(entry=>entry.key===card)?.tier;
    if(tier===undefined)return {success:false,characters:[],error:'契约卡定义不可读取；未消耗资源。'};
    const awardedShards=1+(duplicate?tier:0);
    shards+=awardedShards;
    // Within ten-pulls, earlier cards are already owned for later cards.
    // Never mutate a shared static catalogue entry.
    results[i]={...character,firstAcquired:!duplicate,awardedShards};
  }
  // Journal both keys BEFORE modifying either one. A crash after only one
  // write is recoverable on the next read; a completed write is not rerolled.
  const nextCollection={...collection,draws,shards};
  // Validate only the new batch, never require historical keys to have equal counts.
  if(results.length!==count||newRecords.length!==count||draws.length!==collection.draws.length+count||
    results.some((card,index)=>card.id!==newRecords[index].characterId||card.baseCardKey!==draws[collection.draws.length+index])||
    shards-collection.shards!==results.reduce((sum,card)=>sum+(card.awardedShards??0),0)||
    !validGachaState(nextState)||!validCharacterCollection(nextCollection))
    return {success:false,characters:[],error:'召唤存档容量或数值超过有效范围；未消耗资源。'};
  const settled=commitSummonTransaction(
    {gacha:previousGacha,collection:previousCollection},
    {gacha:JSON.stringify(nextState),collection:JSON.stringify(nextCollection)}
  );
  if(settled==='pending')
    return PENDING_DRAW;
  if(settled==='failed')
    return {success:false,characters:[],error:'本地存储写入失败或存档已更新；未确认召唤，请检查存储空间后重试。'};
  try{
    window.dispatchEvent(new Event(SUMMON_COLLECTION_EVENT));
    window.dispatchEvent(new Event(SUMMON_GACHA_EVENT));
  }catch{/* Settlement was saved; UI observers can refresh the next snapshot. */}
  return { success: true, characters: results, newState: nextState };
}

