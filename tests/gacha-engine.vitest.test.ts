import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';
import {GACHA_STATE_KEY,INITIAL_GACHA_STATE,claimProgressTickets,executeSummon,
  readGachaState,rollSingleGacha,GACHA_CHARACTERS,GACHA_POOLS,claimTrialTicket,validGachaState,gachaSaveStatus,selectGachaPool,claimTrialTicketResult,claimProgressTicketsResult,progressTicketEligibility,selectGachaPoolResult} from '../src/lib/summon/gacha-engine';
import {decodeGachaSnapshot} from '../src/lib/summon/use-gacha';
import {workshopStorage,collectionStorage,gachaStateStorage,characterLifeStorage,welcomeEnteredStorage,gothicMotionStorage} from '../src/lib/game/storage-service';
import {COLLECTION_KEY,commitCollection} from '../src/lib/game/character-collection-store';
import {CHARACTER_CARDS,characterPotentialTier,validCharacterCollection,characterAbilities,type GearId} from '../src/core/character-collection';
import {WORKSHOP_SAVE_KEY,WORKSHOP_SAVE_LOCK} from '../engine/src/workshop-save-transaction';
import {newWorkshop,runShift} from '../engine/src/workshop-engine';
import {advanceSafeAutoContractDay} from '../engine/src/workshop-production';
import {newCharacterLife,visitCharacter} from '../src/core/character-life';
import type {CharacterId} from '../src/core/character-life';
import {CHARACTER_LIFE_KEY,commitCharacterLife} from '../src/lib/game/character-life-store';
import {PENDING_SUMMON_KEY,recoverPendingSummon,readSettledSummonKey} from '../src/lib/game/summon-transaction';

