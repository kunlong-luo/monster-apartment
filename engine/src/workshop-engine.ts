/** Deterministic workshop actions and production settlement.
 * Public compatibility entrypoint: do not break existing save consumers. */
import {
  MACHINES,WORKERS,BOARD_SIZE,validIndex,TOWN_MARKET,TOWN_RESIDENTS,
  machineLevel,PATRON_IMPORT_PRICE,PREMIUM_EXTRA_CORES,PREMIUM_EXTRA_REWARD
} from './workshop-model';
import type {
  Craft,WorkerId,Machine,WorkshopState
} from './workshop-model';
import {runShift} from './workshop-production';
export * from './workshop-model';
export {runShift,advanceSafeAutoContractDay,projectMachineProduction,type MachineCycle} from './workshop-production';
export {workshopHint,workshopNextStep} from './workshop-guidance';
export type {WorkshopHint} from './workshop-guidance';
export {
  buyTownSupply,townMarketAvailable,deliverResidentRequest,
  residentRequestStock,residentRequestAvailable
} from './workshop-town';

const PRICE:Record<Craft,readonly [number,number]>={
  well:[40,88],garden:[48,98],kiln:[60,124],
};
export type UpgradeQuote={cost:number;next:2|3;requiresCompleted:number;canUpgrade:boolean};
/** Every upgrade is earned and bought; no automatic stat increases. */
export function machineUpgradeQuote(s:WorkshopState,index:number):UpgradeQuote|null {
  const machine=s.tiles[index];
  if(!machine)return null;
  const level=machineLevel(machine);
  if(level===3)return null;
  const next=(level+1) as 2|3;
  const cost=PRICE[machine.craft][next-2];
  const requiresCompleted=next===2?1:3;
  return {cost,next,requiresCompleted,canUpgrade:s.coins>=cost&&s.completed>=requiresCompleted};
}
export function upgradeMachine(s:WorkshopState,index:number):WorkshopState {
  if(!validIndex(index))return s;
  const quote=machineUpgradeQuote(s,index);
  if(!quote?.canUpgrade)return s;
  const tiles=s.tiles.slice();
  tiles[index]={...tiles[index]!,level:quote.next};
  return {...s,tiles,coins:s.coins-quote.cost};
}
export function workshopRank(completed:number):{level:1|2|3;zh:string;nextGoal:number|null}{
  if(completed>=5)return {level:3,zh:'月光大师工坊',nextGoal:null};
  if(completed>=3)return {level:2,zh:'星匠工坊',nextGoal:5};
  return {level:1,zh:'见习工坊',nextGoal:3};
}
/** A wrong purchase must never permanently strand a save without enough
 * currency to build the core kiln. Salvaging refunds 60% of base machine cost;
 * upgrades, stored water/fiber and the worker assignment are discarded. */
export function machineSalvageRefund(machine:Machine|null):number {
  return machine?Math.floor(MACHINES[machine.craft].cost*3/5):0;
}
/** Occupancy history is authoritative metadata inside the same save. A
 * different plot's construction, staffing or stock must not age this quote.
 * Never wrap a counter or mutate a prior reducer snapshot. */
function nextPlotOccupancy(s:WorkshopState,indices:readonly number[]):number[]|null{
  const revisions=s.plotOccupancy?.slice()??Array<number>(BOARD_SIZE).fill(0);
  for(const index of new Set(indices)){
    const next=revisions[index]+1;
    if(!Number.isSafeInteger(next)||next<1)return null;
    revisions[index]=next;
  }
  return revisions;
}
export function salvageMachine(s:WorkshopState,index:number):WorkshopState {
  if(!validIndex(index)||!s.tiles[index])return s;
  const refund=machineSalvageRefund(s.tiles[index]);
  const plotOccupancy=nextPlotOccupancy(s,[index]);
  if(!Number.isSafeInteger(s.coins+refund)||!plotOccupancy)return s;
  const tiles=s.tiles.slice();
  tiles[index]=null;
  return {...s,tiles,coins:s.coins+refund,plotOccupancy};
}
/** Quick-start only for the untouched, exact Day 1 starter board. We never
 * move a player's custom equipment, consume stored materials or silently
 * enable either automatic production or contract delivery. */
