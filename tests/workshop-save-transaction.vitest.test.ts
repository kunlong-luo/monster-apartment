import {describe,expect,it} from 'vitest';
import {newWorkshop,runShift} from '../engine/src/workshop-engine';
import {startWorkshopAuto,simulateWorkshopAutoUntil} from '../engine/src/workshop-auto-production';
import {WORKSHOP_SAVE_KEY,WORKSHOP_SAVE_LOCK,parseWorkshopSnapshot,transactWorkshopSave,
  writeWorkshopSnapshot,withWorkshopSaveLock} from '../engine/src/workshop-save-transaction';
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
