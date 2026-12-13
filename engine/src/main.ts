import { WORKERS, MACHINES, newWorkshop, resetWorkshop, validWorkshop,
  placeMachine, moveMachine, salvageMachine, machineSalvageRefund, assignWorker, autoAssignWorkers, prepareStarterLine, runShift, acceptPatronCommission,
  upgradeMachine, forecastPatronCommission, importPatronCore, PATRON_IMPORT_PRICE,
  PREMIUM_ORDER_PENALTY, STANDARD_ORDER_PENALTY } from './workshop-engine';
import type { WorkshopState, WorkerId, Craft } from './workshop-engine';
import { mountWorkshopLab } from './workshop-lab-stage';
import type {WorkshopAction,WorkshopRuntimeController,WorkshopSelectionListener,WorkshopPresentationMode,ContractTarget,PlotTarget} from './workshop-runtime-contract';
import {matchesContractTarget,matchesPlotTarget,plotTarget} from './workshop-runtime-contract';
import {
  WORKSHOP_SAVE_KEY,WORKSHOP_CHANGE_EVENT,parseWorkshopSnapshot,
  writeWorkshopSnapshot,withWorkshopSaveLock,subscribeSaveNotifications,beginWorkshopDeviceEpoch
} from './workshop-save-transaction';

const STORAGE=WORKSHOP_SAVE_KEY;
/** Bind the Pixi stage and game actions to the single Next.js React shell.
 * React owns every visible business control, readout and catalog.
 * This runtime owns only Pixi, transient selection, status and persistence. */
