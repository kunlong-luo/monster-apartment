/** Summoning catalogue and save guard; no storage or transaction imports. */
import type { CardKey } from '../../core/character-collection';
import {CHARACTER_CARDS} from '../../core/character-collection';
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
    Array.isArray(s.history) && s.history.length<=100 && s.history.every(record=>record!==null&&typeof record==='object'&&
      Number.isSafeInteger(record.timestamp)&&record.timestamp>=0&&
      [record.id,record.poolId,record.poolName,record.characterId,record.name,record.title,record.rarity,record.rarityZh].every(v=>typeof v==='string')) &&
    Array.isArray(s.ownedIds) && s.ownedIds.every(id=>typeof id==='string') &&
    Array.isArray(s.claimedProgressRewards) && s.claimedProgressRewards.every(n=>Number.isSafeInteger(n)) &&
    GACHA_POOLS.some(p=>p.id===s.activePoolId);
}
