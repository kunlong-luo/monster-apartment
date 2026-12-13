import {describe,expect,it,vi} from 'vitest';
import {newWorkshop,validWorkshop,resetWorkshop,runShift,upgradeMachine,salvageMachine,assignWorker,moveMachine,placeMachine,buyTownSupply} from '../engine/src/workshop-engine';
import {startWorkshopAuto,simulateWorkshopAutoUntil,workshopAutoLayout} from '../engine/src/workshop-auto-production';
import {WORKSHOP_SAVE_KEY,WORKSHOP_SAVE_LOCK,parseWorkshopSnapshot,transactWorkshopSave,
  writeWorkshopSnapshot,withWorkshopSaveLock,subscribeSaveNotifications,beginWorkshopDeviceEpoch,decodeDomainSave,readDomainSave,writeDomainSaveLocked} from '../engine/src/workshop-save-transaction';
import {plotTarget,matchesPlotTarget} from '../engine/src/workshop-runtime-contract';
import {workshopStagePlotPatch} from '../engine/src/workshop-stage-diff';
import {reduceWorldAction,commitWorldAction,worldCommand} from '../src/lib/moonwork/world-store';
import {setWorkshopAutoEnabled,setWorkshopAutoContractEnabled} from '../src/lib/moonwork/workshop-auto-runtime';

function storage(initial:string|null=null){
  const map=new Map<string,string>();
  if(initial!==null)map.set(WORKSHOP_SAVE_KEY,initial);
  return {
    getItem:(key:string)=>map.get(key)??null,
    setItem:(key:string,value:string)=>{map.set(key,value);},
  };
}
function queuedLocks(){
  let tail:Promise<unknown>=Promise.resolve();
  const names:string[]=[];
  const locks={
    request:(name:string,_opts:unknown,callback:(lock:object)=>unknown)=>{
      names.push(name);
      const next=tail.then(()=>callback({name}));
      tail=next.then(()=>undefined,()=>undefined);
      return next;
    },
  } as unknown as LockManager;
  return {locks,names};
}
describe('R05 exclusive V2 world save transactions',()=>{
  it('serializes same-day purchases and never charges twice',async()=>{
    const s=storage(JSON.stringify(newWorkshop()));
    const {locks,names}=queuedLocks();
    const [a,b]=await Promise.all([
      transactWorkshopSave(s,locks,w=>reduceWorldAction(w,'marketCore')),
      transactWorkshopSave(s,locks,w=>reduceWorldAction(w,'marketCore')),
    ]);
    expect([a,b]).toEqual(['applied','unchanged']);
    expect(parseWorkshopSnapshot(s.getItem(WORKSHOP_SAVE_KEY))!.market?.kind).toBe('core');
    expect(names).toEqual([WORKSHOP_SAVE_LOCK,WORKSHOP_SAVE_LOCK]);
  });
  it('rejects a queued old-day purchase after a shift, then accepts a fresh quote',async()=>{
    const initial=newWorkshop();
    const s=storage(JSON.stringify(initial));
    const {locks}=queuedLocks();
    expect(await Promise.all([
      transactWorkshopSave(s,locks,runShift),
      commitWorldAction(s,worldCommand(initial,'marketCore'),locks),
    ])).toEqual(['applied','stale']);
    const next=runShift(initial);
    expect(parseWorkshopSnapshot(s.getItem(WORKSHOP_SAVE_KEY))).toEqual(next);
    expect(await commitWorldAction(s,worldCommand(next,'marketCore'),locks)).toBe('applied');
    expect(parseWorkshopSnapshot(s.getItem(WORKSHOP_SAVE_KEY))).toEqual(reduceWorldAction(next,'marketCore'));
  });
  it('retains auto production while a town purchase is pending',async()=>{
    let world=newWorkshop();
    world.tiles[5]!.worker='brook';
    world=startWorkshopAuto(world,1000);
    const s=storage(JSON.stringify(world));
    const {locks}=queuedLocks();
    expect(await Promise.all([
      transactWorkshopSave(s,locks,w=>simulateWorkshopAutoUntil(w,31000)),
      transactWorkshopSave(s,locks,w=>reduceWorldAction(w,'marketCore')),
    ])).toEqual(['applied','applied']);
    const actual=parseWorkshopSnapshot(s.getItem(WORKSHOP_SAVE_KEY))!;
    expect(actual).toEqual(
      reduceWorldAction(simulateWorkshopAutoUntil(world,31000),'marketCore'));
    expect(actual.auto?.produced.water).toBeGreaterThanOrEqual(2);
  });
  it('preserves invalid commission receipts and never settles a corrupt record',async()=>{
    const base=newWorkshop();
    const blank={water:0,fiber:0,cores:0,blocked:[],fulfilled:false,lost:false};
    const {locks}=queuedLocks();
    for(const last of [
      {...blank,fulfilled:true},
      {...blank,lost:true},
      {...blank,fulfilled:true,lost:true},
      {...blank,milestone:5},
      {...blank,blocked:'broken'},
      {...blank,cores:-1},
      {...blank,fulfilled:'true'},
    ]){
      const raw=JSON.stringify({...base,last});
      const s=storage(raw);
      expect(parseWorkshopSnapshot(raw)).toBeNull();
      expect(await transactWorkshopSave(s,locks,runShift)).toBe('corrupt');
      expect(s.getItem(WORKSHOP_SAVE_KEY)).toBe(raw);
    }
    const delivered=runShift({...base,day:5,warehouse:{core:2}});
    expect(delivered.completed).toBe(1);
    expect(parseWorkshopSnapshot(JSON.stringify(delivered))).toEqual(delivered);
    const missed=runShift({...base,day:5});
    expect(missed.failed).toBe(1);
    expect(parseWorkshopSnapshot(JSON.stringify(missed))).toEqual(missed);
    expect(parseWorkshopSnapshot(JSON.stringify({...delivered,last:{...delivered.last,milestone:5}}))).toBeNull();
  });

  it('protects invalid saves, missing locks and stale snapshots',async()=>{
    const {locks}=queuedLocks();
    const corrupted=storage('{not-json');
    expect(await transactWorkshopSave(corrupted,locks,runShift)).toBe('corrupt');
    expect(corrupted.getItem(WORKSHOP_SAVE_KEY)).toBe('{not-json');
    const s=storage(JSON.stringify(newWorkshop()));
    const old=s.getItem(WORKSHOP_SAVE_KEY);
    expect(await transactWorkshopSave(s,undefined,runShift)).toBe('unavailable');
    expect(s.getItem(WORKSHOP_SAVE_KEY)).toBe(old);
    s.setItem(WORKSHOP_SAVE_KEY,JSON.stringify(runShift(newWorkshop())));
    expect(writeWorkshopSnapshot(s,old,newWorkshop())).toBe('conflict');
    expect((await withWorkshopSaveLock(locks,()=>42)).status).toBe('ok');
    const broken={getItem:s.getItem,setItem:()=>{throw Error('quota');}};
    expect(await transactWorkshopSave(broken,locks,runShift)).toBe('error');
  });
});

