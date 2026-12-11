/**
 * Monster Apartment - Gothic Moonlit Summoning (契约召唤) Engine
 * Implements full 1:1 gacha simulation with exact probability table,
 * pity counter, currency exchange, history logging, and apartment resident sync.
 */

import type { CardKey } from '../../core/character-collection';
import { COLLECTION_KEY, decodeCollection } from '../game/character-collection-store';
import {SUMMON_GACHA_KEY,SUMMON_GACHA_EVENT,SUMMON_COLLECTION_EVENT,commitSummonTransaction,readSettledSummonKey,withSummonSave} from '../game/summon-transaction';
import {decodeCharacterLife,readLifeSnapshot} from '../game/character-life-store';
import {WORKSHOP_SAVE_KEY,parseWorkshopSnapshot} from '../../../engine/src/workshop-save-transaction';
import {CHARACTER_CARDS,validCharacterCollection} from '../../core/character-collection';
import {CHARACTER_NAMES} from '../../core/character-life';

export type GachaRarity = 'SSR-Mythic' | 'SSR-Legend' | 'SR' | 'R' | 'N';

export interface SummonableCharacter {
  id: string;
  name: string;
  title: string;
  epithet: string;
  rarity: GachaRarity;
  rarityZh: string;
  rate: number; // percentage (e.g. 1.00)
  avatar: string;
  quote: string;
  bio: string;
  isUp?: boolean;
  baseCardKey?: CardKey;
  /** Per-draw information returned only after saving, not on catalog entries. */
  firstAcquired?: boolean;
  awardedShards?: number;
}

const CARD_PRESENTATION = {
  'yuesha-eclipse': {epithet:'神话 · 月蚀',
    rarity:'SSR-Mythic',rarityZh:'SSR 神话',avatar:'/art/characters/yuesha/yuesha-avatar-v3.webp',
    quote:'沉入永夜吧—— 这一次，换我来拥抱你。',
    bio:'月夜魔女的珍藏契约，拥有红色神话品阶。' },
  'yuesha-vow': {epithet:'传说 · 誓约',
    rarity:'SSR-Legend',rarityZh:'SSR 传说',avatar:'/art/characters/yuesha/yuesha-portrait-v3.webp',
    quote:'契约已成，星月为证。',bio:'月纱与旅人相遇时的誓约。' },
  'cinder-ember': {epithet:'史诗 · 锻造',
    rarity:'SR',rarityZh:'SR 精英',avatar:'/art/characters/cinder/face.webp',
    quote:'炉膛里的火还热着！',bio:'工坊的晶核锻造大师。' },
  'fern-spring': {epithet:'稀有 · 园艺',
    rarity:'R',rarityZh:'R 稀有',avatar:'/art/characters/fern/face.webp',
    quote:'植物是不会说谎的。',bio:'能听懂植物低语的园艺师。' },
  'brook-tide': {epithet:'普通 · 水汽',
    rarity:'N',rarityZh:'N 常规',avatar:'/art/characters/brook/face.webp',
    quote:'水汽管道今天一切正常！',bio:'活泼的水汽工匠。' },
} satisfies Record<CardKey,Pick<SummonableCharacter,'epithet'|'rarity'|'rarityZh'|'avatar'|'quote'|'bio'>>;

/** Preserve the original high-to-low presentation order; settlement is unchanged. */
export const GACHA_CHARACTERS: readonly SummonableCharacter[] = [...CHARACTER_CARDS].reverse().map(card=>({
  id:card.key,baseCardKey:card.key,name:CHARACTER_NAMES[card.character],title:card.title,rate:card.weight,
  ...CARD_PRESENTATION[card.key],
}));

export interface SummonRecord {
  id: string;
  timestamp: number;
  poolId: string;
  poolName: string;
  characterId: string;
  name: string;
  title: string;
  rarity: GachaRarity;
  rarityZh: string;
}

export interface GachaPool {
  id: string;
  name: string;
  badge: string;
  subname: string;
  remainingDays: number;
  bgQuote: string;
  bannerTitle: string;
  bannerSub: string;
  dateRange: string;
  avatar: string;
}

/** Five distinct visual themes share one disclosed probability table. Neither
 * dates nor rate-ups are simulated without an actual event backend. */