const saved=new Map<string,string>();
const lockNames:string[]=[];
function setProgress(completed:number,visited:number){
  saved.set(WORKSHOP_SAVE_KEY,JSON.stringify({...newWorkshop(),completed}));
  const ids:CharacterId[]=['yuesha','brook','fern','cinder'];
  const life=ids.slice(0,visited).reduce(visitCharacter,newCharacterLife());
  saved.set(CHARACTER_LIFE_KEY,JSON.stringify(life));
}
async function claimProgress(completed:number,visited:number){
  setProgress(completed,visited);
  return claimProgressTickets();
}
beforeEach(()=>{
  saved.clear();
  lockNames.length=0;
  let tail:Promise<unknown>=Promise.resolve();
  vi.stubGlobal('navigator',{locks:{request:(name:string,_opts:unknown,callback:(lock:object)=>unknown)=>{
    lockNames.push(name);
    const next=tail.then(()=>callback({name}));
    tail=next.then(()=>undefined,()=>undefined);
    return next;
  }}});
  vi.stubGlobal('window',{localStorage:{
    getItem:(key:string)=>saved.get(key)??null,
    setItem:(key:string,val:string)=>{saved.set(key,val);},
    removeItem:(key:string)=>{saved.delete(key);},
  },dispatchEvent:()=>true});
  vi.spyOn(Math,'random').mockReturnValue(.9);
});
afterEach(()=>{vi.restoreAllMocks();vi.unstubAllGlobals();});
describe('a faithful functional summoning screen',()=>{
  it('starts with real three tickets, zero crystals, zero history',async()=>{
    expect(INITIAL_GACHA_STATE.tickets).toBe(3);
    expect(INITIAL_GACHA_STATE.crystals).toBe(0);
    expect(INITIAL_GACHA_STATE.moonstones).toBe(0);
    expect(INITIAL_GACHA_STATE.history).toHaveLength(0);
    expect(INITIAL_GACHA_STATE.totalSummons).toBe(0);
  });
  it('distinguishes a confirmed new save, zero balance, corrupt bytes and unavailable reads',()=>{
    expect(decodeGachaSnapshot(null)).toMatchObject({saveStatus:'ok',state:{tickets:3}});
    expect(decodeGachaSnapshot(JSON.stringify({...INITIAL_GACHA_STATE,tickets:0,crystals:0,moonstones:0})))
      .toMatchObject({saveStatus:'ok',state:{tickets:0}});
    expect(decodeGachaSnapshot('{broken').saveStatus).toBe('corrupt');
    expect(decodeGachaSnapshot('{"version":2,"tickets":999}').saveStatus).toBe('corrupt');
    expect(decodeGachaSnapshot(undefined).saveStatus).toBe('unavailable');
  });
  it('keeps historical mixed payment and moonstone balances without touching workshop resources',async()=>{
    const legacy={...INITIAL_GACHA_STATE,tickets:2,crystals:1280,moonstones:7};
    saved.set(GACHA_STATE_KEY,JSON.stringify(legacy));
    setProgress(0,0);
    const world=saved.get(WORKSHOP_SAVE_KEY),life=saved.get(CHARACTER_LIFE_KEY);
    const result=await executeSummon(10);
    expect(result.success).toBe(true);
    expect(result.characters).toHaveLength(10);
    expect(readGachaState()).toMatchObject({tickets:0,crystals:0,moonstones:7,totalSummons:10});
    const collection=JSON.parse(saved.get(COLLECTION_KEY)!);
    expect(collection.draws).toHaveLength(10);
    expect(collection.shards).toBe(result.characters.reduce((sum,card)=>sum+(card.awardedShards??0),0));
    expect(saved.get(WORKSHOP_SAVE_KEY)).toBe(world);
    expect(saved.get(CHARACTER_LIFE_KEY)).toBe(life);
    expect(saved.has(PENDING_SUMMON_KEY)).toBe(false);
  });
  it('does not change any save when historical mixed payment is one crystal short',async()=>{
    const before=JSON.stringify({...INITIAL_GACHA_STATE,tickets:2,crystals:1279,moonstones:7});
    const collection='{"version":1,"draws":[],"shards":0,"inventory":[],"equipped":{}}';
    saved.set(GACHA_STATE_KEY,before);
    saved.set(COLLECTION_KEY,collection);
    expect((await executeSummon(10)).success).toBe(false);
    expect(saved.get(GACHA_STATE_KEY)).toBe(before);
    expect(saved.get(COLLECTION_KEY)).toBe(collection);
    expect(saved.has(PENDING_SUMMON_KEY)).toBe(false);
  });
  it('preserves an incomplete gacha save and refuses to treat numeric tickets as valid',async()=>{
    const partial='{"version":2,"tickets":999,"history":[],"ownedIds":[]}';
    saved.set(GACHA_STATE_KEY,partial);
    expect(validGachaState(JSON.parse(partial))).toBe(false);
    expect(gachaSaveStatus()).toBe('corrupt');
    expect(readGachaState()).toEqual(INITIAL_GACHA_STATE);
    expect((await executeSummon(1)).success).toBe(false);
    expect(saved.get(GACHA_STATE_KEY)).toBe(partial);
    expect(saved.has(COLLECTION_KEY)).toBe(false);
  });
  it('one result costs one ticket and awards the EXACT same card to collection',async()=>{
    const result=await executeSummon(1);
    expect(result.success).toBe(true);
    expect(result.characters).toHaveLength(1);
    const state=readGachaState();
    const collection=JSON.parse(saved.get(COLLECTION_KEY)!);
    expect(state.tickets).toBe(2);
    expect(state.totalSummons).toBe(1);
    expect(state.history).toHaveLength(1);
    expect(collection.draws).toEqual([result.characters[0].baseCardKey]);
    expect(collection.shards).toBe(1);
    expect(state.history[0].characterId).toBe(result.characters[0].id);
  });
  it('keeps both Yuesha card variants in settlement and history but one person in life and potential',async()=>{
    setProgress(0,1);
    const previousLife=saved.get(CHARACTER_LIFE_KEY);
    vi.mocked(Math.random).mockReturnValue(.03);
    const vow=await executeSummon(1);
    expect(vow.success).toBe(true);
    expect(vow.characters[0]).toMatchObject({id:'yuesha-vow',baseCardKey:'yuesha-vow',firstAcquired:true});
    const first=JSON.parse(saved.get(COLLECTION_KEY)!);
    expect(characterPotentialTier('yuesha',first)).toBe(4);
    vi.mocked(Math.random).mockReturnValue(.005);
    const eclipse=await executeSummon(1);
    expect(eclipse.success).toBe(true);
    expect(eclipse.characters[0]).toMatchObject({id:'yuesha-eclipse',baseCardKey:'yuesha-eclipse',firstAcquired:true});
    const collection=JSON.parse(saved.get(COLLECTION_KEY)!);
    const state=readGachaState();
    expect(collection.draws).toEqual(['yuesha-vow','yuesha-eclipse']);
    expect(collection.shards).toBe(2);
    expect(state.ownedIds).toEqual(['yuesha-vow','yuesha-eclipse']);
    expect(state.history.map(record=>record.characterId)).toEqual(['yuesha-eclipse','yuesha-vow']);
    expect(state.tickets).toBe(1);
    expect(characterPotentialTier('yuesha',collection)).toBe(5);
    expect(characterPotentialTier('brook',collection)).toBe(0);
    expect(validCharacterCollection(collection)).toBe(true);
    expect(saved.get(CHARACTER_LIFE_KEY)).toBe(previousLife);
    expect(JSON.parse(previousLife!).visited).toEqual(['yuesha']);
    expect(saved.has(PENDING_SUMMON_KEY)).toBe(false);
  });
  it('a failed ten-pull never grants cards, currency or pity changes',async()=>{
    const failed=await executeSummon(10);
    expect(failed.success).toBe(false);
    expect(saved.has(GACHA_STATE_KEY)).toBe(false);
    expect(saved.has(COLLECTION_KEY)).toBe(false);
  });
  it('corrupted collections block pulls without destroying either save',async()=>{
    saved.set(COLLECTION_KEY,'{original:broken');
    const result=await executeSummon(1);
    expect(result.success).toBe(false);
    expect(saved.get(COLLECTION_KEY)).toBe('{original:broken');
    expect(saved.has(GACHA_STATE_KEY)).toBe(false);
  });
  it('rolls back both stores if the second write fails, preserving absent collection key',async()=>{
    const initial=JSON.stringify({...INITIAL_GACHA_STATE,tickets:2});
    saved.set(GACHA_STATE_KEY,initial);
    vi.spyOn(window.localStorage,'setItem').mockImplementation((key:string,val:string)=>{
      if(key===GACHA_STATE_KEY)throw Error('quota exceeded at second write');
      saved.set(key,val);
    });
    const result=await executeSummon(1);
    expect(result.success).toBe(false);
    expect(saved.get(GACHA_STATE_KEY)).toBe(initial);
    expect(saved.has(COLLECTION_KEY)).toBe(false);
    expect(saved.has(PENDING_SUMMON_KEY)).toBe(false);
  });
  it('blocks further draws when rollback fails, then safely recovers after storage works',async()=>{
    const original=JSON.stringify({...INITIAL_GACHA_STATE,tickets:2});
    saved.set(GACHA_STATE_KEY,original);
    let failSecond=true;
    let failRollback=true;
    // Persist an existing collection so a failed rollback must write it back.
    const pristine='{"version":1,"draws":[],"shards":0,"inventory":[],"equipped":{}}';
    saved.set(COLLECTION_KEY,pristine);
    const write=vi.spyOn(window.localStorage,'setItem').mockImplementation((key:string,val:string)=>{
      if(key===GACHA_STATE_KEY&&failSecond)throw Error('second write failed');
      if(key===COLLECTION_KEY&&val===pristine&&failRollback)throw Error('rollback failed');
      saved.set(key,val);
    });
    expect(await executeSummon(1)).toMatchObject({success:false,pending:true,characters:[]});
    expect(saved.has(PENDING_SUMMON_KEY)).toBe(true);
    expect(gachaSaveStatus()).toBe('unavailable');
    expect(await executeSummon(1)).toMatchObject({success:false,pending:true,characters:[]});
    expect(await claimTrialTicketResult()).toBe('pending');
    expect(await commitCollection({type:'forge',id:'moon-pendant'})).toEqual({status:'pending'});
    failSecond=false;failRollback=false;
    expect(await recoverPendingSummon()).toBe(true);
    expect(saved.get(GACHA_STATE_KEY)).toBe(original);
    expect(saved.get(COLLECTION_KEY)).toBe(pristine);
    expect(saved.has(PENDING_SUMMON_KEY)).toBe(false);
    const success=await executeSummon(1);
    expect(success.success).toBe(true);
    expect(readGachaState().totalSummons).toBe(1);
    expect(JSON.parse(saved.get(COLLECTION_KEY)!).draws).toEqual(['brook-tide']);
    write.mockRestore();
  });
  it('finalizes fully committed journal without undoing a previously drawn card',async()=>{
    const initial=JSON.stringify({...INITIAL_GACHA_STATE,tickets:2});
    saved.set(GACHA_STATE_KEY,initial);
    let refuseCleanup=true;
    const remove=vi.spyOn(window.localStorage,'removeItem').mockImplementation((key:string)=>{
      if(key===PENDING_SUMMON_KEY&&refuseCleanup)throw Error('journal cleanup blocked');
      saved.delete(key);
    });
    expect(await executeSummon(1)).toMatchObject({success:false,pending:true,characters:[]});
    expect(saved.has(PENDING_SUMMON_KEY)).toBe(true);
    const committedGacha=saved.get(GACHA_STATE_KEY);
    const committedCollection=saved.get(COLLECTION_KEY);
    expect(JSON.parse(committedGacha!).totalSummons).toBe(1);
    expect(gachaSaveStatus()).toBe('unavailable');
    refuseCleanup=false;
    expect(await recoverPendingSummon()).toBe(true);
    expect(saved.has(PENDING_SUMMON_KEY)).toBe(false);
    expect(saved.get(GACHA_STATE_KEY)).toBe(committedGacha);
    expect(saved.get(COLLECTION_KEY)).toBe(committedCollection);
    expect(JSON.parse(saved.get(COLLECTION_KEY)!).draws).toEqual(['brook-tide']);
    remove.mockRestore();
  });
  it('does not overwrite unknown changes made while a settlement is pending',async()=>{
    const before={gacha:JSON.stringify(INITIAL_GACHA_STATE),collection:null};
    const after={gacha:JSON.stringify({...INITIAL_GACHA_STATE,tickets:2}),
      collection:'{"version":1,"draws":["brook-tide"],"shards":1,"inventory":[],"equipped":{}}'};
    saved.set(PENDING_SUMMON_KEY,JSON.stringify({version:1,before,after}));
    saved.set(GACHA_STATE_KEY,JSON.stringify({...INITIAL_GACHA_STATE,tickets:25}));
    expect(await recoverPendingSummon()).toBe(false);
    expect(gachaSaveStatus()).toBe('unavailable');
    expect(saved.get(GACHA_STATE_KEY)).toBe(JSON.stringify({...INITIAL_GACHA_STATE,tickets:25}));
    expect(saved.has(PENDING_SUMMON_KEY)).toBe(true);
  });
  it('spends only the three starter and five actual progress tickets, then preserves both saves on exhaustion',async()=>{
    expect(await claimProgress(2,3)).toBe(5);
    expect(await claimProgress(2,3)).toBe(0);
    expect(readGachaState().tickets).toBe(8);
    for(let i=0;i<8;i++)expect((await executeSummon(1)).success).toBe(true);
    expect(readGachaState()).toMatchObject({tickets:0,totalSummons:8});
    const gacha=saved.get(GACHA_STATE_KEY),collection=saved.get(COLLECTION_KEY);
    expect(JSON.parse(collection!)).toMatchObject({draws:Array(8).fill('brook-tide'),shards:15});
    expect((await executeSummon(1)).success).toBe(false);
    expect(saved.get(GACHA_STATE_KEY)).toBe(gacha);
    expect(saved.get(COLLECTION_KEY)).toBe(collection);
    expect(saved.has(PENDING_SUMMON_KEY)).toBe(false);
  });
  it('uses the existing five card tiers for duplicate shards through actual settlement',async()=>{
    saved.set(GACHA_STATE_KEY,JSON.stringify({...INITIAL_GACHA_STATE,tickets:10}));
    for(const [roll,id,tier] of [[.9,'brook-tide',1],[.3,'fern-spring',2],[.1,'cinder-ember',3],[.03,'yuesha-vow',4],[.005,'yuesha-eclipse',5]] as const){
      vi.mocked(Math.random).mockReturnValue(roll);
      const first=await executeSummon(1);
      const duplicate=await executeSummon(1);
      expect(first.success).toBe(true);
      expect(duplicate.success).toBe(true);
      expect(first.characters[0]).toMatchObject({id,firstAcquired:true,awardedShards:1});
      expect(duplicate.characters[0]).toMatchObject({id,firstAcquired:false,awardedShards:1+tier});
    }
    expect(readGachaState()).toMatchObject({tickets:0,totalSummons:10});
    expect(JSON.parse(saved.get(COLLECTION_KEY)!)).toMatchObject({shards:25});
  });
  it('never awards first-time visit and workshop rewards twice',async()=>{
    expect(await claimProgress(2,3)).toBe(5);
    expect(readGachaState().tickets).toBe(8);
    expect(await claimProgress(2,3)).toBe(0);
    expect(readGachaState().tickets).toBe(8);
    expect(await claimProgress(3,4)).toBe(2);
    expect(readGachaState().tickets).toBe(10);
  });
  it('projects only real manual/automatic formal deliveries and preserves the historical high-water mark',async()=>{
    setProgress(0,1);
    expect(await claimProgressTickets()).toBe(1);
    expect(await claimTrialTicket()).toBe(true);
    const original=JSON.parse(saved.get(WORKSHOP_SAVE_KEY)!);
    const due={...original,day:original.order.due,warehouse:{core:original.order.cores}};
    const missed=runShift({...due,warehouse:{core:0}});
    expect(missed.completed).toBe(0);
    expect(missed.failed).toBe(1);
    saved.set(WORKSHOP_SAVE_KEY,JSON.stringify(missed));
    expect(await claimProgressTickets()).toBe(0);
    expect(advanceSafeAutoContractDay({...due,warehouse:{core:0}}).completed).toBe(0);
    const manual=runShift(due);
    expect(manual.completed).toBe(1);
    saved.set(WORKSHOP_SAVE_KEY,JSON.stringify(manual));
    expect(progressTicketEligibility(manual.completed,1,readGachaState())).toEqual({eligible:2,credited:1,available:1});
    expect(await Promise.all([claimProgressTickets(),claimProgressTickets()])).toEqual([1,0]);
    const automatic=advanceSafeAutoContractDay({...manual,day:manual.order.due,warehouse:{core:manual.order.cores}});
    expect(automatic.completed).toBe(2);
    saved.set(WORKSHOP_SAVE_KEY,JSON.stringify(automatic));
    expect(await claimProgressTickets()).toBe(1);
    expect(readGachaState()).toMatchObject({tickets:7,claimedProgressRewards:[-1,3]});
    const rewarded=saved.get(GACHA_STATE_KEY);
    saved.set(WORKSHOP_SAVE_KEY,JSON.stringify(original));
    expect(await claimProgressTickets()).toBe(0);
    saved.set(WORKSHOP_SAVE_KEY,JSON.stringify(automatic));
    expect(await claimProgressTickets()).toBe(0);
    expect(saved.get(GACHA_STATE_KEY)).toBe(rewarded);
    expect(progressTicketEligibility(1000,4,readGachaState())).toEqual({eligible:1000,credited:3,available:997});
  });
  it('does not claim a reward if local storage rejects the write',async()=>{
    vi.spyOn(window.localStorage,'setItem').mockImplementation(()=>{throw Error('quota exceeded');});
    expect(await claimTrialTicket()).toBe(false);
    expect(await claimProgress(2,1)).toBe(0);
    expect(readGachaState().tickets).toBe(3);
    expect(saved.has(GACHA_STATE_KEY)).toBe(false);
  });
  it('only grants the first skill showcase reward once',async()=>{
    expect(await claimTrialTicket()).toBe(true);
    expect(await claimTrialTicket()).toBe(false);
    expect(readGachaState().tickets).toBe(4);
  });
  it('retains the single-use trial marker after workshop and visit rewards',async()=>{
    expect(await claimTrialTicket()).toBe(true);
    expect(await claimProgress(2,1)).toBe(3);
    expect(await claimTrialTicket()).toBe(false);
    expect(await claimProgress(4,2)).toBe(3);
    expect(readGachaState().tickets).toBe(10);
    expect(readGachaState().claimedProgressRewards).toEqual([-1,6]);
    expect(await claimTrialTicket()).toBe(false);
  });
  it('retains trial redemption when it happens between progression rewards',async()=>{
    expect(await claimProgress(1,2)).toBe(3);
    expect(await claimTrialTicket()).toBe(true);
    expect(await claimProgress(3,2)).toBe(2);
    expect(await claimTrialTicket()).toBe(false);
    expect(readGachaState().claimedProgressRewards).toEqual([-1,5]);
  });
  it('reports distinct first-owned and duplicate card shard rewards',async()=>{
    saved.set(GACHA_STATE_KEY,JSON.stringify({...INITIAL_GACHA_STATE,tickets:2}));
    const first=await executeSummon(1);
    expect(first.success).toBe(true);
    expect(first.characters[0]).toMatchObject({firstAcquired:true,awardedShards:1});
    const second=await executeSummon(1);
    expect(second.success).toBe(true);
    expect(second.characters[0]).toMatchObject({firstAcquired:false,awardedShards:2});
    expect(JSON.parse(saved.get(COLLECTION_KEY)!).draws).toEqual(['brook-tide','brook-tide']);
    expect(JSON.parse(saved.get(COLLECTION_KEY)!).shards).toBe(3);
  });
  it('serializes competing draws, claims and equipment writes through the original world lock',async()=>{
    saved.set(GACHA_STATE_KEY,JSON.stringify({...INITIAL_GACHA_STATE,tickets:1}));
    const results=await Promise.all([executeSummon(1),executeSummon(1)]);
    expect(results.filter(r=>r.success)).toHaveLength(1);
    expect(readGachaState()).toMatchObject({tickets:0,totalSummons:1});
    expect(JSON.parse(saved.get(COLLECTION_KEY)!).draws).toEqual(['brook-tide']);
    setProgress(2,3);
    expect(await Promise.all([claimProgressTickets(),claimProgressTickets()])).toEqual([5,0]);
    expect(await Promise.all([claimTrialTicket(),claimTrialTicket()])).toEqual([true,false]);
    expect(readGachaState()).toMatchObject({tickets:6,claimedProgressRewards:[5,-1]});
    expect((await executeSummon(1)).success).toBe(true);
    expect(JSON.parse(saved.get(COLLECTION_KEY)!).shards).toBe(3);
    expect(await Promise.all([commitCollection({type:'forge',id:'moon-pendant'}),commitCollection({type:'forge',id:'moon-pendant'})]))
      .toEqual([{status:'applied'},{status:'duplicate'}]);
    expect(JSON.parse(saved.get(COLLECTION_KEY)!)).toMatchObject({shards:1,inventory:['moon-pendant']});
    expect(new Set(lockNames)).toEqual(new Set([WORKSHOP_SAVE_LOCK]));
  });
  it('read-only observers never roll back an in-flight journal, and missing locks fail closed',async()=>{
    const before={gacha:JSON.stringify(INITIAL_GACHA_STATE),collection:null};
    const after={gacha:JSON.stringify({...INITIAL_GACHA_STATE,tickets:2}),collection:'{"version":1,"draws":["brook-tide"],"shards":1,"inventory":[],"equipped":{}}'};
    const journal=JSON.stringify({version:1,before,after});
    saved.set(PENDING_SUMMON_KEY,journal);
    saved.set(GACHA_STATE_KEY,before.gacha);
    saved.set(COLLECTION_KEY,after.collection);
    expect(gachaSaveStatus()).toBe('unavailable');
    expect(readGachaState()).toEqual(INITIAL_GACHA_STATE);
    expect(saved.get(PENDING_SUMMON_KEY)).toBe(journal);
    expect(saved.get(COLLECTION_KEY)).toBe(after.collection);
    vi.stubGlobal('navigator',{});
    expect((await executeSummon(1)).success).toBe(false);
    expect(await claimTrialTicket()).toBe(false);
    expect(await recoverPendingSummon()).toBe(false);
    expect(saved.get(PENDING_SUMMON_KEY)).toBe(journal);
    expect(saved.get(COLLECTION_KEY)).toBe(after.collection);
  });
  it('keeps the stated base rarity thresholds, with an explicit 90-pull pity',async()=>{
    expect(rollSingleGacha(INITIAL_GACHA_STATE,'mythic-eclipse').character.rarity).toBe('N');
    vi.spyOn(Math,'random').mockReturnValue(0);
    expect(rollSingleGacha(INITIAL_GACHA_STATE,'mythic-eclipse').character.rarity).toBe('SSR-Mythic');
    const pity={...INITIAL_GACHA_STATE,pityCountdown:1};
    expect(rollSingleGacha(pity,'mythic-eclipse').character.rarity.startsWith('SSR')).toBe(true);
    expect(rollSingleGacha(pity,'mythic-eclipse').nextPity).toBe(90);
  });
});

