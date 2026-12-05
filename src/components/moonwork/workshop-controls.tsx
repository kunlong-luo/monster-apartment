'use client';

import {useState,useSyncExternalStore} from 'react';
import Image from 'next/image';
import type {ReactNode} from 'react';
import {Waves,Sprout,Gem,Settings2,ClipboardList,ChevronRight,Play,Pause,MoveHorizontal,TriangleAlert} from 'lucide-react';
import type {LucideIcon} from 'lucide-react';
import {HEROINE_FACE_ART} from '../summon/heroine-portrait-assets';
import {WORKERS, MACHINES, autoAssignWorkers, machineLevel} from '../../../engine/src/workshop-engine';
import {workshopAssetRoot} from '@/lib/moonwork/asset-root';
import {
  workshopProductionLog,type WorkshopLogKind
} from '@/lib/moonwork/workshop-production-log';
import type {WorkshopState, Machine, Craft, WorkerId} from '../../../engine/src/workshop-engine';
import {plotTarget,type WorkshopAction} from '../../../engine/src/workshop-runtime-contract';
import wellArt from '../../../engine/art/well-art-review.avif';
import gardenArt from '../../../engine/art/garden-art-review.avif';
import kilnArt from '../../../engine/art/kiln-art-review.avif';

const workers = ['brook', 'fern', 'cinder'] as const;
const machines = ['well', 'garden', 'kiln'] as const;
const MACHINE_ICONS:Record<Craft,LucideIcon>={well:Waves,garden:Sprout,kiln:Gem};
const WORKER_PORTRAITS={brook:HEROINE_FACE_ART.brook,fern:HEROINE_FACE_ART.fern,cinder:HEROINE_FACE_ART.cinder} as const;

const MACHINE_IMAGES = {
  well: wellArt,
  garden: gardenArt,
  kiln: kilnArt,
};

function subscribeArtReview(callback:()=>void){
  window.addEventListener('popstate',callback);
  return ()=>window.removeEventListener('popstate',callback);
}
function reviewRequested(){
  return typeof window!=='undefined'&&
    new URLSearchParams(window.location.search).get('machine-art')==='review';
}

const LOG_ICONS:Record<WorkshopLogKind,ReactNode>={
  water:<Waves size={13} strokeWidth={1.7}/>,
  fiber:<Sprout size={13} strokeWidth={1.7}/>,
  core:<Gem size={13} strokeWidth={1.7}/>,
  warning:<TriangleAlert size={13} strokeWidth={1.7}/>,
  contract:<ClipboardList size={13} strokeWidth={1.7}/>,
  note:<ClipboardList size={13} strokeWidth={1.7}/>
};

const MACHINE_OUTPUTS: Record<Craft, {name: string; icon: ReactNode; count: number}> = {
  well: {name: '清水', icon: <Waves size={13} strokeWidth={1.7}/>, count: 2},
  garden: {name: '孢子纤维', icon: <Sprout size={13} strokeWidth={1.7}/>, count: 2},
  kiln: {name: '精制晶核', icon: <Gem size={13} strokeWidth={1.7}/>, count: 1},
};