export const GACHA_POOLS: readonly GachaPool[] = [
  {id:'mythic-eclipse',name:'神话 · 月蚀',badge:'常驻',subname:'月纱 · 红色神话',
    remainingDays:0,bgQuote:'月影之下，古老的誓约苏醒。',
    bannerTitle:'神话 · 月蚀',bannerSub:'当月光被吞噬，唯有你仍在我眼中。',
    dateRange:'长期开放 · 基础神话概率 1%',avatar:CARD_PRESENTATION['yuesha-eclipse'].avatar},
  {id:'red-moon-invitation',name:'红月之邀',badge:'主题',subname:'红月契约展示',
    remainingDays:0,bgQuote:'沉入永夜吧——换我来拥抱你。',
    bannerTitle:'红月 · 晚宴之邀',bannerSub:'玫瑰为夜色而盛放。',
    dateRange:'长期开放 · 概率同主池',avatar:'/art/characters/yuesha/yuesha-bust-v3.webp'},
  {id:'eternal-struggle',name:'赤焰工坊',badge:'主题',subname:'炽角 · 炉火余烬',
    remainingDays:0,bgQuote:'每一抹微光都是恩赐。',
    bannerTitle:'赤焰 · 熔炉誓约',bannerSub:'炽角与赤焰铠兽的古老盟约。',
    dateRange:'长期开放 · 概率同主池',avatar:CARD_PRESENTATION['cinder-ember'].avatar},
  {id:'bond-echo',name:'荆棘回响',badge:'主题',subname:'青枝 · 春芽誓约',
    remainingDays:0,bgQuote:'月光仍记得你的声音。',
    bannerTitle:'荆棘 · 春芽誓约',bannerSub:'青枝与花木古灵守护月光温室。',
    dateRange:'长期开放 · 无自选概率提升',avatar:CARD_PRESENTATION['fern-spring'].avatar},
  {id:'memory-remnant',name:'潮汐来信',badge:'主题',subname:'泉泡 · 水汽调谐',
    remainingDays:0,bgQuote:'尘封的记忆再次苏醒。',
    bannerTitle:'潮汐 · 皎月来信',bannerSub:'泉泡在银月之下听见霜狼的低语。',
    dateRange:'长期开放 · 概率同主池',avatar:CARD_PRESENTATION['brook-tide'].avatar},
];

export interface GachaState {
  version: 2;
  tickets: number; // 召唤券（契约信物），新档 3
  crystals: number; // 历史血晶，新档 0；保留旧余额与原支付规则
  moonstones: number; // 历史月光石，新档 0；保留旧余额
  pityCountdown: number; // 距离必得 SSR 剩余次数（新档 90）
  totalSummons: number; // 累计召唤次数
  history: SummonRecord[]; // 召唤记录
  ownedIds: string[]; // 已获得的角色 ID
  claimedProgressRewards: number[]; // 已领取的收集进度奖励节点
  activePoolId: string;
}

export const GACHA_STATE_KEY = SUMMON_GACHA_KEY;

/** New accounts begin at the actual first-time grant, not screenshot mock data. */
export const INITIAL_GACHA_STATE: GachaState = {
  version:2,tickets:3,crystals:0,moonstones:0,
  pityCountdown:90,totalSummons:0,history:[],ownedIds:[],
  claimedProgressRewards:[],activePoolId:'mythic-eclipse',
};
export function validGachaState(value:unknown):value is GachaState{
  if(!value||typeof value!=='object')return false;
  const s=value as Partial<GachaState>;
  return s.version===2 &&
    [s.tickets,s.crystals,s.moonstones,s.pityCountdown,s.totalSummons]
      .every(n=>Number.isSafeInteger(n)&&Number(n)>=0) &&
    Number(s.pityCountdown)>=1 && Number(s.pityCountdown)<=90 &&
    Array.isArray(s.history) && s.history.length<=100 &&
    Array.isArray(s.ownedIds) && s.ownedIds.every(id=>typeof id==='string') &&
    Array.isArray(s.claimedProgressRewards) &&
    GACHA_POOLS.some(p=>p.id===s.activePoolId);
}
export function gachaSaveStatus(): 'ok'|'corrupt'|'unavailable'{
  if(typeof window==='undefined')return 'unavailable';
  let raw:string|null;
  try{raw=readSettledSummonKey(GACHA_STATE_KEY);}
  catch{return 'unavailable';}
  if(raw===null)return 'ok';
  try{return validGachaState(JSON.parse(raw))?'ok':'corrupt';}
  catch{return 'corrupt';}
}
function readValidGacha():GachaState|null{
  const raw=readSettledSummonKey(GACHA_STATE_KEY);
  if(raw===null)return INITIAL_GACHA_STATE;
  const parsed:unknown=JSON.parse(raw);
  return validGachaState(parsed)?parsed:null;
}
/** Re-read both authoritative progress sources under the existing shared lock.
 * Neither a stale render nor a competing claimant can manufacture a reward. */