describe('I06 historical pair and journal protection',()=>{
  const empty=JSON.stringify({version:1,draws:[],shards:0,inventory:[],equipped:{}});
  const nonempty=JSON.stringify({version:1,draws:['brook-tide'],shards:3,inventory:[],equipped:{}});
  it.each([GACHA_STATE_KEY,COLLECTION_KEY])('does not present a missing peer as new when %s is invalid',async key=>{
    const raw='{"version":999}';
    saved.set(key,raw);
    const missing=key===GACHA_STATE_KEY?COLLECTION_KEY:GACHA_STATE_KEY;
    expect(()=>readSettledSummonKey(missing)).toThrow();
    expect(await claimTrialTicketResult()).toBe(key===GACHA_STATE_KEY?'corrupt':'unavailable');
    expect((await executeSummon(1)).success).toBe(false);
    expect(Math.random).not.toHaveBeenCalled();
    expect(saved.get(key)).toBe(raw);
    expect(saved.has(missing)).toBe(false);
    expect(saved.has(PENDING_SUMMON_KEY)).toBe(false);
  });
  it('distinguishes unknown write acknowledgement from a denied trial reward, then honours its durable marker',async()=>{
    let unreadable=false;
    const read=vi.spyOn(window.localStorage,'getItem').mockImplementation(key=>{
      if(unreadable&&key===GACHA_STATE_KEY)throw Error('confirmation unavailable');
      return saved.get(key)??null;
    });
    const write=vi.spyOn(window.localStorage,'setItem').mockImplementation((key,value)=>{
      saved.set(key,value);
      if(key===GACHA_STATE_KEY)unreadable=true;
    });
    expect(await claimTrialTicketResult()).toBe('pending');
    expect(JSON.parse(saved.get(GACHA_STATE_KEY)!).tickets).toBe(4);
    unreadable=false;read.mockRestore();write.mockRestore();
    expect(await claimTrialTicketResult()).toBe('duplicate');
    expect(JSON.parse(saved.get(GACHA_STATE_KEY)!).tickets).toBe(4);
  });
  it('reports pending for each single-domain writer when post-write confirmation fails',async()=>{
    setProgress(2,1);
    saved.set(GACHA_STATE_KEY,JSON.stringify({...INITIAL_GACHA_STATE,totalSummons:1,ownedIds:['brook-tide']}));
    saved.set(COLLECTION_KEY,nonempty);
    const read=vi.spyOn(window.localStorage,'getItem');
    const write=vi.spyOn(window.localStorage,'setItem');
    const fault=async(key:string,action:()=>Promise<unknown>)=>{
      let unreadable=false;
      read.mockImplementation(k=>{if(unreadable&&k===key)throw Error('confirmation unavailable');return saved.get(k)??null;});
      write.mockImplementation((k,v)=>{saved.set(k,v);if(k===key)unreadable=true;});
      return action();
    };
    expect(await fault(GACHA_STATE_KEY,claimProgressTicketsResult)).toEqual({status:'pending',granted:0});
    expect(await fault(GACHA_STATE_KEY,()=>selectGachaPoolResult('bond-echo'))).toBe('pending');
    expect(await fault(COLLECTION_KEY,()=>commitCollection({type:'forge',id:'moon-pendant'}))).toEqual({status:'pending'});
    expect(await fault(CHARACTER_LIFE_KEY,()=>commitCharacterLife({type:'visit',id:'fern'}))).toBe('pending');
    read.mockRestore();write.mockRestore();
    expect(JSON.parse(saved.get(COLLECTION_KEY)!)).toMatchObject({shards:1,inventory:['moon-pendant']});
    expect(JSON.parse(saved.get(CHARACTER_LIFE_KEY)!)).toMatchObject({visited:['yuesha','fern']});
  });
  it('allows confirmed empty collection with missing summon, and no-draw summon with missing collection',async()=>{
    saved.set(COLLECTION_KEY,empty);
    expect(await claimTrialTicket()).toBe(true);
    expect(saved.get(COLLECTION_KEY)).toBe(empty);
    saved.delete(COLLECTION_KEY);
    expect((await executeSummon(1)).success).toBe(true);
    expect(JSON.parse(saved.get(GACHA_STATE_KEY)!).tickets).toBe(3);
  });
  it('blocks missing summon with nonempty collection without reroll, starter grant or forge',async()=>{
    saved.set(COLLECTION_KEY,nonempty);
    setProgress(2,1);
    expect(await claimTrialTicket()).toBe(false);
    expect(await claimProgressTickets()).toBe(0);
    expect(await selectGachaPool('bond-echo')).toBe(false);
    expect(await commitCollection({type:'forge',id:'moon-pendant'})).toEqual({status:'unavailable'});
    expect((await executeSummon(1)).success).toBe(false);
    expect(Math.random).not.toHaveBeenCalled();
    expect(saved.get(COLLECTION_KEY)).toBe(nonempty);
    expect(saved.has(GACHA_STATE_KEY)).toBe(false);
    expect(saved.has(PENDING_SUMMON_KEY)).toBe(false);
  });
  it('blocks missing collection when summon has historical draw evidence',async()=>{
    const raw=JSON.stringify({...INITIAL_GACHA_STATE,totalSummons:1,ownedIds:['brook-tide'],moonstones:7});
    saved.set(GACHA_STATE_KEY,raw);
    setProgress(3,1);
    expect(await claimTrialTicket()).toBe(false);
    expect(await claimProgressTickets()).toBe(0);
    expect(await selectGachaPool('bond-echo')).toBe(false);
    expect((await executeSummon(1)).success).toBe(false);
    expect(Math.random).not.toHaveBeenCalled();
    expect(saved.get(GACHA_STATE_KEY)).toBe(raw);
    expect(saved.has(COLLECTION_KEY)).toBe(false);
    expect(saved.has(PENDING_SUMMON_KEY)).toBe(false);
  });
  it.each(['before-gacha','after-gacha','before-collection','after-collection'] as const)(
    'never clears or restores a journal with invalid business bytes: %s',async side=>{
      const before={gacha:JSON.stringify(INITIAL_GACHA_STATE),collection:empty};
      const after={gacha:JSON.stringify({...INITIAL_GACHA_STATE,tickets:2,totalSummons:1,ownedIds:['brook-tide']}),collection:nonempty};
      const [phase,key]=side.split('-') as ['before'|'after','gacha'|'collection'];
      const journal={version:1,before,after};
      journal[phase][key]='{"version":999}';
      const raw=JSON.stringify(journal);
      saved.set(PENDING_SUMMON_KEY,raw);
      saved.set(GACHA_STATE_KEY,before.gacha);
      saved.set(COLLECTION_KEY,after.collection);
      const snapshot=[...saved];
      expect(await recoverPendingSummon()).toBe(false);
      expect(await recoverPendingSummon()).toBe(false);
      expect(await claimTrialTicket()).toBe(false);
      expect((await executeSummon(1)).success).toBe(false);
      expect([...saved]).toEqual(snapshot);
      expect(Math.random).not.toHaveBeenCalled();
    });
  it('leaves all bytes unchanged when the journal write is denied',async()=>{
    const raw=JSON.stringify(INITIAL_GACHA_STATE);
    saved.set(GACHA_STATE_KEY,raw);
    vi.spyOn(window.localStorage,'setItem').mockImplementation((key:string,value:string)=>{
      if(key===PENDING_SUMMON_KEY)throw Error('journal quota');
      saved.set(key,value);
    });
    expect((await executeSummon(1)).success).toBe(false);
    expect(saved.get(GACHA_STATE_KEY)).toBe(raw);
    expect(saved.has(COLLECTION_KEY)).toBe(false);
    expect(saved.has(PENDING_SUMMON_KEY)).toBe(false);
  });
});