export function canPrepareStarterLine(s:WorkshopState):boolean {
  const untouched=(tile:Machine|null,craft:Craft)=>
    tile?.craft===craft&&tile.worker===null&&tile.stored===0&&tile.level===undefined;
  return s.version===2&&s.day===1&&s.coins===100&&s.completed===0&&
    s.failed===0&&s.last===null&&s.patron===null&&!s.auto&&
    s.warehouse.core===0&&s.market===undefined&&s.residentsHelped===undefined&&
    s.order.due===5&&s.order.cores===2&&s.order.reward===70&&!s.order.premium&&
    s.tiles.length===BOARD_SIZE&&s.tiles.every((tile,index)=>
      index===5?untouched(tile,'well'):
      index===7?untouched(tile,'garden'):tile===null);
}

/** One explicitly requested, atomic starting-layout transaction:
 * move the existing garden 08→07, build one kiln at 08 for its REAL cost,
 * then auto-assign three matching workers using existing domain rules.
 * Does not begin a shift, start a timer, settle an order or change a save key.
 */
export function prepareStarterLine(s:WorkshopState):WorkshopState {
  if(!canPrepareStarterLine(s)||s.coins<MACHINES.kiln.cost)return s;
  const moved=moveMachine(s,7,6);
  if(moved===s)return s;
  const built=placeMachine(moved,7,'kiln');
  if(built===moved)return s;
  return autoAssignWorkers(built);
}

export function newWorkshop():WorkshopState {
  const tiles:(Machine|null)[]=Array.from({length:BOARD_SIZE},()=>null);
  tiles[5]={craft:'well',worker:null,stored:0};
  tiles[7]={craft:'garden',worker:null,stored:0};
  return {version:2,day:1,coins:100,tiles,warehouse:{core:0},
    order:{due:5,cores:2,reward:70},last:null,completed:0,failed:0,patron:null};
}
/** A deliberate reset of a valid save starts a new board without recycling
 * the identities that another tab may still have quoted. */
export function resetWorkshop(s:WorkshopState):WorkshopState {
  let serial=s.deviceSerial??0;
  const plotOccupancy=nextPlotOccupancy(s,Array.from({length:BOARD_SIZE},(_,i)=>i));
  if(!Number.isSafeInteger(serial+2)||!plotOccupancy)return s;
  const next=newWorkshop();
  const tiles=next.tiles.map(tile=>tile?{...tile,instanceId:++serial}:null);
  return {...next,tiles,deviceSerial:serial,plotOccupancy,
    ...(s.deviceEpoch===undefined?{}:{deviceEpoch:s.deviceEpoch})};
}
export function placeMachine(s:WorkshopState,index:number,craft:Craft):WorkshopState {
  const item=MACHINES[craft];
  const serial=(s.deviceSerial??0)+1;
  if(!validIndex(index)||s.tiles[index]||!item||s.coins<item.cost||
     !Number.isSafeInteger(serial)||serial<1)return s;
  const plotOccupancy=nextPlotOccupancy(s,[index]);
  if(!plotOccupancy)return s;
  const tiles=s.tiles.slice();
  tiles[index]={craft,worker:null,stored:0,instanceId:serial};
  return {...s,tiles,coins:s.coins-item.cost,deviceSerial:serial,plotOccupancy};
}
export function moveMachine(s:WorkshopState,from:number,to:number):WorkshopState {
  if(!validIndex(from)||!validIndex(to)||!s.tiles[from]||s.tiles[to])return s;
  const plotOccupancy=nextPlotOccupancy(s,[from,to]);
  if(!plotOccupancy)return s;
  const tiles=s.tiles.map(t=>t?{...t}:null);
  tiles[to]=tiles[from];tiles[from]=null;
  return {...s,tiles,plotOccupancy};
}
export function assignWorker(s:WorkshopState,id:WorkerId,index:number):WorkshopState {
  if(!WORKERS[id]||!validIndex(index)||!s.tiles[index])return s;
  const tiles=s.tiles.map(t=>t?{...t,worker:t.worker===id?null:t.worker}:null);
  tiles[index]!.worker=id;
  return {...s,tiles};
}
/** One tap fills vacant matching machines without changing existing assignments,
 * creating equipment, spending coins, or moving the layout. The simulated
 * workshop state is the only source of truth for both UI and Pixi runtime. */