export async function mountWorkshopGame(root:HTMLElement,
  assetBase:string=document.baseURI,
  onSelectionChange?:WorkshopSelectionListener,
  initialPresentationMode:WorkshopPresentationMode='grid'
):Promise<WorkshopRuntimeController>{
if(root.dataset.reactControls!=='true')
  throw Error('工坊必须由 Next.js React 界面挂载。');
const $=(id:string)=>root.querySelector<HTMLElement>('#'+id)!;
let world:WorkshopState=newWorkshop();
let raw:string|null=null;
try{raw=localStorage.getItem(STORAGE);}catch{/* Private browsing may deny storage. */}
if(raw!==null){
  // Corrupt saves must never be silently replaced by a new game.
  let parsed:unknown;
  try{parsed=JSON.parse(raw);}catch{throw Error('现有工坊存档无法解析，原始内容已保留。');}
  if(!validWorkshop(parsed))throw Error('现有工坊存档结构异常，原始内容已保留。');
  world=parsed;
}else{
  // The Next shell must create or restore the first save under the shared lock.
  throw Error('工坊存档尚未完成安全初始化，请检查浏览器存储权限。');
}
let selectedPlot:number|null=null;
let chosenWorker:WorkerId|null=null;
let chosenMachine:Craft|null=null;
let movingFrom:number|null=null;
let movingTarget:PlotTarget|null=null;
let message='从温室开始：把 08 号机器移到水泵旁，再建一座熔炉。';
let effect:'good'|'bad'|'normal'='normal';
let disposed=false;
let expectedRaw:string|null=null;
// Last primary bytes observed by the scene; never an independent saved ledger.
// A valid initial save narrows raw to string, but later storage events can
// observe a missing primary. Keep that null observation distinct from data.
let observedRaw:string|null=raw;
let invalidObserved=false;

function apply(next:WorkshopState,feedback:string,tone:typeof effect='normal'):boolean{
  if(next===world){
    message='无法这样操作：请检查格子、机器或星币。';effect='bad';
    return false;
  }
  // expectedRaw is loaded after obtaining WORKSHOP_SAVE_LOCK; never write
  // blindly from a scene snapshot captured before the clock tick.
  const outcome=writeWorkshopSnapshot(localStorage,expectedRaw,next);
  if(outcome!=='applied'){
    message=outcome==='pending'?'存档结果暂未确认，请重新读取当前进度，不要重复操作。':
      outcome==='conflict'?'存档刚刚更新，请重试操作。':
      outcome==='unchanged'?'当前操作没有改变存档。':'保存失败，当前操作未写入存档。';
    effect='bad';return false;
  }
  world=next;expectedRaw=JSON.stringify(next);observedRaw=expectedRaw;invalidObserved=false;
  message=feedback;effect=tone;
  try{window.dispatchEvent(new Event(WORKSHOP_CHANGE_EVENT));}
  catch{/* The committed primary is authoritative, even if an observer fails. */}
  return true;
}
function clearChoice(){chosenWorker=null;chosenMachine=null;movingFrom=null;movingTarget=null;}
function rejectDevice(){
  clearChoice();selectedPlot=null;
  message='设备或派工状态已更新，本次操作未执行。请重新选择。';effect='normal';render();
}
type PlotIntent=Readonly<{worker:WorkerId|null;machine:Craft|null;source:PlotTarget|null;workerFrom:number}>;
const selectionOnly:PlotIntent={worker:null,machine:null,source:null,workerFrom:-1};
function plot(target:PlotTarget|null,intent:PlotIntent){
  if(!target||!matchesPlotTarget(world,target)){rejectDevice();return;}
  const index=target.index;
  if(intent.worker){
    const id=intent.worker;
    if(world.tiles.findIndex(tile=>tile?.worker===id)!==intent.workerFrom){rejectDevice();return;}
    if(!world.tiles[index]){message='先在这个格子建机器，才能派人。';effect='bad';}
    else{
      const next=assignWorker(world,id,index);
      if(apply(next,WORKERS[id].zh+'已派往 '+String(index+1).padStart(2,'0')+' 号工位。'))
        selectedPlot=index;
    }
    clearChoice();
  }else if(intent.machine){
    const kind=intent.machine;
    const next=placeMachine(world,index,kind);
    if(apply(next,'已建造 '+MACHINES[kind].zh+'。'))selectedPlot=index;
    clearChoice();
  }else if(intent.source){
    if(!matchesPlotTarget(world,intent.source)){rejectDevice();return;}
    if(intent.source.index===index){message='已取消移动。';effect='normal';}
    else{
      const next=moveMachine(world,intent.source.index,index);
      if(apply(next,'机器已搬动。连接路线与下一次产量会随之改变。','good'))
        selectedPlot=index;
    }
    clearChoice();
  }else{
    selectedPlot=index;
    const machine=world.tiles[index];
    message=machine
      ?MACHINES[machine.craft].zh+' · 可移动、升级，或拆除回收星币。'
      :'空地 '+(index+1)+' 号：选择一种设备建造。';
    effect='normal';
  }
  render();
}
function acceptPatron(target:ContractTarget|null){
  if(!matchesContractTarget(world.patron,target)){
    message='月纱委托已更新，本次操作未执行。请重新确认委托。';effect='normal';render();return;
  }
  const next=acceptPatronCommission(world);
  if(next===world){
    message='月纱的邀请目前不可接取。';effect='bad';render();return;
  }
  const outlook=forecastPatronCommission(next);
  apply(next,outlook?.deficit
    ?'月纱已确认接单。按当前产线还缺 '+outlook.deficit+' 枚晶核，务必升级或重新安排生产。'
    :'月纱已确认接单。保持当前生产节奏，有望如期交付。',
    outlook?.deficit?'bad':'good');
  render();
}
function buyPatronCore(target:ContractTarget|null){
  if(!matchesContractTarget(world.patron,target)){
    message='月纱委托已更新，本次操作未执行。请重新确认委托。';effect='normal';render();return;
  }
  const next=importPatronCore(world);
  if(next===world){
    message='采购失败：检查委托是否仍有效及星币是否充足。';
    effect='bad';render();return;
  }
  apply(next,'向月纱采购一枚晶核：支付 '+PATRON_IMPORT_PRICE+
    ' 星币，货物已入共享仓库。','good');
  render();
}
/** All Pixi taps and React commands wait for the same save lock as real-time
 * production. Reload the latest state before evaluating economic actions. */
function runSerializedAction(action:()=>void,expectedEpoch:string|undefined):void{
  if(disposed)return;
  void withWorkshopSaveLock(navigator.locks,()=>{
    if(disposed)return;
    const latestRaw=localStorage.getItem(STORAGE);
    const latest=parseWorkshopSnapshot(latestRaw);
    if(!latest){
      message='原始工坊存档缺失或无效，操作已停止以保护数据。';
      effect='bad';render();return;
    }
    const replaced=world.deviceEpoch!==latest.deviceEpoch;
    world=latest;
    observedRaw=latestRaw;invalidObserved=false;
    if(replaced){clearChoice();selectedPlot=null;}
    if(expectedEpoch!==latest.deviceEpoch){
      clearChoice();selectedPlot=null;
      message='存档世代已更新，本次操作未执行。请重新确认当前进度。';
      effect='normal';render();return;
    }
    expectedRaw=latestRaw;
    try{action();}finally{expectedRaw=null;}
  }).then(result=>{
    if(disposed||result.status==='ok')return;
    message=result.status==='unavailable'
      ?'浏览器不支持跨标签安全存档，无法执行此操作。'
      :'存档事务暂时失败，请重试。';
    effect='bad';render();
  });
}
const stage=await mountWorkshopLab(
  $('stage'),world,{
    plot:index=>{
      const target=plotTarget(world,index);
      const intent:PlotIntent={worker:chosenWorker,machine:chosenMachine,source:movingTarget,
        workerFrom:chosenWorker?world.tiles.findIndex(tile=>tile?.worker===chosenWorker):-1};
      runSerializedAction(()=>plot(target,intent),world.deviceEpoch);
    },
    patronTap:(target,expectedEpoch)=>runSerializedAction(()=>acceptPatron(target),expectedEpoch),
  },assetBase,initialPresentationMode
);
// Contextual navigation from /characters/ selects a genuine worker; the
// player still has to choose an actual compatible machine for the assignment.
const requestedWorker=new URLSearchParams(window.location.search).get('worker');
if(requestedWorker&&Object.hasOwn(WORKERS,requestedWorker)){
  chosenWorker=requestedWorker as WorkerId;
  message='已选中'+WORKERS[chosenWorker].zh+'。点击工坊设备完成派工。';
}
function render(){
  stage.sync(world,selectedPlot);
  // Render only non-React nodes and publish transient selection to the HUD.
  // Status and summary are dedicated runtime-owned elements.
  $('status').textContent=message;
  $('status').setAttribute('data-tone',effect);
  const board=world.tiles.map((machine,index)=>machine
    ?String(index+1)+':'+MACHINES[machine.craft].zh+' '+
      (machine.worker?WORKERS[machine.worker].zh:'')
    :'').filter(Boolean);
  $('summary').textContent=board.join(' · ');
  onSelectionChange?.({
    worker:chosenWorker,
    machine:chosenMachine,
    movingFrom,
    selectedPlot,
  });
}
/** Explicit command dispatcher: React owns button events; Pixi retains
 * tile pointer events. This never reads a DOM event target or CSS selector. */
function dispatch(action:WorkshopAction):void{
  if(disposed)return;
  switch(action.type){
    case 'select-plot':{
      plot(action.target,selectionOnly);
      break;
    }
    case 'salvage':{
    if(!action.target?.machine||!matchesPlotTarget(world,action.target,true)){rejectDevice();break;}
    const index=action.target.index;
    const machine=world.tiles[index]!;
    const refund=machineSalvageRefund(machine);
    const next=salvageMachine(world,index);
    if(apply(next,'已回收 '+MACHINES[machine.craft].zh+'，获得 ✦'+refund+' 星币。','good')){
      selectedPlot=null;clearChoice();
    }
    render();
      break;
    }
    case 'upgrade':{
    if(!action.target?.machine||!matchesPlotTarget(world,action.target)){rejectDevice();break;}
    {
      const index=action.target.index;
      const before=world.tiles[index];
      const next=upgradeMachine(world,index);
      apply(next,before?'已改造 '+MACHINES[before.craft].zh+'：每班产量提升，机器也会焕发新光。':
        '无法升级此位置。','good');
      render();
    }
      break;
    }
    case 'accept-patron':
      acceptPatron(action.target);break;
    case 'import-patron-core':
      buyPatronCore(action.target);break;
    case 'prepare-starter-line':{
    // Evaluated against the latest locked snapshot, not the React view.
    // Move/build/staffing are committed as ONE save (or none).
    const next=prepareStarterLine(world);
    if(next===world){
      message='快捷布置仅适用于尚未改动的第 1 天初始工坊。现有布局与存档未被修改。';
      effect='normal';render();break;
    }
    if(apply(next,'已连接水泵、温室、熔炉并派驻三位工匠。建造熔炉已扣除 ✦'+MACHINES.kiln.cost+'；请自行开启自动生产。','good')){
      clearChoice();selectedPlot=null;
    }
    render();break;
    }
    case 'auto-assign':{
    const next=autoAssignWorkers(world);
    if(next===world){
      message='已派工的岗位保持不变；没有技能匹配的空闲设备。';
      effect='normal';render();break;
    }
    const assigned=next.tiles.filter((tile,index)=>tile?.worker&&tile.worker!==world.tiles[index]?.worker);
    const names=assigned.map(tile=>WORKERS[tile!.worker!].zh).join('、');
    clearChoice();selectedPlot=null;
    apply(next,'已一键派工 '+assigned.length+' 位工匠：'+names+'。可直接开始生产轮班。','good');
    render();break;
    }
    case 'choose-worker':{
    const id=action.worker;
    const selected=chosenWorker===id;clearChoice();
    chosenWorker=selected?null:id;
    message=selected?'已取消派工。':'选择一台机器，将 '+WORKERS[id].zh+' 派去工作。';
    effect='normal';render();
      break;
    }
    case 'choose-machine':{
    const id=action.machine;
    const selected=chosenMachine===id;clearChoice();
    chosenMachine=selected?null:id;
    message=selected?'已取消建造。':'选择空地建造 '+MACHINES[id].zh+'。';
    effect='normal';render();
      break;
    }
    case 'toggle-move':{
    if(action.cancel){
      clearChoice();
      message='已取消设备搬动。';effect='normal';render();
    }else if(action.target?.machine&&matchesPlotTarget(world,action.target)){
      selectedPlot=action.target.index;
      movingFrom=action.target.index;movingTarget=action.target;chosenMachine=null;chosenWorker=null;
      message='现在点击一个空格，搬动这台机器（不收费）。';effect='normal';
      render();
    }else rejectDevice();
      break;
    }
    case 'shift':{
    // A click on an old calendar day must not advance a second day.
    if(world.day!==action.expectedDay){
      message='轮班日期已更新，本次操作未执行。请确认当前日期后再轮班。';
      effect='normal';render();break;
    }
    if(world.auto?.enabled){
      message='自动产线运行中。先暂停自动生产，再手动推进委托日。';
      effect='normal';render();break;
    }
    clearChoice();
    const next=runShift(world);
    const report=next.last!;
    const changed=world.patron?.status!==next.patron?.status;
    const patronEvent=changed&&next.patron
      ?next.patron.status==='offered'?'月纱来访了：一份限时高价委托正在等你。'
      :next.patron.status==='completed'?'月纱的特别订单交付成功！获得 ✦'+next.patron.reward+'。'
      :next.patron.status==='missed'?'月纱的订单逾期，损失修约费。':''
      :'';
    apply(next,patronEvent||(report.fulfilled?'订单交付成功！':
      report.lost?'订单过期，扣除了 '+
        (report.premium?PREMIUM_ORDER_PENALTY:STANDARD_ORDER_PENALTY)+' 星币。':
      '本日生产：'+report.water+' 水、'+report.fiber+' 孢子、'+report.cores+' 晶核。'),
    next.patron?.status==='completed'&&changed||report.fulfilled?'good':
      next.patron?.status==='missed'&&changed||report.lost?'bad':'normal');
    selectedPlot=null;render();
      break;
    }
    case 'reset':{
    // The confirmation applies only to the exact save displayed before it.
    if(expectedRaw!==action.expectedRaw){
      message='存档已更新，重新开始未执行。请确认最新进度后重新确认。';
      effect='bad';render();break;
    }
    const reset=resetWorkshop(world);
    if(apply(reset===world?world:beginWorkshopDeviceEpoch(reset),'新工坊已开始。先连接温室和水泵。')){
      clearChoice();selectedPlot=null;
    }
    render();
      break;
    }
    default:{
      // The union makes all known controls exhaustive at compile time.
      const unreachable:never=action;
      return unreachable;
    }
  }
}
/** Notifications are only wake-up signals. A delayed StorageEvent may carry
 * an obsolete newValue; only current primary bytes are authoritative.
 * Own writes have already updated observedRaw before notifying subscribers. */
const syncPrimary=(source:'storage'|'local'|'resume')=>{
  if(disposed)return;
  let latestRaw:string|null;
  try{latestRaw=localStorage.getItem(STORAGE);}
  catch{
    if(!invalidObserved){invalidObserved=true;message='工坊存档暂时无法读取，请勿覆盖原存档。';effect='bad';render();}
    return;
  }
  if(latestRaw===observedRaw&&!invalidObserved)return;
  const next=parseWorkshopSnapshot(latestRaw);
  observedRaw=latestRaw;
  if(!next){
    if(!invalidObserved){invalidObserved=true;message='工坊存档已被清除或损坏，请勿覆盖原存档。';effect='bad';render();}
    return;
  }
  invalidObserved=false;
  const replaced=world.deviceEpoch!==next.deviceEpoch;
  world=next;
  // A replacement always invalidates transient choices, even on local recovery.
  // Preserve selection on duplicate notifications and ordinary local production.
  if(replaced||source!=='local'){clearChoice();selectedPlot=null;}
  message=source==='local'
    ?(world.auto?.enabled?'自动产线按真实设备节拍生产中。':'工坊产线和库存已同步。')
    :'已同步另一窗口的工坊进度。';
  effect='normal';render();
};
const unsubscribe=subscribeSaveNotifications([STORAGE],[WORKSHOP_CHANGE_EVENT],syncPrimary);
// The asynchronous artwork mount could have missed a write.
syncPrimary('resume');
render();
return {
  dispatch:(action,expectedEpoch)=>runSerializedAction(()=>dispatch(action),expectedEpoch),
  setPresentationMode:stage.setPresentationMode,
  destroy:()=>{
    if(disposed)return;
    disposed=true;
    unsubscribe();
    stage.destroy();
  },
};
}
