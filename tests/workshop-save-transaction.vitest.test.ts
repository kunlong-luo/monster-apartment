import {describe,expect,it,vi} from 'vitest';
import {newWorkshop,runShift,upgradeMachine,salvageMachine,assignWorker,moveMachine} from '../engine/src/workshop-engine';
import {startWorkshopAuto,simulateWorkshopAutoUntil} from '../engine/src/workshop-auto-production';
import {WORKSHOP_SAVE_KEY,WORKSHOP_SAVE_LOCK,parseWorkshopSnapshot,transactWorkshopSave,
  writeWorkshopSnapshot,withWorkshopSaveLock,subscribeSaveNotifications} from '../engine/src/workshop-save-transaction';
import {plotTarget,matchesPlotTarget} from '../engine/src/workshop-runtime-contract';
import {reduceWorldAction,commitWorldAction,worldCommand} from '../src/lib/moonwork/world-store';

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
      expect(await transactWorkshopSave(s,locks,runShift)).toBe('missing');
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
    expect(await transactWorkshopSave(corrupted,locks,runShift)).toBe('missing');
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

describe('U10 device command targets',()=>{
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