export function autoAssignWorkers(s:WorkshopState):WorkshopState {
  let next=s;
  for(const id of ['brook','fern','cinder'] as const){
    if(next.tiles.some(tile=>tile?.worker===id))continue;
    const index=next.tiles.findIndex(tile=>tile!==null && tile.worker===null &&
      MACHINES[tile.craft].skill===WORKERS[id].skill);
    if(index>=0)next=assignWorker(next,id,index);
  }
  return next;
}
export function unassignWorker(s:WorkshopState,id:WorkerId):WorkshopState {
  if(!WORKERS[id])return s;
  const tiles=s.tiles.map(t=>t?.worker===id?{...t,worker:null}:t);
  return tiles.every((t,i)=>t===s.tiles[i])?s:{...s,tiles};
}
/** Accept a genuine time-sensitive second contract. Its cores are not minted
 * automatically: both customers require the very same warehouse inventory.
 * There is no paid upgrade, romance click farming, or manufactured bonus.
 */
export function acceptPatronCommission(s:WorkshopState):WorkshopState {
  if(s.patron?.status!=='offered'||s.day>s.patron.due)return s;
  return {...s,patron:{...s.patron,status:'active'}};
}
/** Buy one physically stocked core from the visiting merchant.
 * Currency and warehouse change together, and only during the offer.
 * Existing saves need no migration: neither field is new. */
export function importPatronCore(s:WorkshopState):WorkshopState {
  if(!s.patron||!['offered','active'].includes(s.patron.status)
    ||s.day>s.patron.due||s.coins<PATRON_IMPORT_PRICE
    ||s.warehouse.core>=Number.MAX_SAFE_INTEGER)return s;
  return {...s,coins:s.coins-PATRON_IMPORT_PRICE,
    warehouse:{core:s.warehouse.core+1}};
}
/** One-way contract choice: five more cores, 120 higher reward,
 * and a higher failure penalty; standard delivery remains unchanged. */
export function acceptPremiumOrder(s:WorkshopState):WorkshopState {
  if(s.completed<1||s.order.premium||s.day>s.order.due
    ||!Number.isSafeInteger(s.order.cores+PREMIUM_EXTRA_CORES)
    ||!Number.isSafeInteger(s.order.reward+PREMIUM_EXTRA_REWARD))return s;
  return {...s,order:{...s.order,premium:true,
    cores:s.order.cores+PREMIUM_EXTRA_CORES,
    reward:s.order.reward+PREMIUM_EXTRA_REWARD}};
}

export type OrderChoiceForecast={
  standard:'fulfilled'|'missed';premium:'fulfilled'|'missed';
  patronIfPremium:'completed'|'missed'|'other';
};
/** Compare both contracts by running the real shift engine, without
 * touching the current state. Future staffing and placement are fixed. */
export function forecastOrderChoice(s:WorkshopState):OrderChoiceForecast|null {
  if(s.completed<1||s.order.premium||s.day>s.order.due)return null;
  const premium=acceptPremiumOrder(s);
  if(premium===s)return null;
  const project=(initial:WorkshopState):{
    fulfillment:'fulfilled'|'missed';guest:'completed'|'missed'|'other'
  }=>{
    let current=initial;
    for(let i=0;i<16&&current.day<=initial.order.due;i++)
      current=runShift(current);
    return {
      fulfillment:current.last?.fulfilled?'fulfilled':'missed',
      guest:current.patron?.status==='completed'?'completed':
        current.patron?.status==='missed'?'missed':'other',
    };
  };
  const normal=project(s),challenging=project(premium);
  return {
    standard:normal.fulfillment,
    premium:challenging.fulfillment,
    patronIfPremium:challenging.guest,
  };
}