describe('U10 recovery-bound business commands',()=>{
  it('rejects every old market/contract command queued behind replacement, while a fresh purchase applies',async()=>{
    const legacy=newWorkshop();
    const initial=beginWorkshopDeviceEpoch(legacy,'11111111-1111-4111-8111-111111111111');
    const restored=beginWorkshopDeviceEpoch(initial,'22222222-2222-4222-8222-222222222222');
    const store=storage(JSON.stringify(initial)),{locks}=queuedLocks();
    const commands=(['marketWater','marketFiber','marketCore','resident','premium','accept','import'] as const)
      .map(type=>worldCommand(initial,type));
    expect(await Promise.all([transactWorkshopSave(store,locks,()=>restored),
      ...commands.map(command=>commitWorldAction(store,command,locks))]))
      .toEqual(['applied',...commands.map(()=> 'stale')]);
    expect(store.getItem(WORKSHOP_SAVE_KEY)).toBe(JSON.stringify(restored));
    expect(await commitWorldAction(store,worldCommand(legacy,'marketWater'),locks)).toBe('stale');
    expect(await commitWorldAction(store,worldCommand(restored,'marketWater'),locks)).toBe('applied');
    expect(parseWorkshopSnapshot(store.getItem(WORKSHOP_SAVE_KEY))).toEqual(buyTownSupply(restored,'water'));
  });
  it('rejects all stale auto toggles after recovery and permits current explicit commands',async()=>{
    const initial=beginWorkshopDeviceEpoch(newWorkshop(),'11111111-1111-4111-8111-111111111111');
    const restored=beginWorkshopDeviceEpoch(initial,'22222222-2222-4222-8222-222222222222');
    const store=storage(JSON.stringify(restored)),{locks}=queuedLocks();
    vi.stubGlobal('navigator',{locks});
    vi.stubGlobal('window',{localStorage:store,dispatchEvent:()=>true});
    try{
      for(const enabled of [true,false]){
        expect(await setWorkshopAutoEnabled(enabled,initial.deviceEpoch)).toBe('stale');
        expect(await setWorkshopAutoContractEnabled(enabled,initial.deviceEpoch)).toBe('stale');
      }
      expect(store.getItem(WORKSHOP_SAVE_KEY)).toBe(JSON.stringify(restored));
      expect(await setWorkshopAutoEnabled(true,restored.deviceEpoch)).toBe('enabled');
      expect(await setWorkshopAutoContractEnabled(true,restored.deviceEpoch)).toBe('enabled');
      expect(await setWorkshopAutoEnabled(false,initial.deviceEpoch)).toBe('stale');
      expect(parseWorkshopSnapshot(store.getItem(WORKSHOP_SAVE_KEY))?.auto?.enabled).toBe(true);
      expect(await setWorkshopAutoEnabled(false,restored.deviceEpoch)).toBe('paused');
    }finally{vi.unstubAllGlobals();}
  });
});