describe('I06 read-only access and historical domain isolation',()=>{
  it('exposes only original-byte reads for business keys and retains preference writes',()=>{
    const domains=[[WORKSHOP_SAVE_KEY,workshopStorage],[CHARACTER_LIFE_KEY,characterLifeStorage],
      [GACHA_STATE_KEY,gachaStateStorage],[COLLECTION_KEY,collectionStorage]] as const;
    for(const [key,access] of domains){
      saved.set(key,'{original bytes');
      expect(access.readRaw()).toBe('{original bytes');
      expect(Object.keys(access)).toEqual(['readRaw']);
      expect(Object.isFrozen(access)).toBe(true);
    }
    const before=[...saved];
    expect(welcomeEnteredStorage.writeRaw('1')).toBe(true);
    expect(gothicMotionStorage.writeRaw('1')).toBe(true);
    for(const [key,raw] of before)expect(saved.get(key)).toBe(raw);
  });
  it('keeps valid historical differences, extensions, equipment and lore across legitimate writes',async()=>{
    // Schema-based fixture, not a claim to possess every historical player save.
    const history={id:'rec-1700000000000-0',timestamp:1700000000000,poolId:'mythic-eclipse',
      poolName:'历史卡池',characterId:'yuesha-vow',name:'月纱',title:'月下誓约',
      rarity:'SSR-Legend',rarityZh:'SSR 传说',legacyRecord:'retain'};
    const gacha={...INITIAL_GACHA_STATE,tickets:2,crystals:160,moonstones:7,totalSummons:3,
      ownedIds:['yuesha-vow'],history:[history],claimedProgressRewards:[-1,-2,2],
      legacyGacha:{keep:true}};
    const collection={version:1,draws:['yuesha-vow','yuesha-eclipse'],shards:5,
      inventory:['moon-pendant'],equipped:{yuesha:{jewelry:'moon-pendant'}},legacyCollection:['retain']};
    const life={version:1,visited:['yuesha'],decisions:{'yuesha-first-visit':'careful'},legacyLife:{keep:true}};
    const workshop=JSON.stringify({...newWorkshop(),completed:3,legacyWorld:{keep:true}});
    for(const [key,value] of [[GACHA_STATE_KEY,gacha],[COLLECTION_KEY,collection],[CHARACTER_LIFE_KEY,life]] as const)
      saved.set(key,JSON.stringify(value));
    saved.set(WORKSHOP_SAVE_KEY,workshop);
    const original=[...saved];
    for(let i=0;i<3;i++){
      expect(gachaSaveStatus()).toBe('ok');
      expect(readSettledSummonKey(COLLECTION_KEY)).toBe(JSON.stringify(collection));
      expect(await recoverPendingSummon()).toBe(true);
    }
    expect([...saved]).toEqual(original);
    expect(await claimProgressTicketsResult()).toEqual({status:'applied',granted:2});
    expect(JSON.parse(saved.get(GACHA_STATE_KEY)!)).toMatchObject({...gacha,tickets:4,claimedProgressRewards:[-1,-2,4]});
    expect(saved.get(COLLECTION_KEY)).toBe(JSON.stringify(collection));
    expect(await commitCharacterLife({type:'visit',id:'fern'})).toBe('applied');
    expect(JSON.parse(saved.get(CHARACTER_LIFE_KEY)!)).toMatchObject({...life,visited:['yuesha','fern']});
    expect(await commitCollection({type:'forge',id:'swift-boots'})).toEqual({status:'applied'});
    expect(JSON.parse(saved.get(COLLECTION_KEY)!)).toMatchObject({...collection,shards:3,inventory:['moon-pendant','swift-boots']});
    expect((await executeSummon(1)).success).toBe(true);
    expect(JSON.parse(saved.get(GACHA_STATE_KEY)!)).toMatchObject({tickets:3,crystals:160,moonstones:7,legacyGacha:{keep:true},claimedProgressRewards:[-1,-2,4]});
    expect(JSON.parse(saved.get(GACHA_STATE_KEY)!).history[1]).toEqual(history);
    expect(JSON.parse(saved.get(COLLECTION_KEY)!)).toMatchObject({legacyCollection:['retain'],equipped:collection.equipped});
    expect(saved.get(WORKSHOP_SAVE_KEY)).toBe(workshop);
    expect(saved.has(PENDING_SUMMON_KEY)).toBe(false);
  });
  it('isolates unrelated broken domains without falling back to invented rewards',async()=>{
    const bad='{broken world';
    saved.set(WORKSHOP_SAVE_KEY,bad);
    expect(await claimProgressTicketsResult()).toEqual({status:'unavailable',granted:0});
    expect(await claimTrialTicketResult()).toBe('applied');
    expect(await commitCharacterLife({type:'visit',id:'yuesha'})).toBe('applied');
    saved.set(GACHA_STATE_KEY,'{"version":999}');
    expect(await commitCharacterLife({type:'visit',id:'brook'})).toBe('applied');
    expect(saved.get(GACHA_STATE_KEY)).toBe('{"version":999}');
    expect(saved.get(WORKSHOP_SAVE_KEY)).toBe(bad);
    expect(JSON.parse(saved.get(CHARACTER_LIFE_KEY)!).visited).toEqual(['yuesha','brook']);
  });
});