/** A one-day, side-effect-free production preview. Uses the exact same
 * deterministic engine and does not advance time or write a save. */
export type NextShiftForecast={
  dayAfter:number;water:number;fiber:number;cores:number;blocked:string[];
  warehouseAfter:number;coinsAfter:number;
  willDeliver:boolean;willMiss:boolean;reward:number;
};
export function forecastNextShift(s:WorkshopState):NextShiftForecast {
  const next=runShift(s);
  const report=next.last!;
  return {
    dayAfter:next.day,water:report.water,fiber:report.fiber,cores:report.cores,
    blocked:[...report.blocked],warehouseAfter:next.warehouse.core,
    coinsAfter:next.coins,willDeliver:report.fulfilled,willMiss:report.lost,
    reward:report.fulfilled?s.order.reward:0,
  };
}
/** A side-effect-free what-if forecast; uses the very same shift engine.
 * Results assume today's staffing, layout and equipment stay unchanged. */
export type PatronForecast={
  available:number;required:number;deficit:number;completes:boolean;
  nextNormalOrder:'fulfilled'|'missed'|'pending';
};
export function forecastPatronCommission(s:WorkshopState):PatronForecast|null {
  const contract=s.patron;
  if(!contract||(contract.status!=='offered'&&contract.status!=='active')
    ||s.day>contract.due)return null;
  let future=contract.status==='offered'?acceptPatronCommission(s):s;
  let available=future.warehouse.core;
  let nextNormalOrder:PatronForecast['nextNormalOrder']='pending';
  const normalDue=s.order.due;
  const horizon=Math.max(contract.due,normalDue);
  // Old, hand-edited local saves must not cause enormous forecast loops.
  for(let i=0;i<16&&future.day<=horizon;i++){
    const day=future.day;
    const after=runShift(future);
    if(day===normalDue){
      nextNormalOrder=after.last?.fulfilled?'fulfilled':'missed';
    }
    if(day===contract.due){
      available=after.warehouse.core+
        (after.patron?.status==='completed'?contract.cores:0);
    }
    future=after;
  }
  return {available,required:contract.cores,
    deficit:Math.max(0,contract.cores-available),
    completes:future.patron?.status==='completed',nextNormalOrder};
}
export function validWorkshop(value:unknown):value is WorkshopState {
  if(!value||typeof value!=='object')return false;
  const s=value as Partial<WorkshopState>;
  if(s.version!==2||!Number.isSafeInteger(s.day)||s.day! < 1
      ||!Number.isSafeInteger(s.coins)||s.coins! < 0
      ||!Array.isArray(s.tiles)||s.tiles.length!==BOARD_SIZE
      ||!Number.isSafeInteger(s.warehouse?.core)||s.warehouse!.core<0
      ||!Number.isSafeInteger(s.order?.due)||!Number.isSafeInteger(s.order?.cores)
      ||!Number.isSafeInteger(s.order?.reward)||s.order!.cores<1
      ||s.order!.due<1||s.order!.reward<1
      ||(s.order?.premium!==undefined&&s.order.premium!==true)
      ||!Number.isSafeInteger(s.completed)||s.completed! < 0
      ||!Number.isSafeInteger(s.failed)||s.failed! < 0)return false;
  // A retained manual report is historical, but must not claim a delivery
  // or milestone contradicted by the authoritative cumulative ledger.
  // Preserve the existing tolerance for older saves with no report.
  if(s.last!=null){
    const report=s.last;
    if(typeof report!=='object'
      ||![report.water,report.fiber,report.cores].every(n=>Number.isSafeInteger(n)&&n>=0)
      ||!Array.isArray(report.blocked)||!report.blocked.every(reason=>typeof reason==='string')
      ||typeof report.fulfilled!=='boolean'||typeof report.lost!=='boolean'
      ||(report.fulfilled&&report.lost)
      ||(report.fulfilled&&s.completed===0)||(report.lost&&s.failed===0)
      ||(report.premium!==undefined&&typeof report.premium!=='boolean')
      ||(report.milestone!==undefined&&
        ((report.milestone!==3&&report.milestone!==5)||!report.fulfilled||s.completed!<report.milestone)))return false;
  }
  if(s.market!==undefined){
    if(!s.market||!Number.isSafeInteger(s.market.day)
      ||s.market.day<1||s.market.day>s.day!
      ||(!Object.hasOwn(TOWN_MARKET,s.market.kind)
        &&!Object.hasOwn(TOWN_RESIDENTS,s.market.kind)))return false;
  }
  if(s.auto!==undefined){
    const a=s.auto;
    if(!a||a.version!==1||typeof a.enabled!=='boolean'
      ||!Number.isSafeInteger(a.lastSimulatedAt)||a.lastSimulatedAt<0
      ||typeof a.layout!=='string'||a.layout.length>600
      ||!Array.isArray(a.nextDue)||a.nextDue.length!==BOARD_SIZE
      ||!a.nextDue.every(t=>Number.isSafeInteger(t)&&t>=0)
      ||(a.autoDeliver!==undefined&&typeof a.autoDeliver!=='boolean')
      ||(a.nextContractAt!==undefined&&
        (!Number.isSafeInteger(a.nextContractAt)||a.nextContractAt<0))
      ||!a.produced||!['water','fiber','cores'].every(k=>{
        const n=a.produced?.[k as keyof typeof a.produced];
        return Number.isSafeInteger(n)&&n>=0;
      }))return false;
  }
  if(s.residentsHelped!==undefined&&(!Number.isSafeInteger(s.residentsHelped)
    ||s.residentsHelped<0||s.residentsHelped>s.day!))return false;
  if(s.patron!==undefined&&s.patron!==null){
    const p=s.patron;
    if(!p||!['offered','active','completed','missed','expired'].includes(p.status)
      ||!Number.isSafeInteger(p.due)||p.due<5||p.due>=(s.day??0)+20
      ||!Number.isSafeInteger(p.cores)||p.cores<5
      ||!Number.isSafeInteger(p.reward)||p.reward<=0)return false;
  }
  if(s.deviceEpoch!==undefined&&(typeof s.deviceEpoch!=='string'||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(s.deviceEpoch)))return false;
  if(s.deviceSerial!==undefined&&(!Number.isSafeInteger(s.deviceSerial)||s.deviceSerial<1))return false;
  if(s.plotOccupancy!==undefined&&(!Array.isArray(s.plotOccupancy)||
    s.plotOccupancy.length!==BOARD_SIZE||
    !Array.from(s.plotOccupancy).every(n=>Number.isSafeInteger(n)&&n>=0)))return false;
  const instances=new Set<number>();
  const staffed=new Set<string>();
  for(const t of s.tiles){
    if(t===null)continue;
    if(!t||!Object.hasOwn(MACHINES,t.craft)||!Number.isSafeInteger(t.stored)
        ||t.stored<0||t.worker!==null&&!Object.hasOwn(WORKERS,t.worker)
        ||t.level!==undefined&&t.level!==2&&t.level!==3)return false;
    if(t.instanceId!==undefined){
      if(!Number.isSafeInteger(t.instanceId)||t.instanceId<1||s.deviceSerial===undefined||
         t.instanceId>s.deviceSerial||instances.has(t.instanceId))return false;
      instances.add(t.instanceId);
    }
    if(t.worker){if(staffed.has(t.worker))return false;staffed.add(t.worker);}
  }
  return true;
}
