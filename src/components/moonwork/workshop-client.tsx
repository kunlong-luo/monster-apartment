'use client';

import {useCallback,useEffect, useRef, useState} from 'react';
import {useMoonworkState,ensureWorkshopWorld,EMPTY_SELECTION} from '@/lib/moonwork/world-state';
import Link from 'next/link';
import '@/components/game/gothic-workshop.css';
import {workshopAssetRoot} from '@/lib/moonwork/asset-root';
import {GothicResourcePill} from '@/components/game/gothic-hud';
import {useWorkshopWorld} from './world-save-react';
import {SAVE_KEY, CHANGE_EVENT, parseSavedWorld} from '@/lib/moonwork/world-store';
import {readWorkshopBackup,type WorkshopBackupRead} from '@/lib/moonwork/world-database';
import {withWorkshopSaveLock,beginWorkshopDeviceEpoch,writeDomainSaveLocked} from '../../../engine/src/workshop-save-transaction';
import {setWorkshopAutoEnabled,setWorkshopAutoContractEnabled} from '@/lib/moonwork/workshop-auto-runtime';
import {WorkshopContractPanel} from './workshop-contract-panel';
import {WorkshopShiftPanel} from './workshop-shift-panel';
import {WorkshopStageContainer} from './workshop-stage-container';
import {WorkshopMachineArtReview} from './workshop-machine-art-review';
import {WorkshopControls} from './workshop-controls';
import {workshopDialogue} from '@/lib/moonwork/workshop-dialogue';
import {newWorkshop,workshopRank,validWorkshop} from '../../../engine/src/workshop-engine';
import workshopHall from '../../../public/art/world-scenes/workshop-gothic-hall.webp';
import moonveilPortrait from '../../../public/art/characters/yuesha/yuesha-portrait-v3.webp';
import yueshaBust from '../../../public/art/characters/yuesha/yuesha-bust-v3.webp';
import yueshaAvatar from '../../../public/art/characters/yuesha/yuesha-avatar-v3.webp';
import Image from 'next/image';
import {RotateCcw} from 'lucide-react';
import type {
  WorkshopAction,WorkshopRuntimeController,WorkshopSelectionListener,WorkshopPresentationMode
} from '../../../engine/src/workshop-runtime-contract';

declare global {
  interface Window {
    MoonworkRuntime?: {
      mountWorkshopGame: (
        root: HTMLElement,
        assetBase?: string,
        onSelectionChange?: WorkshopSelectionListener,
        initialPresentationMode?: WorkshopPresentationMode,
      ) => Promise<WorkshopRuntimeController>;
    };
    __moonworkRuntimeLoading?: Promise<void>;
  }
}

function assetRoot() {
  return workshopAssetRoot(window.location.href);
}

function loadRuntime(base: string, retry=0) {
  if (window.MoonworkRuntime) return Promise.resolve();
  if (window.__moonworkRuntimeLoading) return window.__moonworkRuntimeLoading;

  const script = document.createElement('script');
  const url = new URL('assets/workshop-runtime.js', base);
  if(retry)url.searchParams.set('retry',String(retry));
  script.src = url.href;
  script.async = true;

  const loaded = new Promise<void>((resolve, reject) => {
    script.onload = () =>
      window.MoonworkRuntime
        ? resolve()
        : reject(Error('The PixiJS runtime did not expose a mount function.'));
    script.onerror = () =>
      reject(Error('The workshop script could not be loaded.'));
  });

  window.__moonworkRuntimeLoading = loaded.catch((error) => {
    window.__moonworkRuntimeLoading = undefined;
    script.remove();
    throw error;
  });

  document.head.appendChild(script);
  return window.__moonworkRuntimeLoading;
}

/** Retry a cold Pages script failure without requiring a full-page refresh.
 * A successful runtime is always reused, and errors still surface after the
 * second attempt. Never retries or changes any user save operation. */
async function loadRuntimeResilient(base:string):Promise<void>{
  try{await loadRuntime(base);}
  catch{
    await new Promise<void>(resolve=>window.setTimeout(resolve,200));
    await loadRuntime(base,1);
  }
}