describe('I08 settlement batch invariants',()=>{
  it('rejects invalid runtime counts and themes without RNG, lock or writes',async()=>{
    const before=JSON.stringify({...INITIAL_GACHA_STATE,tickets:10});
    saved.set(GACHA_STATE_KEY,before);
    for(const count of [0,2,-1,1.5,NaN,Infinity]){
      expect(await executeSummon(count as 1|10)).toMatchObject({success:false,characters:[]});
    }
    expect(await executeSummon(1,'unknown-pool')).toMatchObject({success:false,characters:[]});
    expect(Math.random).not.toHaveBeenCalled();
    expect(lockNames).toEqual([]);
    expect([...saved]).toEqual([[GACHA_STATE_KEY,before]]);
  });
  it('rejects a missing or mismatched collection mapping without partial settlement',async()=>{
    const card=GACHA_CHARACTERS.find(c=>c.id==='brook-tide')!;
    const original=card.baseCardKey;
    try{
      for(const mapping of [undefined,'fern-spring'] as const){
        card.baseCardKey=mapping;
        expect(await executeSummon(1)).toMatchObject({success:false,characters:[]});
        expect(saved.size).toBe(0);
      }
    }finally{card.baseCardKey=original;}
  });
  it('keeps every theme on the same rates and records the selected theme',async()=>{
    saved.set(GACHA_STATE_KEY,JSON.stringify({...INITIAL_GACHA_STATE,tickets:5}));
    for(const pool of GACHA_POOLS){
      const result=await executeSummon(1,pool.id);
      expect(result.characters[0]).toMatchObject({id:'brook-tide',baseCardKey:'brook-tide'});
      expect(readGachaState().history[0]).toMatchObject({poolId:pool.id,poolName:pool.name,characterId:'brook-tide'});
    }
    expect(JSON.parse(saved.get(COLLECTION_KEY)!)).toMatchObject({draws:Array(5).fill('brook-tide'),shards:9});
  });
  it('settles an ordered ten-pull with same-batch duplicates, SR guarantee and capped history without reconciling old saves',async()=>{
    const record={id:'historic',timestamp:1,poolId:'mythic-eclipse',poolName:'legacy',characterId:'yuesha-vow',name:'月纱',title:'旧记录',rarity:'SSR-Legend',rarityZh:'SSR 传说'};
    const old=Array.from({length:100},(_,i)=>({...record,id:'historic-'+i}));
    saved.set(GACHA_STATE_KEY,JSON.stringify({...INITIAL_GACHA_STATE,tickets:2,crystals:1280,moonstones:7,totalSummons:105,history:old,ownedIds:['yuesha-vow']}));
    const collection={version:1,draws:['yuesha-eclipse'],shards:4,inventory:[],equipped:{},legacy:'keep'};
    saved.set(COLLECTION_KEY,JSON.stringify(collection));
    const result=await executeSummon(10,'bond-echo');
    expect(result.success).toBe(true);
    const state=readGachaState();
    const after=JSON.parse(saved.get(COLLECTION_KEY)!);
    const keys=[...Array(9).fill('brook-tide'),'cinder-ember'];
    expect(result.characters.map(c=>c.id)).toEqual(keys);
    expect(result.characters.map(c=>c.firstAcquired)).toEqual([true,...Array(8).fill(false),true]);
    expect(result.characters.map(c=>c.awardedShards)).toEqual([1,...Array(8).fill(2),1]);
    expect(after).toEqual({...collection,draws:[...collection.draws,...keys],shards:22});
    expect(state).toMatchObject({tickets:0,crystals:0,moonstones:7,totalSummons:115,pityCountdown:80,ownedIds:['yuesha-vow','brook-tide','cinder-ember']});
    expect(state.history.slice(0,10).map(r=>r.characterId)).toEqual(keys);
    expect(state.history.slice(10)).toEqual(old.slice(0,90));
    expect(new Set(state.history.map(r=>r.id)).size).toBe(100);
    expect(saved.has(PENDING_SUMMON_KEY)).toBe(false);
  });
  it('competing ten-pulls spend one available batch and award every card exactly once',async()=>{
    saved.set(GACHA_STATE_KEY,JSON.stringify({...INITIAL_GACHA_STATE,tickets:10,pityCountdown:1}));
    const results=await Promise.all([executeSummon(10),executeSummon(10)]);
    expect(results.filter(r=>r.success)).toHaveLength(1);
    const winner=results.find(r=>r.success)!;
    expect(winner.characters).toHaveLength(10);
    const state=readGachaState(),collection=JSON.parse(saved.get(COLLECTION_KEY)!);
    expect(state).toMatchObject({tickets:0,totalSummons:10,pityCountdown:81});
    expect(collection.draws).toEqual(winner.characters.map(c=>c.id));
    expect(state.history.map(r=>r.characterId)).toEqual(collection.draws);
    const seen=new Set<string>();
    let shards=0;
    for(const card of winner.characters){
      const tier=CHARACTER_CARDS.find(c=>c.key===card.id)!.tier;
      expect(card.firstAcquired).toBe(!seen.has(card.id));
      shards+=1+(seen.has(card.id)?tier:0);
      seen.add(card.id);
    }
    expect(collection.shards).toBe(shards);
    expect(saved.has(PENDING_SUMMON_KEY)).toBe(false);
  });
  it('ten-pull second-write failure restores both original byte strings, without reward or reveal',async()=>{
    const before=JSON.stringify({...INITIAL_GACHA_STATE,tickets:10});
    const collection='{"version":1,"draws":[],"shards":0,"inventory":[],"equipped":{},"legacy":"keep"}';
    saved.set(GACHA_STATE_KEY,before);
    saved.set(COLLECTION_KEY,collection);
    vi.spyOn(window.localStorage,'setItem').mockImplementation((key:string,val:string)=>{
      if(key===GACHA_STATE_KEY)throw Error('quota exceeded at second write');
      saved.set(key,val);
    });
    expect(await executeSummon(10)).toMatchObject({success:false,characters:[]});
    expect([...saved]).toEqual([[GACHA_STATE_KEY,before],[COLLECTION_KEY,collection]]);
  });
});