export function claimProgressTickets():Promise<number>{
  return withSummonSave(()=>{
    const current=readValidGacha();
    const workshop=parseWorkshopSnapshot(window.localStorage.getItem(WORKSHOP_SAVE_KEY));
    const life=decodeCharacterLife(readLifeSnapshot());
    if(!current||!workshop||life.status!=='ok')return 0;
    const eligible=Math.min(1000,workshop.completed+Math.min(4,life.progress.visited.length));
    const credited=Math.max(0,...current.claimedProgressRewards.filter(n=>Number.isSafeInteger(n)));
    if(eligible<=credited)return 0;
    const grant=eligible-credited;
    const markers=current.claimedProgressRewards.filter(n=>Number.isSafeInteger(n)&&n<0);
    return saveGachaStateLocked({...current,tickets:current.tickets+grant,
      claimedProgressRewards:[...markers,eligible]})?grant:0;
  },0);
}

export function claimTrialTicket():Promise<boolean>{
  return withSummonSave(()=>{
    const state=readValidGacha();
    if(!state||state.claimedProgressRewards.includes(-1))return false;
    return saveGachaStateLocked({...state,tickets:state.tickets+1,
      claimedProgressRewards:[...state.claimedProgressRewards,-1]});
  },false);
}
export function readGachaState():GachaState{
  if(typeof window==='undefined')return INITIAL_GACHA_STATE;
  try{return readValidGacha()??INITIAL_GACHA_STATE;}
  catch{return INITIAL_GACHA_STATE;}
}
function saveGachaStateLocked(state:GachaState):boolean{
  if(!validGachaState(state))return false;
  try{window.localStorage.setItem(GACHA_STATE_KEY,JSON.stringify(state));}
  catch{return false;}
  try{window.dispatchEvent(new Event(SUMMON_GACHA_EVENT));}
  catch{/* The save succeeded even if a UI observer failed. */}
  return true;
}
export function selectGachaPool(id:string):Promise<boolean>{
  if(!GACHA_POOLS.some(pool=>pool.id===id))return Promise.resolve(false);
  return withSummonSave(()=>{
    const current=readValidGacha();
    return !!current&&(current.activePoolId===id||saveGachaStateLocked({...current,activePoolId:id}));
  },false);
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
type SummonResult={success:boolean;characters:SummonableCharacter[];error?:string;newState?:GachaState};
export function executeSummon(count:1|10,poolId='mythic-eclipse'):Promise<SummonResult>{
  return withSummonSave<SummonResult>(()=>executeSummonLocked(count,poolId),
    {success:false,characters:[],error:'召唤存档暂不可用，或浏览器不支持安全事务；请检查存储后重试。'});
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
  const current=parsed;
  const pool = GACHA_POOLS.find((p) => p.id === poolId) || GACHA_POOLS[0];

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
    if(!character.baseCardKey)continue;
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
  if(!validGachaState(nextState)||!validCharacterCollection(nextCollection))
    return {success:false,characters:[],error:'召唤存档容量或数值超过有效范围；未消耗资源。'};
  const settled=commitSummonTransaction(
    {gacha:previousGacha,collection:previousCollection},
    {gacha:JSON.stringify(nextState),collection:JSON.stringify(nextCollection)}
  );
  if(settled==='pending')
    return {success:false,characters:[],error:'召唤结算暂未恢复一致；为保护资源和契约已暂停操作，请检查浏览器存储并重新打开页面。'};
  if(settled==='failed')
    return {success:false,characters:[],error:'本地存储写入失败或存档已更新；未确认召唤，请检查存储空间后重试。'};
  try{
    window.dispatchEvent(new Event(SUMMON_COLLECTION_EVENT));
    window.dispatchEvent(new Event(SUMMON_GACHA_EVENT));
  }catch{/* Settlement was saved; UI observers can refresh the next snapshot. */}
  return { success: true, characters: results, newState: nextState };
}