export function WorkshopClient() {
  const host = useRef<HTMLDivElement>(null);
  const gameController = useRef<WorkshopRuntimeController|null>(null);
  const presentationModeRef=useRef<WorkshopPresentationMode>('grid');
  const onPresentationModeChange=useCallback((mode:WorkshopPresentationMode)=>{
    presentationModeRef.current=mode;
    gameController.current?.setPresentationMode(mode);
  },[]);
  const onAction = (action:WorkshopAction) => gameController.current?.dispatch(action,world.deviceEpoch);
  const [autoError,setAutoError]=useState('');
  const [autoContractError,setAutoContractError]=useState('');
  const onAutoContractSet=(enabled:boolean)=>{
    void setWorkshopAutoContractEnabled(enabled,world.deviceEpoch).then(result=>{
      setAutoContractError(result==='unavailable'?'自动履约要求先开启自动生产和安全多标签协调。':
        result==='stale'?'存档世代已更新，请重新确认自动履约。':
        result==='missing'?'工坊存档尚未就绪。':
        result==='corrupt'||result==='unsupported-version'?'工坊存档异常，原始内容已保留。':
        result==='pending'?'自动委托结果暂未确认，请核对当前状态，不要重复操作。':
        result==='error'?'自动委托操作未能写入存档，请重试。':'');
    });
  };
  const onAutoSet=(enabled:boolean)=>{
    void setWorkshopAutoEnabled(enabled,world.deviceEpoch).then(outcome=>{
      setAutoError(outcome==='unavailable'?'请先派工，或使用支持安全多标签协调的浏览器。':
        outcome==='stale'?'存档世代已更新，请重新确认自动生产。':
        outcome==='missing'?'工坊尚未初始化，或旧存档不可用。':
        outcome==='corrupt'||outcome==='unsupported-version'?'工坊存档异常，原始内容已保留。':
        outcome==='pending'?'自动生产结果暂未确认，请核对当前状态，不要重复操作。':
        outcome==='error'?'存档写入失败，自动生产状态未改变。':'');
    });
  };
  const [error, setError] = useState('');
  // Pixi canvas may be visible before mountWorkshopGame has returned its controller.
  // Keep React and Pixi actions inert until dispatch can actually apply them.
  const [runtimeReady,setRuntimeReady] = useState(false);
  const [blockedSave, setBlockedSave] = useState(false);
  const invalidSaveRawRef=useRef<string|null>(null);
  const [backupRead,setBackupRead]=useState<WorkshopBackupRead|null>(null);
  const recoveryBackup=backupRead?.status==='valid'?backupRead.world:null;
  const [recoveryVersion, setRecoveryVersion] = useState(0);
  const [speechIndex, setSpeechIndex] = useState(0);
  // Presentation-only: switching scene/console priority never writes a save.
  const [expandedConsole,setExpandedConsole]=useState(false);
  // PC composition only: keep the playable 15-plot board mounted beneath it.
  // No localStorage or save schema changes for visual mode switching.
  const [sceneMode,setSceneMode]=useState<'cinematic'|'grid'>('cinematic');
  const savedWorld = useWorkshopWorld();
  const displayedRaw=useMoonworkState(state=>state.raw);
  const world = savedWorld ?? newWorkshop();
  // Each line reacts to the actual saved machines, shift projection and
  // deadlines. No fabricated production claims or new story save field.
  const dialogue=workshopDialogue(world);
  const rank=workshopRank(world.completed);

  const selection=useMoonworkState(state=>state.selection);
  const setSelection=useMoonworkState(state=>state.setSelection);

  // Use the same production art as the other React scenes. The low-res
  // Pixi sidecar portrait remains only for its separate internal textures.
  const portraitUrl=moonveilPortrait.src;

  // Recover only on explicit player action. An invalid primary save always
  // wins over automatic backup restoration; never erase evidence silently.
  const restoreVerifiedBackup=()=>{
    if(!recoveryBackup)return;
    const backup=recoveryBackup;
    const expectedRaw=invalidSaveRawRef.current;
    if(expectedRaw===null)return;
    setError('');
    void withWorkshopSaveLock(navigator.locks,()=>{
      const latest=window.localStorage.getItem(SAVE_KEY);
      // Another tab may already have recovered or replaced this save.
      if(latest!==expectedRaw||parseSavedWorld(latest))return 'stale' as const;
      return writeDomainSaveLocked(window.localStorage,SAVE_KEY,expectedRaw,beginWorkshopDeviceEpoch(backup),validWorkshop);
    }).then(result=>{
      if(result.status!=='ok'){
        setError(result.status==='unavailable'
          ?'存档恢复未完成：浏览器不支持安全存档锁，请检查浏览器支持。'
          :'存档恢复未完成：安全存档事务失败，请检查本地存储权限或可用空间。');
        return;
      }
      if(result.value!=='applied'){
        setError(result.value==='pending'?'存档恢复结果暂未确认，请刷新并核对当前进度，不要重复恢复。':
          result.value==='stale'?'存档恢复未完成：存档已在其它标签页更新，请刷新后检查。':
          result.value==='failed'?'存档恢复未完成：安全存档事务失败，请检查本地存储权限或可用空间。':
          '存档恢复未完成，请检查原档及存储权限。');
        return;
      }
      invalidSaveRawRef.current=null;
      try{window.dispatchEvent(new Event(CHANGE_EVENT));}
      catch{/* A committed recovery is not reversed by an observer. */}
      setBlockedSave(false);
      setRuntimeReady(false);
      setRecoveryVersion(version=>version+1);
    }).catch(()=>setError('无法读取或写入本地备份，原存档仍被保留。'));
  };
  const resetCorruptWorkshopSave=()=>{
    const expectedRaw=invalidSaveRawRef.current;
    if(expectedRaw===null)return;
    setError('');
    // Even a deliberate reset must not destroy progress another tab has
    // recovered since this modal first detected the broken save.
    void withWorkshopSaveLock(navigator.locks,()=>{
      if(window.localStorage.getItem(SAVE_KEY)!==expectedRaw)return 'stale' as const;
      return writeDomainSaveLocked(window.localStorage,SAVE_KEY,expectedRaw,beginWorkshopDeviceEpoch(newWorkshop()),validWorkshop);
    }).then(result=>{
      if(result.status!=='ok'){
        setError(result.status==='unavailable'
          ?'重新开始未执行：浏览器不支持安全存档锁，请检查浏览器支持。'
          :'重新开始未执行：安全存档事务失败，请检查本地存储权限或可用空间。');
        return;
      }
      if(result.value!=='applied'){
        setError(result.value==='pending'?'重置结果暂未确认，请刷新并核对当前进度，不要重复重置。':
          result.value==='stale'?'重新开始未执行：存档可能已在其它标签页更新。请刷新后检查。':
          result.value==='failed'?'重新开始未执行：安全存档事务失败，请检查本地存储权限或可用空间。':
          '重新开始未执行，请检查原档及存储权限。');
        return;
      }
      invalidSaveRawRef.current=null;
      try{window.dispatchEvent(new Event(CHANGE_EVENT));}
      catch{/* A committed recovery is not reversed by an observer. */}
      setBlockedSave(false);
      setRuntimeReady(false);
      setRecoveryVersion(version=>version+1);
    }).catch(()=>setError('无法安全重建工坊存档，原数据仍被保留。'));
  };
  const downloadOriginalSave=()=>{
    try{
      const raw=window.localStorage.getItem(SAVE_KEY);
      if(raw===null)throw new Error('Missing original save');
      const url=URL.createObjectURL(new Blob([raw],{type:'text/plain;charset=utf-8'}));
      const link=document.createElement('a');
      link.href=url;
      link.download='monster-apartment-workshop-original.txt';
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(()=>URL.revokeObjectURL(url),1000);
    }catch{setError('原存档导出失败，浏览器内原数据没有被更改。');}
  };

  useEffect(() => {
    const root = host.current?.querySelector<HTMLElement>('#root');
    if (!root) return;

    // Do not start the Pixi runtime against an existing invalid save: the
    // player must explicitly opt into replacing it.
    let raw: string | null = null;
    try { raw = window.localStorage.getItem(SAVE_KEY); } catch { /* Storage may be blocked. */ }
    if (raw !== null && !parseSavedWorld(raw)) {
      invalidSaveRawRef.current=raw;
      setBlockedSave(true);
      setBackupRead(null);
      let active=true;
      void readWorkshopBackup().then(backup=>{
        if(active)setBackupRead(backup);
      }).catch(()=>{if(active)setBackupRead({status:'unavailable'});});
      return ()=>{active=false;};
    }
    invalidSaveRawRef.current=null;
    setBlockedSave(false);
    setError('');

    setSelection(EMPTY_SELECTION);
    root.dataset.reactControls = 'true';
    root.classList.add('gothic-workshop');
    root.style.backgroundImage =
      'linear-gradient(110deg,#0c07129c,#0d0815ac),url('+JSON.stringify(workshopHall.src)+')';

    const base = assetRoot();

    let cancelled = false;
    let dispose: (() => void) | undefined;

    // Type-safe selection snapshots cross the IIFE boundary through a
    // callback; no DOM attribute decoding or synthetic control-change event.
    const onSelectionChange:WorkshopSelectionListener = (next) => {
      if(cancelled)return;
      setSelection(next);
    };

    void ensureWorkshopWorld()
      .then(world=>{
        if(cancelled)return;
        if(!world)throw Error('无法安全读取或初始化工坊存档，原记录尚未覆盖');
        return loadRuntimeResilient(base);
      })
      .then(async () => {
        if (cancelled) return;
        const runtime = window.MoonworkRuntime;
        if (!runtime) throw Error('PixiJS runtime is missing.');

        const controller = await runtime.mountWorkshopGame(
          root, base, onSelectionChange, presentationModeRef.current
        );
        if (cancelled) {
          controller.destroy();
        } else {
          gameController.current = controller;
          controller.setPresentationMode(presentationModeRef.current);
          setRuntimeReady(true);
          // Pixi owns the initial ?worker= selection and publishes it during
          // mount. Dispatching again here toggled it OFF (double-selection bug).
          dispose = () => {
            if(gameController.current===controller) gameController.current=null;
            controller.destroy();
          };
          window.dispatchEvent(new Event(CHANGE_EVENT));
        }
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof Error ? e.message : String(e));
      });

    return () => {
      cancelled = true;
      // The IIFE's callback can outlive an aborted async mount, so the
      // cancelled flag prevents state updates after React has unmounted.
      dispose?.();
    };
  }, [recoveryVersion,setSelection]);

  const selectedTile =
    selection.selectedPlot !== null ? world.tiles[selection.selectedPlot] : null;
  const isMoving = selection.movingFrom !== null;

  return (
    <div
      ref={host}
      data-testid="next-workshop-shell"
      data-console-layout={expandedConsole?'expanded':'scene'}
      data-cinematic-layout={sceneMode==='cinematic'&&!selection.worker&&!selection.machine&&!isMoving?'true':'false'}
      className="gothic-workshop-shell gothic-workshop-shell--red-gold relative isolate min-h-dvh overflow-hidden"
    >
      <main id="root" className="lab gothic-workshop" data-react-controls="true"
        data-runtime-ready={runtimeReady?'true':'false'}
        aria-busy={!runtimeReady} inert={!runtimeReady}>
        {/* Top Header */}
        <header className="top">
          <div className="flex items-center gap-2.5">
            {/* Player profile matching reference */}
            <div className="player-profile-badge flex items-center gap-2 rounded-xl border border-[#b68c61]/50 bg-[#160d1b]/85 px-2.5 py-1 backdrop-blur-sm shadow-[0_2px_10px_rgba(0,0,0,0.5)]">
              <div className="relative h-8 w-8 sm:h-9 sm:w-9 shrink-0 overflow-hidden rounded-full border border-[#f0c588]/80 shadow-[0_0_8px_rgba(240,197,136,0.3)]">
                <Image
                  src={yueshaAvatar}
                  alt="工坊领主头像"
                  fill
                  sizes="36px"
                  className="object-cover"
                  referrerPolicy="no-referrer"
                />
              </div>
              <div className="flex flex-col text-left">
                <div className="flex items-center gap-1.5 leading-none">
                  <span className="text-[10px] sm:text-[11px] font-bold text-[#f0c588]">{rank.zh}</span>
                  <span className="text-[11px] sm:text-xs font-semibold text-[#f9eedb]">月光工坊</span>
                </div>
                <span className="mt-1 text-[10px] text-[#e0cfbe]/80">已完成 {world.completed} 单委托</span>
              </div>
            </div>

          </div>

          <div className="hidden min-w-0 max-w-[31vw] flex-col justify-center gap-1 text-xs text-gothic-ivory lg:flex"
            data-testid="game-location">
            <span className="text-gothic-gold">大厅 / 工坊</span>
            <span className="truncate text-[11px] text-gothic-muted">建造设备 · 派工 · 生产晶核</span>
          </div>

          <div className="top-stats">
            <div
              data-testid="workshop-react-hud"
              className="workshop-hud-pills flex items-center gap-1 sm:gap-1.5"
              aria-label="工坊当前资源"
            >
              <span className="hidden sm:inline-flex">
                <GothicResourcePill
                  symbol="☾"
                  amount={savedWorld?.day??'—'}
                  label="工坊天数"
                  testId="v2-day"
                />
              </span>
              <span>
                <GothicResourcePill
                  symbol="✦"
                  amount={savedWorld?.coins??'—'}
                  label="星币"
                  testId="v2-coins"
                />
              </span>
              <span>
                <GothicResourcePill
                  symbol="◆"
                  amount={savedWorld?.warehouse.core??'—'}
                  label="晶核"
                  testId="v2-cores"
                />
              </span>
            </div>

            <button
              type="button"
              id="reset"
              data-testid="v2-reset"
              onClick={()=>{
                // Capture the displayed raw save before the blocking confirmation.
                if(displayedRaw!==null&&window.confirm('将重新开始月光工坊并覆盖当前工坊存档，无法撤销。确定继续吗？'))
                  onAction({type:'reset',expectedRaw:displayedRaw});
              }}
              aria-label="重新开始"
              data-tooltip="重新开始工坊"
            >
              <RotateCcw aria-hidden="true" size={17} strokeWidth={1.7}/>
            </button>
          </div>
        </header>

        {/* Middle: Canvas Stage & Sidebar */}
        <section className="middle">
          {/* Left: Moonveil Anime Assistant Cameo & Dialogue */}
          <aside className="gothic-cameo-assistant" aria-label="工坊看板娘月纱">
            <div className="gothic-cameo-frame">
              <div className="gothic-cameo-img-wrap">
                <Image
                  src={yueshaBust}
                  alt="工坊看板娘月纱"
                  fill
                  sizes="(max-width: 1200px) 180px, 240px"
                  className="object-cover object-top filter drop-shadow-[0_4px_12px_rgba(0,0,0,0.8)]"
                  priority
                  referrerPolicy="no-referrer"
                />
              </div>
              <div className="gothic-cameo-badge">
                <span className="cameo-role-star" aria-hidden="true">✦</span>
                <span className="cameo-name">月纱 · 首席魔女</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSpeechIndex((prev) => (prev + 1) % dialogue.length)}
              className="gothic-cameo-bubble text-left"
              data-tooltip="点击倾听工坊见闻"
              aria-label="看板娘台词，点击切换"
            >
              <div className="bubble-speaker">
                <span className="bubble-tag">月纱</span>
                <span className="bubble-hint" aria-hidden="true">点击倾听 ✎</span>
              </div>
              <p className="bubble-content"
                data-testid="workshop-yuesha-dialogue"
                data-beat-id={dialogue[speechIndex%dialogue.length]?.id??'welcome'}>
                {savedWorld?dialogue[speechIndex%dialogue.length]?.text:'经营记录暂不可用。'}
              </p>
            </button>
          </aside>

          <WorkshopStageContainer
            expandedConsole={expandedConsole}
            onToggleConsole={()=>setExpandedConsole(previous=>!previous)}
            sceneMode={sceneMode}
            onSceneModeChange={setSceneMode}
            onPresentationModeChange={onPresentationModeChange}
            onAction={onAction}
            world={world}
            worldReady={Boolean(savedWorld)&&runtimeReady}
            chosenWorker={selection.worker}
            chosenMachine={selection.machine}
            movingFrom={selection.movingFrom}
            selectedPlot={selection.selectedPlot}
          />

          <aside className="sidebar">
            {savedWorld&&<>
              <WorkshopContractPanel world={savedWorld} portraitSrc={portraitUrl}
                onAction={onAction} />
              <WorkshopShiftPanel world={savedWorld} />
            </>}
          </aside>
        </section>

        {/* Factory input controls are one React-owned component. */}
        {savedWorld&&<WorkshopControls
          onAction={onAction}
          onAutoSet={onAutoSet}
          onAutoContractSet={onAutoContractSet}
          autoError={autoError}
          autoContractError={autoContractError}
          world={savedWorld}
          chosenWorker={selection.worker}
          chosenMachine={selection.machine}
          selectedTile={selectedTile}
          selectedPlot={selection.selectedPlot}
          isMoving={isMoving}
        />}

        {/* Only the explicit machine-art=review route can inspect source sprites. */}
        <WorkshopMachineArtReview />

        {/* Footer */}
        <footer aria-hidden="true">
          <small>✦ 月光商区</small>
        </footer>
        <span id="summary" className="sr-only"></span>
      </main>

      {!runtimeReady&&!blockedSave&&!error&&<p role="status"
        className="pointer-events-none absolute left-1/2 top-[45%] z-[15] -translate-x-1/2 rounded-lg border border-gothic-gold/45 bg-[#170f20eb] px-4 py-3 text-xs text-gothic-ivory shadow-lg">
        正在准备工坊设备…
      </p>}
      {blockedSave && (
        <div className="absolute inset-0 z-[100] flex items-center justify-center bg-[#09050ce8] px-5 backdrop-blur-md" role="alertdialog" aria-modal="true" aria-labelledby="workshop-save-error">
          <div className="w-full max-w-md rounded-xl border border-gothic-brass/70 bg-gothic-panel p-6 text-gothic-ivory shadow-2xl">
            <h2 id="workshop-save-error" className="text-xl font-semibold text-gothic-glow">工坊存档需要处理</h2>
            <p className="mt-3 text-sm leading-7 text-gothic-muted">检测到已有但无法读取的工坊存档，原数据尚未覆盖。可以先导出副本；如果检测到有效的本地备份，可由你决定是否恢复。重新开始会覆盖损坏存档。</p>
            <p className="mt-2 text-xs text-gothic-muted" data-testid="workshop-backup-status" role="status">
              {!backupRead?'正在检查本地备份…':recoveryBackup
                ?'检测到第 '+recoveryBackup.day+' 天的有效备份；可能早于最后一次游玩。'
                :backupRead.status==='unavailable'?'暂时无法读取本地备份，请检查存储权限后刷新。'
                :backupRead.status==='invalid'?'本地备份结构异常，无法安全恢复。'
                :'未找到可用的本地备份。'}
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              {recoveryBackup&&<button type="button" data-testid="workshop-restore-backup"
                className="min-h-11 rounded-lg border border-gothic-gold bg-gothic-wine px-4 py-2 text-sm text-gothic-ivory hover:brightness-110"
                onClick={restoreVerifiedBackup}>恢复本地备份</button>}
              <button type="button" data-testid="workshop-download-broken-save"
                className="min-h-11 rounded-lg border border-gothic-brass/60 px-4 py-2 text-sm text-gothic-ivory"
                onClick={downloadOriginalSave}>导出原存档</button>
              <button type="button" className="rounded-lg border border-gothic-gold bg-gothic-wine px-4 py-2 text-sm text-gothic-ivory hover:brightness-110" onClick={resetCorruptWorkshopSave}>确认重新开始</button>
              <Link href="/" className="rounded-lg border border-gothic-brass/60 px-4 py-2 text-sm text-gothic-ivory">返回大厅</Link>
            </div>
            {error && <p className="mt-3 text-sm text-red-200" role="alert">{error}</p>}
          </div>
        </div>
      )}
      {error && !blockedSave && (
        <p role="alert" className="mw-runtime-error">
          工坊画面未能启动：{error}。请检查浏览器本地存储权限或 WebGL 支持并刷新。
        </p>
      )}
    </div>
  );
}