describe('I09 equipment transactions',()=>{
  it('conserves shards across real summon and competing forge, then transfers the unique gear without charging',async()=>{
    saved.set(GACHA_STATE_KEY,JSON.stringify({...INITIAL_GACHA_STATE,tickets:4}));
    expect((await executeSummon(1)).success).toBe(true);
    expect((await executeSummon(1)).success).toBe(true);
    const before=JSON.parse(saved.get(COLLECTION_KEY)!);
    expect(before.shards).toBe(3);
    const [draw,forge,duplicate]=await Promise.all([executeSummon(1),commitCollection({type:'forge',id:'moon-pendant'}),commitCollection({type:'forge',id:'moon-pendant'})]);
    expect(draw.success).toBe(true);
    expect(forge.status).toBe('applied');
    expect(duplicate.status).toBe('duplicate');
    const forged=JSON.parse(saved.get(COLLECTION_KEY)!);
    expect(forged.shards).toBe(before.shards+(draw.characters[0].awardedShards??0)-2);
    expect(forged.inventory).toEqual(['moon-pendant']);
    // Valid historical second-person ownership is isolated from the random roll.
    saved.set(COLLECTION_KEY,JSON.stringify({...forged,draws:[...forged.draws,'yuesha-vow','yuesha-eclipse'],legacy:'retain'}));
    const gacha=saved.get(GACHA_STATE_KEY);
    expect((await commitCollection({type:'equip',character:'brook',id:'moon-pendant'})).status).toBe('applied');
    expect((await commitCollection({type:'equip',character:'fern',id:'moon-pendant'})).status).toBe('duplicate');
    expect((await commitCollection({type:'equip',character:'yuesha',id:'moon-pendant'})).status).toBe('applied');
    const end=JSON.parse(saved.get(COLLECTION_KEY)!);
    expect(end.equipped).toEqual({brook:{},yuesha:{jewelry:'moon-pendant'}});
    expect(end.shards).toBe(forged.shards);
    expect(end.legacy).toBe('retain');
    expect(saved.get(GACHA_STATE_KEY)).toBe(gacha);
    expect(characterPotentialTier('yuesha',end)).toBe(5);
    expect(validCharacterCollection(end)).toBe(true);
    expect(new Set(lockNames)).toEqual(new Set([WORKSHOP_SAVE_LOCK]));
  });
  it('rejects denied forge writes and insufficient resources without modifying raw saves',async()=>{
    expect((await executeSummon(1)).success).toBe(true);
    const raw=saved.get(COLLECTION_KEY),gacha=saved.get(GACHA_STATE_KEY);
    expect((await commitCollection({type:'forge',id:'moon-pendant'})).status).toBe('duplicate');
    expect(saved.get(COLLECTION_KEY)).toBe(raw);
    expect((await executeSummon(1)).success).toBe(true);
    const before=saved.get(COLLECTION_KEY),beforeGacha=saved.get(GACHA_STATE_KEY);
    const write=vi.spyOn(window.localStorage,'setItem').mockImplementation(()=>{throw Error('I09 denied write');});
    expect((await commitCollection({type:'forge',id:'moon-pendant'})).status).toBe('unavailable');
    expect(saved.get(COLLECTION_KEY)).toBe(before);
    expect(saved.get(GACHA_STATE_KEY)).toBe(beforeGacha);
    write.mockRestore();
    expect(gacha).not.toBe(beforeGacha);
  });
});