describe('U10 device command targets',()=>{
  it('rejects an empty plot that was built and salvaged while an old build or move waits',async()=>{
    const initial=beginWorkshopDeviceEpoch(newWorkshop(),'11111111-1111-4111-8111-111111111111');
    const empty=plotTarget(initial,6),source=plotTarget(initial,5);
    const untouched=plotTarget(initial,8);
    const store=storage(JSON.stringify(initial)),{locks}=queuedLocks();
    const oldBuild=(w:typeof initial)=>matchesPlotTarget(w,empty)?placeMachine(w,6,'well'):w;
    const oldMove=(w:typeof initial)=>matchesPlotTarget(w,empty)&&matchesPlotTarget(w,source)?moveMachine(w,5,6):w;
    expect(await Promise.all([
      transactWorkshopSave(store,locks,w=>placeMachine(w,6,'well')),
      transactWorkshopSave(store,locks,w=>salvageMachine(w,6)),
      transactWorkshopSave(store,locks,oldBuild),
      transactWorkshopSave(store,locks,oldMove),
    ])).toEqual(['applied','applied','unchanged','unchanged']);
    const current=salvageMachine(placeMachine(initial,6,'well'),6);
    expect(current.coins).toBe(91);
    expect(current.tiles[6]).toBeNull();
    expect(current.plotOccupancy?.[6]).toBe(2);
    expect(current.deviceEpoch).toBe(initial.deviceEpoch);
    expect(store.getItem(WORKSHOP_SAVE_KEY)).toBe(JSON.stringify(current));
    expect(matchesPlotTarget(current,empty)).toBe(false);
    expect(matchesPlotTarget(current,source)).toBe(true);
    expect(matchesPlotTarget(current,untouched)).toBe(true);
    const fresh=plotTarget(current,6);
    expect(await transactWorkshopSave(store,locks,w=>matchesPlotTarget(w,fresh)&&matchesPlotTarget(w,source)?moveMachine(w,5,6):w)).toBe('applied');
    const moved=moveMachine(current,5,6);
    expect(parseWorkshopSnapshot(store.getItem(WORKSHOP_SAVE_KEY))).toEqual(moved);
    expect(moved.plotOccupancy?.[5]).toBe(1);
    expect(moved.plotOccupancy?.[6]).toBe(3);
    const returned=moveMachine(moved,6,5);
    expect(returned.tiles).toEqual(current.tiles);
    expect(matchesPlotTarget(returned,source)).toBe(false);
    expect(matchesPlotTarget(returned,fresh)).toBe(false);
    expect(matchesPlotTarget(returned,untouched)).toBe(true);
    const quote=plotTarget(returned,6);
    expect(placeMachine(returned,6,'well').plotOccupancy?.[6]).toBe(5);
    expect(matchesPlotTarget(returned,quote)).toBe(true);
    expect(initial.plotOccupancy).toBeUndefined();
  });
  it('preserves occupancy through non-layout operations and validates legacy, reset and counter exhaustion',()=>{
    const legacy=newWorkshop();
    const initial=placeMachine({...legacy,coins:300,completed:3},6,'well');
    const empty=plotTarget(initial,8);
    const staffed=assignWorker(initial,'brook',6);
    const upgraded=upgradeMachine(staffed,6);
    const purchased=buyTownSupply(upgraded,'water');
    const shifted=runShift(purchased);
    const automatic=simulateWorkshopAutoUntil(startWorkshopAuto(shifted,0),30_000);
    for(const state of [staffed,upgraded,purchased,shifted,automatic]){
      expect(state.plotOccupancy).toEqual(initial.plotOccupancy);
      expect(matchesPlotTarget(state,empty)).toBe(true);
      expect(parseWorkshopSnapshot(JSON.stringify(state))).toEqual(state);
    }
    expect(JSON.stringify(parseWorkshopSnapshot(JSON.stringify(legacy)))).toBe(JSON.stringify(legacy));
    const reset=resetWorkshop(initial);
    expect(reset.plotOccupancy?.[6]).toBe(2);
    expect(reset.plotOccupancy?.[8]).toBe(1);
    expect(matchesPlotTarget(reset,empty)).toBe(false);
    const revisions=Array<number>(15).fill(0);
    for(const invalid of [null,[],[...revisions,0],revisions.map((n,i)=>i===6?-1:n),
      revisions.map((n,i)=>i===6?1.5:n),revisions.map((n,i)=>i===6?'1':n),
      revisions.map((n,i)=>i===6?Number.MAX_SAFE_INTEGER+1:n)]){
      expect(parseWorkshopSnapshot(JSON.stringify({...legacy,plotOccupancy:invalid}))).toBeNull();
    }
    const exhausted={...initial,plotOccupancy:revisions.map((n,i)=>i===5||i===8?Number.MAX_SAFE_INTEGER:n)};
    expect(parseWorkshopSnapshot(JSON.stringify(exhausted))).toEqual(exhausted);
    expect(placeMachine(exhausted,8,'well')).toBe(exhausted);
    expect(moveMachine(exhausted,5,0)).toBe(exhausted);
    expect(moveMachine(exhausted,6,8)).toBe(exhausted);
    expect(salvageMachine(exhausted,5)).toBe(exhausted);
    expect(resetWorkshop(exhausted)).toBe(exhausted);
  });
  it('rejects identical device and empty-plot quotes across recovery epochs without changing economics',async()=>{
    const legacy=placeMachine(newWorkshop(),6,'well');
    const first=beginWorkshopDeviceEpoch(legacy,'11111111-1111-4111-8111-111111111111');
    const restored=beginWorkshopDeviceEpoch(first,'22222222-2222-4222-8222-222222222222');
    expect(restored).toEqual({...first,deviceEpoch:'22222222-2222-4222-8222-222222222222'});
    expect(restored.tiles[6]?.instanceId).toBe(first.tiles[6]?.instanceId);
    for(const index of [5,6,8]){
      expect(matchesPlotTarget(restored,plotTarget(legacy,index),true)).toBe(false);
      expect(matchesPlotTarget(restored,plotTarget(first,index),true)).toBe(false);
      expect(matchesPlotTarget(restored,plotTarget(restored,index),true)).toBe(true);
    }
    const raw=JSON.stringify(restored),store=storage(raw),{locks}=queuedLocks();
    const old=plotTarget(first,6);
    expect(await transactWorkshopSave(store,locks,w=>matchesPlotTarget(w,old,true)?salvageMachine(w,6):w)).toBe('unchanged');
    expect(store.getItem(WORKSHOP_SAVE_KEY)).toBe(raw);
    const fresh=plotTarget(restored,6);
    expect(await transactWorkshopSave(store,locks,w=>matchesPlotTarget(w,fresh,true)?salvageMachine(w,6):w)).toBe('applied');
    expect(parseWorkshopSnapshot(store.getItem(WORKSHOP_SAVE_KEY))).toEqual(salvageMachine(restored,6));
    expect(resetWorkshop(first).deviceEpoch).toBe(first.deviceEpoch);
    expect(parseWorkshopSnapshot(JSON.stringify({...legacy,deviceEpoch:'bad'}))).toBeNull();
    expect(()=>beginWorkshopDeviceEpoch(first,first.deviceEpoch)).toThrow();
    expect(()=>beginWorkshopDeviceEpoch(first,'bad')).toThrow();
    const actual=beginWorkshopDeviceEpoch(first);
    expect(actual.deviceEpoch).not.toBe(first.deviceEpoch);
    expect(parseWorkshopSnapshot(JSON.stringify(actual))).toEqual(actual);
  });
  it('rejects a legacy or identified stale quote after an identical replacement under the real transaction reducer',async()=>{
    const initial=newWorkshop();
    const legacy=plotTarget(initial,5);
    const store=storage(JSON.stringify(initial));
    const {locks}=queuedLocks();
    const rebuild=(w:typeof initial)=>placeMachine(salvageMachine(w,5),5,'well');
    expect(await transactWorkshopSave(store,locks,rebuild)).toBe('applied');
    const first=parseWorkshopSnapshot(store.getItem(WORKSHOP_SAVE_KEY))!;
    expect(first.coins).toBe(91);
    expect(first.tiles[5]?.instanceId).toBe(1);
    expect(matchesPlotTarget(first,legacy,true)).toBe(false);
    const quote=plotTarget(first,5);
    expect(await transactWorkshopSave(store,locks,rebuild)).toBe('applied');
    const second=parseWorkshopSnapshot(store.getItem(WORKSHOP_SAVE_KEY))!;
    expect(second.coins).toBe(82);
    expect(second.tiles[5]?.instanceId).toBe(2);
    expect(second.deviceSerial).toBe(2);
    const raw=store.getItem(WORKSHOP_SAVE_KEY);
    expect(await transactWorkshopSave(store,locks,w=>matchesPlotTarget(w,quote,true)?salvageMachine(w,5):w)).toBe('unchanged');
    expect(store.getItem(WORKSHOP_SAVE_KEY)).toBe(raw);
    const fresh=plotTarget(second,5);
    expect(await transactWorkshopSave(store,locks,w=>matchesPlotTarget(w,fresh,true)?salvageMachine(w,5):w)).toBe('applied');
    const after=parseWorkshopSnapshot(store.getItem(WORKSHOP_SAVE_KEY))!;
    expect(after.coins).toBe(95);
    expect(after.deviceSerial).toBe(2);
    expect(after.tiles[5]).toBeNull();
    const next=placeMachine(after,5,'well');
    expect(next.tiles[5]?.instanceId).toBe(3);
  });
  it('preserves identity across production, purchase, staffing, movement and upgrade',()=>{
    const initial={...newWorkshop(),coins:300,completed:3};
    const built=placeMachine(initial,6,'well');
    const id=built.tiles[6]!.instanceId;
    const staffed=assignWorker(built,'brook',6);
    const moved=moveMachine(staffed,6,1);
    const upgraded=upgradeMachine(moved,1);
    const purchased=buyTownSupply(upgraded,'water');
    const shifted=runShift(purchased);
    const automatic=simulateWorkshopAutoUntil(startWorkshopAuto(shifted,0),30_000);
    for(const state of [moved,upgraded,purchased,shifted,automatic]){
      expect(state.tiles[1]?.instanceId).toBe(id);
      expect(state.deviceSerial).toBe(id);
      expect(parseWorkshopSnapshot(JSON.stringify(state))).toEqual(state);
    }
    expect(matchesPlotTarget(automatic,plotTarget(upgraded,1))).toBe(true);
    expect(matchesPlotTarget(automatic,plotTarget(built,6))).toBe(false);
  });
  it('does not inherit a replaced device clock or visual patch identity',()=>{
    const initial=newWorkshop();
    const first=placeMachine(salvageMachine(initial,5),5,'well');
    const second=placeMachine(salvageMachine(first,5),5,'well');
    expect(workshopAutoLayout(first)).not.toBe(workshopAutoLayout(second));
    expect(workshopStagePlotPatch(first,second)).toEqual({rebuildPlots:[5],stockPlots:[]});
    expect(matchesPlotTarget(second,plotTarget(first,5))).toBe(false);
  });
  it('accepts unchanged legacy bytes, rejects invalid identities and never recycles them on a valid reset',()=>{
    const legacy=newWorkshop();
    const raw=JSON.stringify(legacy);
    expect(parseWorkshopSnapshot(raw)).toEqual(legacy);
    expect(JSON.stringify(parseWorkshopSnapshot(raw))).toBe(raw);
    const first=placeMachine(legacy,6,'kiln');
    const reset=resetWorkshop(first);
    expect(reset.coins).toBe(100);
    expect(reset.day).toBe(1);
    expect(reset.deviceSerial).toBe(3);
    expect(reset.tiles[5]?.instanceId).toBe(2);
    expect(reset.tiles[7]?.instanceId).toBe(3);
    expect(matchesPlotTarget(reset,plotTarget(legacy,5))).toBe(false);
    expect(resetWorkshop(reset).deviceSerial).toBe(5);
    expect(parseWorkshopSnapshot(JSON.stringify(reset))).toEqual(reset);
    const invalid=(instanceId:number,deviceSerial:number|undefined)=>({
      ...first,deviceSerial,tiles:first.tiles.map((tile,i)=>i===6?{...tile!,instanceId}:tile)
    });
    for(const state of [invalid(0,1),invalid(-1,1),invalid(1.5,2),invalid(2,1),
      invalid(1,undefined),{...first,deviceSerial:0},{...first,deviceSerial:1.5},
      {...first,tiles:first.tiles.map((tile,i)=>i===5?{...tile!,instanceId:1}:tile)}]){
      expect(parseWorkshopSnapshot(JSON.stringify(state))).toBeNull();
    }
    const exhausted={...first,deviceSerial:Number.MAX_SAFE_INTEGER};
    expect(placeMachine(exhausted,0,'well')).toBe(exhausted);
    expect(resetWorkshop(exhausted)).toBe(exhausted);
  });
  it('allows ordinary output but not a different level, worker or device',()=>{
    const initial=newWorkshop();
    const target=plotTarget(initial,5);
    const production={...initial,tiles:initial.tiles.map((tile,i)=>i===5?{...tile!,stored:4}:tile)};
    expect(matchesPlotTarget(production,target)).toBe(true);
    expect(matchesPlotTarget(production,target,true)).toBe(false);
    expect(matchesPlotTarget(assignWorker(initial,'brook',5),target)).toBe(false);
    expect(matchesPlotTarget(moveMachine(initial,5,6),target)).toBe(false);
    expect(matchesPlotTarget(initial,plotTarget(initial,6))).toBe(true);
    expect(matchesPlotTarget(moveMachine(initial,5,6),plotTarget(initial,6))).toBe(false);
    expect(plotTarget(initial,-1)).toBeNull();
    expect(matchesPlotTarget(initial,null)).toBe(false);
  });
  it('a second queued upgrade cannot buy the next level of the same machine',async()=>{
    const initial={...newWorkshop(),coins:300,completed:3};
    const target=plotTarget(initial,5);
    const s=storage(JSON.stringify(initial));
    const {locks}=queuedLocks();
    const apply=(w:typeof initial)=>matchesPlotTarget(w,target)?upgradeMachine(w,5):w;
    expect(await Promise.all([transactWorkshopSave(s,locks,apply),transactWorkshopSave(s,locks,apply)]))
      .toEqual(['applied','unchanged']);
    const upgraded=upgradeMachine(initial,5);
    expect(upgraded.coins).toBe(260);
    expect(parseWorkshopSnapshot(s.getItem(WORKSHOP_SAVE_KEY))).toEqual(upgraded);
    expect(await transactWorkshopSave(s,locks,w=>matchesPlotTarget(w,target,true)?salvageMachine(w,5):w))
      .toBe('unchanged');
    expect(parseWorkshopSnapshot(s.getItem(WORKSHOP_SAVE_KEY))).toEqual(upgraded);
  });
});