export function WorkshopControls({
  world,
  chosenWorker,
  chosenMachine,
  selectedTile,
  selectedPlot,
  isMoving,
  onAction,
  onAutoSet,
  onAutoContractSet,
  autoError,
  autoContractError,
}: {
  world: WorkshopState;
  onAction: (action: WorkshopAction) => void;
  onAutoSet: (enabled:boolean) => void;
  onAutoContractSet: (enabled:boolean) => void;
  autoError: string;
  autoContractError: string;
  chosenWorker: WorkerId | null;
  chosenMachine: Craft | null;
  selectedTile: Machine | null;
  selectedPlot: number | null;
  isMoving: boolean;
}) {
  const [activeTab, setActiveTab] = useState<'devices' | 'materials' | 'products'>('devices');
  const [logFilter, setLogFilter] = useState<'all' | 'output' | 'alert'>('all');
  const [activeConsole,setActiveConsole]=useState<'equipment'|'roster'|'logs'>('roster');
  const [badMachineThumbnails,setBadMachineThumbnails]=useState<Partial<Record<Craft,boolean>>>({});
  const reviewArt=useSyncExternalStore(subscribeArtReview,reviewRequested,()=>false);
  const reviewBase=reviewArt?workshopAssetRoot(window.location.href):null;

  // This is a real production-state action, not an imitation of assignment.
  const suggested=autoAssignWorkers(world);
  const assignableCount=suggested.tiles.filter((tile,index)=>
    tile?.worker!==null && tile?.worker!==world.tiles[index]?.worker).length;

  // The ledger is derived only from the last saved shift. A newly created
  // world must never show imagined gains or a misleading healthy status.
  const waterStock=world.tiles.reduce((total,tile)=>total+(tile?.craft==='well'?(tile.stored??0):0),0);
  const fiberStock=world.tiles.reduce((total,tile)=>total+(tile?.craft==='garden'?(tile.stored??0):0),0);
  const logs=workshopProductionLog(world);
  const filteredLogs=logs.filter(
    item=>logFilter==='all'||item.type===logFilter
  );

  return (
    <section className="console gothic-console-3col" aria-label="工坊底部综合调度控制台"
      data-testid="workshop-console" data-mobile-panel={activeConsole}>
      <nav className="workshop-console-tabs" aria-label="工坊调度栏目">
        {([{id:'equipment',label:'设备'},{id:'roster',label:'派工'},{id:'logs',label:'生产'}] as const)
          .map(tab=><button type="button" key={tab.id}
            data-testid={'console-tab-'+tab.id} aria-pressed={activeConsole===tab.id}
            onClick={()=>setActiveConsole(tab.id)}
            className={activeConsole===tab.id?'is-active':''}>{tab.label}</button>)}
      </nav>
      {/* 栏目 1：设备库与建设卡片 */}
      <div className="console-panel gothic-panel-col gothic-panel-equipment" data-testid="console-equipment">
        <div className="panel-head flex items-center justify-between border-b border-gothic-brass/35 pb-2">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setActiveTab('devices')}
              className={`rounded-md px-2 py-0.5 text-xs font-bold transition-colors ${
                activeTab === 'devices'
                  ? 'bg-gothic-wine text-gothic-glow shadow-sm'
                  : 'text-gothic-muted hover:text-gothic-ivory'
              }`}
            >
              设备 ({machines.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('materials')}
              className={`rounded-md px-2 py-0.5 text-xs font-bold transition-colors ${
                activeTab === 'materials'
                  ? 'bg-gothic-wine text-gothic-glow shadow-sm'
                  : 'text-gothic-muted hover:text-gothic-ivory'
              }`}
            >
              材料 (2)
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('products')}
              className={`rounded-md px-2 py-0.5 text-xs font-bold transition-colors ${
                activeTab === 'products'
                  ? 'bg-gothic-wine text-gothic-glow shadow-sm'
                  : 'text-gothic-muted hover:text-gothic-ivory'
              }`}
            >
              成品 (1)
            </button>
          </div>
          <span className="text-[10px] text-gothic-muted">工坊设备</span>
        </div>

        {activeTab === 'devices' && (
          <div id="catalog" className="options workshop-machine-grid mt-2 grid grid-cols-3 gap-2">
            {machines.map((id) => {
              const info = MACHINES[id];
              const isSelected = chosenMachine === id;
              const output = MACHINE_OUTPUTS[id];
              const MachineIcon=MACHINE_ICONS[id];
              const owned=world.tiles.filter((t) => t?.craft === id);
              const countOnField=owned.length;
              // A built upgraded machine must never be pictured as Lv.1.
              const displayLevel=owned.reduce((level,tile)=>
                Math.max(level,machineLevel(tile!)),1);
              const paintedUrl=reviewBase?
                new URL('assets/review/machines/'+id+'/lv'+displayLevel+'.webp',reviewBase).href:null;
              const showPainted=Boolean(paintedUrl)&&!badMachineThumbnails[id];

              return (
                <button
                  key={id}
                  type="button"
                  data-build={id}
                  data-testid={'v2-build-' + id}
                  onClick={() => onAction({type:'choose-machine',machine:id})}
                  aria-pressed={isSelected}
                  aria-label={'建设 ' + info.zh}
                  disabled={world.coins < info.cost && !isSelected}
                  className={`machine-card group relative flex flex-col justify-between overflow-hidden rounded-xl border bg-gothic-panel/90 p-1.5 text-left transition-all hover:border-gothic-glow focus-visible:outline-2 focus-visible:outline-gothic-glow disabled:cursor-not-allowed disabled:opacity-40 motion-reduce:transition-none ${
                    isSelected
                      ? 'active border-gothic-glow bg-gothic-wine/90 shadow-[0_0_16px_rgba(240,197,136,0.35)]'
                      : 'border-gothic-brass/65 hover:bg-gothic-wine/40'
                  }`}
                >
                  {/* Review sprites match the Pixi machine exactly. Ordinary
                      players retain the existing approved catalog fallback. */}
                  <div
                    data-art-tier={showPainted?'cg-review':'legacy'}
                    data-testid={'workshop-machine-thumbnail-frame-'+id}
                    className={`relative w-full overflow-hidden rounded-lg border ${
                      showPainted
                        ?'h-16 border-[#c7a06f]/55 bg-[radial-gradient(ellipse_at_50%_60%,#493149,#140f20_74%)]'
                        :'h-14 border-gothic-brass/30 bg-[#140c16]'
                    }`}
                  >
                    <Image
                      key={showPainted?paintedUrl:'legacy-'+id}
                      data-testid={'workshop-machine-thumbnail-'+id}
                      src={showPainted?paintedUrl!:MACHINE_IMAGES[id]}
                      alt={info.zh+' Lv.'+displayLevel}
                      fill
                      unoptimized={showPainted}
                      onError={()=>{
                        if(showPainted)setBadMachineThumbnails(old=>({...old,[id]:true}));
                      }}
                      className={showPainted
                        ?'object-contain object-center drop-shadow-[0_4px_7px_rgba(0,0,0,.8)]'
                        :'object-cover object-center transition-transform group-hover:scale-105'}
                      sizes="(max-width:640px) 110px, 150px"
                    />
                    <span className="absolute left-1 top-1 rounded bg-black/75 px-1 py-0.5 text-[8px] font-bold text-gothic-gold">
                      已建 {countOnField}
                    </span>
                    {showPainted&&<span className="absolute bottom-0.5 right-1 rounded bg-[#1b1523]/90 px-1 text-[8px] text-[#f4d8a1]">
                      Lv.{displayLevel} · 审核
                    </span>}
                  </div>

                  {/* Info Header */}
                  <div className="mt-1 flex items-center justify-between">
                    <strong className="truncate text-xs font-bold text-gothic-ivory">
                      {info.zh}
                    </strong>
                    <span className="text-[11px] text-gothic-gold" aria-hidden="true">
                      <MachineIcon aria-hidden="true" size={15} strokeWidth={1.7}/>
                    </span>
                  </div>

                  {/* Production Output & Cost Tag */}
                  <div className="mt-0.5 flex items-center justify-between text-[10px] text-gothic-muted">
                    <span className="truncate">
                      产出: <span className="inline-flex align-middle text-gothic-gold">{output.icon}</span> {output.name}
                    </span>
                  </div>

                  {/* Cost / Action Button */}
                  <div className="mt-1 flex items-center justify-between rounded-md bg-black/40 px-1.5 py-0.5 text-[10px]">
                    <span className="tabular-nums text-gothic-gold">✦ {info.cost}</span>
                    <span className="text-[9px] font-bold text-gothic-ivory group-hover:text-gothic-glow">
                      {isSelected ? '取消选定' : countOnField > 0 ? '添置设备' : '建设'}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {activeTab === 'materials' && (
          <div className="mt-2 space-y-1.5 text-xs text-gothic-muted">
            <div className="flex items-center justify-between rounded-lg border border-gothic-brass/40 bg-black/30 p-2">
              <div className="flex items-center gap-2">
                <Waves aria-hidden="true" size={17} strokeWidth={1.7} className="shrink-0 text-gothic-gold"/>
                <div>
                  <strong className="text-gothic-ivory">地下泉水</strong>
                  <p className="text-[10px] text-gothic-muted">由水汽泵持续凝结，用于温室灌溉</p>
                </div>
              </div>
              <span className="shrink-0 font-bold tabular-nums text-gothic-gold">储量 {waterStock}</span>
            </div>
            <div className="flex items-center justify-between rounded-lg border border-gothic-brass/40 bg-black/30 p-2">
              <div className="flex items-center gap-2">
                <Sprout aria-hidden="true" size={17} strokeWidth={1.7} className="shrink-0 text-gothic-gold"/>
                <div>
                  <strong className="text-gothic-ivory">银叶孢子纤维</strong>
                  <p className="text-[10px] text-gothic-muted">由银叶苗床培育，熔炉炼核必需原料</p>
                </div>
              </div>
              <span className="shrink-0 font-bold tabular-nums text-gothic-gold">储量 {fiberStock}</span>
            </div>
          </div>
        )}

        {activeTab === 'products' && (
          <div className="mt-2 space-y-1.5 text-xs text-gothic-muted">
            <div className="flex items-center justify-between rounded-lg border border-gothic-brass/40 bg-black/30 p-2">
              <div className="flex items-center gap-2">
                <Gem aria-hidden="true" size={17} strokeWidth={1.7} className="shrink-0 text-gothic-gold"/>
                <div>
                  <strong className="text-gothic-ivory">精制夜光晶核</strong>
                  <p className="text-[10px] text-gothic-muted">用于交付每日委托与月纱魔女特殊契约</p>
                </div>
              </div>
              <span className="font-bold text-gothic-gold">存量: {world.warehouse.core} 枚</span>
            </div>
          </div>
        )}
      </div>

      {/* 栏目 2：工匠派工管理 */}
      <div className="console-panel gothic-panel-col gothic-panel-roster" data-testid="console-roster">
        <div className="panel-head flex items-center justify-between border-b border-gothic-brass/35 pb-2">
          <div className="flex items-center gap-1.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-gothic-ivory"><Settings2 aria-hidden="true" size={15} strokeWidth={1.7}/> 工匠派工</span>
          </div>
          <button type="button" onClick={()=>onAction({type:'auto-assign'})}
            disabled={assignableCount===0}
            data-testid="workshop-auto-assign"
            className="min-h-9 shrink-0 rounded-full border border-gothic-brass/60 bg-gothic-panel/80 px-3 text-xs font-semibold text-gothic-ivory hover:border-gothic-glow disabled:opacity-45">
            一键派工{assignableCount>0?' · '+assignableCount+' 人':''}
          </button>
        </div>

        <p className="workshop-roster-hint">自动补齐技能匹配的空岗位；点击工匠可手动换岗。</p>
        <div id="actions" className="options workshop-worker-list mt-2" role="group" aria-label="三名工匠的当前岗位">
          {workers.map((id) => {
            const profile = WORKERS[id];
            const occupied = world.tiles.findIndex((tile) => tile?.worker === id);
            const isSelected = chosenWorker === id;
            const assignedMachine = occupied >= 0 ? world.tiles[occupied] : null;

            return (
              <button
                key={id}
                type="button"
                data-worker={id}
                data-testid={'v2-worker-' + id}
                onClick={() => onAction({type:'choose-worker',worker:id})}
                aria-pressed={isSelected}
                aria-label={'选择工匠 ' + profile.zh + (assignedMachine ? '，已派至'+MACHINES[assignedMachine.craft].zh : '，当前空闲')}
                className={`worker group flex items-center justify-between rounded-xl border p-2.5 text-gothic-ivory transition-all hover:border-gothic-glow focus-visible:outline-2 focus-visible:outline-gothic-glow motion-reduce:transition-none ${
                  isSelected
                    ? 'active border-gothic-glow bg-gothic-wine/90 shadow-[0_0_14px_rgba(240,197,136,0.3)]'
                    : 'border-gothic-brass/55 bg-gothic-panel/80 hover:bg-gothic-wine/40'
                }`}
              >
                {/* Avatar & Role Info */}
                <div className="worker-identity flex min-w-0 items-center gap-3">
                  <span className="worker-miniature relative block size-9 shrink-0 overflow-hidden rounded-full border border-gothic-brass/70 bg-[#22374a] shadow-inner">
                    <Image src={WORKER_PORTRAITS[id]} alt="" fill sizes="44px"
                      className="object-cover object-top" draggable={false}/>
                  </span>
                  <div className="min-w-0 text-left">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <strong className="text-xs font-bold text-gothic-ivory">{profile.zh}</strong>
                      <span className="rounded bg-black/50 px-1 py-0.5 text-[9px] text-gothic-muted">
                        {({water:'水汽',plant:'植培',fire:'炼核'} as const)[profile.skill]}
                      </span>
                    </div>
                    <small className="block text-[10px] text-gothic-gold">
                      {assignedMachine ? MACHINES[assignedMachine.craft].zh : '待分配'}
                    </small>
                  </div>
                </div>

                {/* Status Tag & Operation Button */}
                <div className="worker-status flex shrink-0 items-center gap-2">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[9px] font-bold ${
                      occupied >= 0
                        ? 'border border-emerald-500/50 bg-emerald-950/80 text-emerald-300'
                        : 'border border-amber-500/50 bg-amber-950/80 text-amber-300'
                    }`}
                  >
                    {occupied >= 0 ? '已派工' : '空闲'}
                  </span>
                  <ChevronRight aria-hidden="true" size={16} strokeWidth={1.7} className="worker-next shrink-0 text-gothic-gold"/>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 栏目 3：实时生产日志与快捷行动 */}
      <div className="console-panel gothic-panel-col gothic-panel-logs" data-testid="console-logs">
        <div className="panel-head flex items-center justify-between border-b border-gothic-brass/35 pb-2">
          <div className="flex items-center gap-1.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-gothic-ivory"><ClipboardList aria-hidden="true" size={15} strokeWidth={1.7}/> 生产日志</span>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setLogFilter('all')}
              className={`rounded px-1.5 py-0.5 text-[9px] font-bold transition-colors ${
                logFilter === 'all' ? 'bg-gothic-wine text-gothic-glow' : 'text-gothic-muted hover:text-gothic-ivory'
              }`}
            >
              全部
            </button>
            <button
              type="button"
              onClick={() => setLogFilter('output')}
              className={`rounded px-1.5 py-0.5 text-[9px] font-bold transition-colors ${
                logFilter === 'output' ? 'bg-gothic-wine text-gothic-glow' : 'text-gothic-muted hover:text-gothic-ivory'
              }`}
            >
              产出
            </button>
            <button
              type="button"
              onClick={() => setLogFilter('alert')}
              className={`rounded px-1.5 py-0.5 text-[9px] font-bold transition-colors ${
                logFilter === 'alert' ? 'bg-gothic-wine text-gothic-glow' : 'text-gothic-muted hover:text-gothic-ivory'
              }`}
            >
              告警
            </button>
          </div>
        </div>

        {/* Live Timeline List */}
        <div className="options workshop-log-list mt-2 flex min-h-0 flex-col gap-1 overflow-y-auto pr-0.5 scrollbar-thin"
          data-testid="workshop-production-log-list">
          {filteredLogs.length===0&&
            <p className="rounded-md border border-gothic-brass/25 bg-black/30 p-2 text-[10.5px] text-gothic-muted"
              data-testid="workshop-production-log-empty">
              {logFilter==='output'?'上一班没有实际产出记录': '上一班没有缺料或交付告警'}
            </p>}
          {filteredLogs.map(item => (
            <div
              key={item.id}
              data-testid={'workshop-production-log-'+item.id}
              className="flex items-center justify-between rounded-lg border border-gothic-brass/25 bg-black/35 px-2 py-1 text-[10.5px]"
            >
              <div className="flex items-center gap-1.5 truncate">
                <span className="text-[9px] text-gothic-muted">{item.time}</span>
                <span className="text-gothic-gold">{LOG_ICONS[item.kind]}</span>
                <span
                  className={`truncate ${
                    item.tone === 'good'
                      ? 'text-emerald-200'
                      : item.tone === 'bad'
                      ? 'text-rose-200 font-semibold'
                      : 'text-gothic-ivory'
                  }`}
                >
                  {item.text}
                </span>
              </div>
            </div>
          ))}
        </div>

      </div>
      {/* One persistent action row: starting a shift never requires switching
          to the production-log tab. Moving equipment appears only if selected. */}
      <div className="workshop-console-actions" data-testid="workshop-quick-actions">
        {(selectedTile||isMoving)&&<button type="button" id="move" data-testid="v2-move"
          onClick={()=>onAction({type:'toggle-move',target:plotTarget(world,selectedPlot),cancel:isMoving})} aria-pressed={isMoving}
          aria-label="移动机器设备"
          className="min-h-11 shrink-0 rounded-lg border border-gothic-brass/70 bg-gothic-panel/90 px-3 text-xs font-bold text-gothic-ivory hover:border-gothic-glow">
          <span className="inline-flex items-center gap-1.5"><MoveHorizontal aria-hidden="true" size={15} strokeWidth={1.7}/>{isMoving?'取消移动':'移动设备'}</span>
        </button>}
        <button type="button" data-testid="workshop-auto-toggle"
          aria-pressed={Boolean(world.auto?.enabled)}
          onClick={()=>onAutoSet(!world.auto?.enabled)}
          title="自动产线按 30/45/60 秒设备节拍生产。委托履约需单独主动开启；暂停自动生产时履约也暂停。"
          className="min-h-11 flex-1 rounded-md border border-gothic-gold/70 bg-gothic-wine px-2 text-xs font-medium text-gothic-ivory hover:border-gothic-glow focus-visible:outline-2">
          <span className="inline-flex items-center gap-1.5">
            {world.auto?.enabled?<Pause aria-hidden="true" size={15}/>:<Play aria-hidden="true" size={15}/>}
            {world.auto?.enabled
              ?<>暂停<span className="max-[440px]:hidden">自动</span>生产</>
              :<><span className="max-[440px]:hidden">开启</span>自动生产</>}
          </span>
        </button>
        {world.auto?.enabled&&<button type="button"
          data-testid="workshop-auto-contract-toggle"
          onClick={()=>onAutoContractSet(world.auto?.autoDeliver!==true)}
          aria-pressed={Boolean(world.auto.autoDeliver)}
          aria-label={world.auto.autoDeliver?'暂停自动履约':'开启自动履约'}
          title="每 4 分钟推进 1 个委托日；缺货不扣罚；离线最多补进 4 天。仍使用真实晶核库存结算。"
          className="workshop-auto-contract-action min-h-11 min-w-0 flex-1 rounded-md border border-gothic-brass/70 bg-gothic-panel/90 px-2 text-xs font-medium text-gothic-glow hover:border-gothic-glow focus-visible:outline-2">
          <span className="inline-flex items-center justify-center gap-1.5">
            <ClipboardList aria-hidden="true" size={15} strokeWidth={1.7}/>
            {world.auto.autoDeliver?'暂停履约':'自动履约'}
          </span>
        </button>}
        <button type="button" id="shift" data-testid="v2-shift"
          disabled={Boolean(world.auto?.enabled)}
          onClick={()=>onAction({type:'shift',expectedDay:world.day})} aria-label="开始一天生产轮班"
          className="gothic-action-button shift-btn min-h-11 flex-1 rounded-lg border px-2 text-xs font-semibold transition-colors focus-visible:outline-2 motion-reduce:transition-none disabled:cursor-not-allowed disabled:opacity-45">
          <span className="inline-flex items-center gap-1.5"><Play aria-hidden="true" size={15} fill="currentColor" strokeWidth={1.5}/>手动轮班</span>
        </button>
        {world.auto?.enabled&&<span data-testid="workshop-auto-status"
          className="sr-only" role="status">
          自动产线：水汽 30 秒 / 温室 45 秒 / 熔炉 60 秒。
          {world.auto?.autoDeliver
            ?'自动履约已启用，每 4 分钟推进 1 天，缺货不扣罚。'
            :'委托天数不会自动推进，可单独开启自动履约。'}
        </span>}
        {(autoError||autoContractError)&&<span role="alert"
          className="text-[10px] text-rose-200">
          {autoError||autoContractError}
        </span>}
      </div>
    </section>
  );
}