describe('I09 frozen equipment transaction matrix',()=>{
  it('charges every existing recipe exactly once and preserves all non-collection domains and legacy fields',async()=>{
    const draws=['brook-tide','fern-spring','cinder-ember','yuesha-vow','yuesha-eclipse'];
    const gacha=JSON.stringify({...INITIAL_GACHA_STATE,totalSummons:5,ownedIds:draws});
    saved.set(GACHA_STATE_KEY,gacha);
    saved.set(COLLECTION_KEY,JSON.stringify({version:1,draws,shards:11,inventory:[],equipped:{},legacy:'keep'}));
    setProgress(2,1);
    const world=saved.get(WORKSHOP_SAVE_KEY),life=saved.get(CHARACTER_LIFE_KEY);
    const recipes=[['moon-pendant',2],['silver-ring',3],['warden-coat',3],['swift-boots',2]] as const;
    const inventory:GearId[]=[];
    let shards=11;
    for(const [id,cost] of recipes){
      expect(await commitCollection({type:'forge',id})).toEqual({status:'applied'});
      shards-=cost;inventory.push(id);
      expect(JSON.parse(saved.get(COLLECTION_KEY)!)).toEqual({version:1,draws,shards,inventory,equipped:{},legacy:'keep'});
      const raw=saved.get(COLLECTION_KEY);
      expect(await commitCollection({type:'forge',id})).toEqual({status:'duplicate'});
      expect(saved.get(COLLECTION_KEY)).toBe(raw);
    }
    const raw=saved.get(COLLECTION_KEY);
    expect(await commitCollection({type:'forge',id:'invalid-recipe' as GearId})).toEqual({status:'duplicate'});
    expect(await commitCollection({type:'equip',character:'brook',id:'invalid-recipe' as GearId})).toEqual({status:'duplicate'});
    expect(saved.get(COLLECTION_KEY)).toBe(raw);
    expect(saved.get(GACHA_STATE_KEY)).toBe(gacha);
    expect(saved.get(WORKSHOP_SAVE_KEY)).toBe(world);
    expect(saved.get(CHARACTER_LIFE_KEY)).toBe(life);
    expect(saved.has(PENDING_SUMMON_KEY)).toBe(false);
    expect(new Set(lockNames)).toEqual(new Set([WORKSHOP_SAVE_LOCK]));
  });
  it('serializes competing wear targets, preserves inventory and removes displaced bonuses',async()=>{
    const draws=['brook-tide','yuesha-vow','yuesha-eclipse'];
    const gacha=JSON.stringify({...INITIAL_GACHA_STATE,totalSummons:3,ownedIds:draws});
    saved.set(GACHA_STATE_KEY,gacha);
    const initial={version:1,draws,shards:4,inventory:['moon-pendant','silver-ring'],equipped:{},legacy:'keep'};
    saved.set(COLLECTION_KEY,JSON.stringify(initial));
    expect(await Promise.all([
      commitCollection({type:'equip',character:'brook',id:'moon-pendant'}),
      commitCollection({type:'equip',character:'yuesha',id:'moon-pendant'})
    ])).toEqual([{status:'applied'},{status:'applied'}]);
    const moved=JSON.parse(saved.get(COLLECTION_KEY)!);
    expect(moved.equipped).toEqual({brook:{},yuesha:{jewelry:'moon-pendant'}});
    expect(characterAbilities('brook',moved).spirit).toBe(87);
    expect(characterAbilities('yuesha',moved).wisdom).toBe(100);
    expect(characterAbilities('yuesha',moved).spirit).toBe(79);
    const before=saved.get(COLLECTION_KEY);
    expect(await commitCollection({type:'equip',character:'yuesha',id:'moon-pendant'})).toEqual({status:'duplicate'});
    expect(saved.get(COLLECTION_KEY)).toBe(before);
    expect(await commitCollection({type:'equip',character:'yuesha',id:'silver-ring'})).toEqual({status:'applied'});
    const replaced=JSON.parse(saved.get(COLLECTION_KEY)!);
    expect(replaced).toEqual({...initial,equipped:{brook:{},yuesha:{jewelry:'silver-ring'}}});
    expect(characterAbilities('yuesha',replaced)).toMatchObject({wisdom:96,spirit:73,perception:83,affinity:76});
    expect(characterPotentialTier('yuesha',replaced)).toBe(5);
    expect(validCharacterCollection(replaced)).toBe(true);
    expect(saved.get(GACHA_STATE_KEY)).toBe(gacha);
    expect(new Set(lockNames)).toEqual(new Set([WORKSHOP_SAVE_LOCK]));
  });
  it('preserves corrupt and unknown-version collection bytes when forging or equipping',async()=>{
    const gacha=JSON.stringify(INITIAL_GACHA_STATE);
    saved.set(GACHA_STATE_KEY,gacha);
    for(const raw of ['{bad-i09-original','{"version":999}']){
      saved.set(COLLECTION_KEY,raw);
      expect(await commitCollection({type:'forge',id:'moon-pendant'})).toEqual({status:'corrupt'});
      expect(await commitCollection({type:'equip',character:'brook',id:'moon-pendant'})).toEqual({status:'corrupt'});
      expect(saved.get(COLLECTION_KEY)).toBe(raw);
      expect(saved.get(GACHA_STATE_KEY)).toBe(gacha);
    }
  });
});