describe('U10 save notification bridge',()=>{
  it('filters keys, wakes on visible resume and detaches every listener',()=>{
    const win=new EventTarget(),doc=new EventTarget();
    let hidden=true;
    vi.stubGlobal('window',win);
    vi.stubGlobal('document',Object.assign(doc,{get hidden(){return hidden;}}));
    const callback=vi.fn();
    const detach=subscribeSaveNotifications(['primary'],['saved'],callback);
    const storage=(key:string|null)=>Object.assign(new Event('storage'),{key});
    try{
      win.dispatchEvent(storage('other'));
      win.dispatchEvent(storage('primary'));
      win.dispatchEvent(storage(null));
      win.dispatchEvent(new Event('saved'));
      win.dispatchEvent(new Event('focus'));
      win.dispatchEvent(new Event('pageshow'));
      doc.dispatchEvent(new Event('visibilitychange'));
      expect(callback.mock.calls.map(args=>args[0])).toEqual(['storage','storage','local','resume','resume']);
      hidden=false;
      Object.defineProperty(doc,'hidden',{value:false,configurable:true});
      doc.dispatchEvent(new Event('visibilitychange'));
      expect(callback).toHaveBeenCalledTimes(6);
      detach();
      win.dispatchEvent(storage('primary'));
      win.dispatchEvent(new Event('saved'));
      win.dispatchEvent(new Event('focus'));
      win.dispatchEvent(new Event('pageshow'));
      doc.dispatchEvent(new Event('visibilitychange'));
      expect(callback).toHaveBeenCalledTimes(6);
    }finally{detach();vi.unstubAllGlobals();}
  });
});

describe('I06 common domain read and commit contract',()=>{
  it('distinguishes missing, unavailable, corrupt and future bytes without writing',async()=>{
    const {locks}=queuedLocks();
    const raw=JSON.stringify({...newWorkshop(),version:99});
    const store=storage(raw);
    const reducer=vi.fn(runShift);
    expect(decodeDomainSave(null,2,validWorkshop).status).toBe('confirmed-missing');
    expect(decodeDomainSave(undefined,2,validWorkshop).status).toBe('unavailable');
    expect(decodeDomainSave('{bad',2,validWorkshop).status).toBe('corrupt');
    expect(readDomainSave(store,WORKSHOP_SAVE_KEY,2,validWorkshop)).toEqual({status:'unsupported-version',raw});
    expect(await transactWorkshopSave(store,locks,reducer)).toBe('unsupported-version');
    expect(reducer).not.toHaveBeenCalled();
    expect(store.getItem(WORKSHOP_SAVE_KEY)).toBe(raw);
    const denied={getItem:()=>{throw Error('denied');},setItem:vi.fn()};
    expect(await transactWorkshopSave(denied,locks,reducer)).toBe('unavailable');
    expect(denied.setItem).not.toHaveBeenCalled();
  });
  it('confirms exact bytes even after a thrown write or notification',async()=>{
    const initial=newWorkshop(),raw=JSON.stringify(initial),next=runShift(initial);
    const base=storage(raw),{locks}=queuedLocks();
    const throwsAfterWrite={getItem:base.getItem,setItem:(key:string,value:string)=>{
      base.setItem(key,value);throw Error('observer after write');
    }};
    expect(await transactWorkshopSave(throwsAfterWrite,locks,()=>next,()=>{throw Error('notification');})).toBe('applied');
    expect(base.getItem(WORKSHOP_SAVE_KEY)).toBe(JSON.stringify(next));
    const blocked=storage(raw);
    let wrote=false;
    const lostAck={getItem:(key:string)=>{if(wrote)throw Error('confirmation denied');return blocked.getItem(key);},
      setItem:(key:string,value:string)=>{blocked.setItem(key,value);wrote=true;}};
    expect(await transactWorkshopSave(lostAck,locks,()=>next)).toBe('pending');
    expect(blocked.getItem(WORKSHOP_SAVE_KEY)).toBe(JSON.stringify(next));
    const denied={getItem:base.getItem,setItem:()=>{throw Error('quota');}};
    expect(writeDomainSaveLocked(denied,WORKSHOP_SAVE_KEY,JSON.stringify(next),initial,validWorkshop)).toBe('failed');
    expect(base.getItem(WORKSHOP_SAVE_KEY)).toBe(JSON.stringify(next));
  });
  it('does not run a busy tick or rewrite unchanged legacy bytes',async()=>{
    const raw=JSON.stringify({...newWorkshop(),legacyNote:{keep:true}});
    const base=storage(raw),{locks}=queuedLocks();
    const set=vi.spyOn(base,'setItem');
    const busy={request:(_name:string,_opts:unknown,cb:(lock:null)=>unknown)=>Promise.resolve(cb(null))} as unknown as LockManager;
    const reducer=vi.fn(runShift);
    expect(await transactWorkshopSave(base,busy,reducer,undefined,{ifAvailable:true})).toBe('busy');
    expect(reducer).not.toHaveBeenCalled();
    expect(await transactWorkshopSave(base,locks,w=>w)).toBe('unchanged');
    expect(set).not.toHaveBeenCalled();
    expect(base.getItem(WORKSHOP_SAVE_KEY)).toBe(raw);
    expect(await transactWorkshopSave(base,locks,runShift)).toBe('applied');
    expect(JSON.parse(base.getItem(WORKSHOP_SAVE_KEY)!)).toMatchObject({legacyNote:{keep:true}});
  });
});
