import { Application, AnimatedSprite, Container, Graphics, Sprite, Text } from 'pixi.js';
import { makeRasterArt } from './raster-sprites';
import { patronFrames } from './patron-art';
import { loadWorkshopPaintedArt } from './workshop-painted-art';
import { createFloatingFeedback } from './workshop-floating-feedback';
import { paintShiftFeedback } from './workshop-shift-effects';
import {inspectMachineSignals} from './workshop-machine-status';
import {presentWorkshopStations} from './workshop-station-presenter';
import {workshopStagePlotPatch,workshopMachineCaption,isObservedManualShift} from './workshop-stage-diff';
import {createWorkshopFrameMeter} from './workshop-frame-metrics';
import {releaseWorkshopPlot} from './workshop-plot-lifecycle';
import {destroyWorkshopDisplayChildren} from './workshop-display-disposal';
import type {WorkshopPresentationMode} from './workshop-runtime-contract';
import {projectMachineProduction} from './workshop-production';
import type {MachineCycle} from './workshop-production';
import {createMachineEffects} from './workshop-machine-effects';
import {createMachineMaterial} from './workshop-machine-materials';
import {createMachineActuators} from './workshop-machine-actuators';
import {projectedSupplyTrails} from './workshop-machine-presentation';
import type {MachineVisualState} from './workshop-machine-status';
import { BOARD_SIZE, WIDTH, linked, workshopHint } from './workshop-engine';
import type { WorkshopState, Craft, WorkerId } from './workshop-engine';

import {contractTarget,type ContractTarget} from './workshop-runtime-contract';

export type LabSelect={plot:(index:number)=>void; patronTap?:(target:ContractTarget|null,expectedEpoch:string|undefined)=>void};
export type LabView={
  sync:(state:WorkshopState,selected:number|null)=>void;
  setPresentationMode:(mode:WorkshopPresentationMode)=>void;
  destroy:()=>void;
};

/** A deliberately temporary, playable *greybox*, not the game's art direction.
 * Everything interactive lives in PixiJS/WebGL, including the plot hit areas.
 * Real painted bitmap frames are handled by pixi-stage.ts after art approval. */
const MOBILE=typeof window!=='undefined'&&
  window.matchMedia('(max-width:610px)').matches;
const W=MOBILE?830:1050,H=MOBILE?820:645;
const CELL=146,GAP=14,LEFT=MOBILE?15:131,TOP=MOBILE?225:104;
const COLORS:Record<Craft,number>={well:0x73d4eb,garden:0x95d5a0,kiln:0xffbe79};
const glabel=(s:string,size=13,color=0xe9dbc5,bold=false)=>
  new Text({text:s,style:{fontFamily:'Moonwork CJK, Arial, sans-serif',fontSize:size,
    fill:color,fontWeight:bold?'700':'400'}});
const plotXY=(index:number)=>({x:LEFT+index%WIDTH*(CELL+GAP),
  y:TOP+Math.floor(index/WIDTH)*(CELL+GAP)});
function frame(x:number,y:number,w:number,h:number,fill:number,border:number){
  return new Graphics().roundRect(x,y,w,h,13).fill(fill)
    .stroke({width:2,color:border,alpha:.9});
}
export async function mountWorkshopLab(
  element:HTMLElement,state:WorkshopState,callbacks:LabSelect,
  assetBase:string=document.baseURI,
  initialPresentationMode:WorkshopPresentationMode='grid'
):Promise<LabView>{
  const app=new Application();
  await app.init({width:W,height:H,background:'#172233',preference:'webgl',
    antialias:true,resolution:Math.min(window.devicePixelRatio||1,2),autoStart:false});
  // A transient web-font request must not prevent the first Pixi frame.
  // Every text label has a system-font fallback via glabel().
  try{
    await document.fonts.load('16px "Moonwork CJK"',
      '月光工坊水汽泵孢子温室晶核熔炉青枝炽角月纱成年魔女');
  }catch{
    try{
      await new Promise<void>(resolve=>setTimeout(resolve,180));
      await document.fonts.load('16px "Moonwork CJK"',
        '月光工坊水汽泵孢子温室晶核熔炉青枝炽角月纱成年魔女');
    }catch{/* Preserve playable CJK labels in Arial/system sans-serif. */}
  }
  const canvas=app.canvas as HTMLCanvasElement;
  canvas.style.display='block';
  canvas.style.touchAction=MOBILE?'pan-x pan-y':'manipulation';
  element.appendChild(canvas);
  // Mobile viewport chooses legible plot targets over fitting the entire
  // 830x820 scene into a short rectangle. Native scroll provides both axes.
  let cameraFocus=7;
  let cameraScale=1;
  const focusCamera=(index:number)=>{
    if(!MOBILE)return;
    const {x,y}=plotXY(index);
    element.scrollLeft=Math.max(0,(x+CELL/2)*cameraScale-element.clientWidth/2);
    element.scrollTop=Math.max(0,(y+CELL/2)*cameraScale-element.clientHeight/2);
  };
  const resize=()=>{
    const box=element.getBoundingClientRect();
    cameraScale=MOBILE
      ?Math.max(.56,Math.min(.72,box.width/700))
      :Math.min(box.width/W,box.height/H);
    canvas.style.width=Math.floor(W*cameraScale)+'px';
    canvas.style.height=Math.floor(H*cameraScale)+'px';
    if(MOBILE){
      element.dataset.mobileCamera='pan';
      element.dataset.plotTargetPx=String(Math.floor(CELL*cameraScale));
      // Defer until the new canvas dimensions have reached layout.
      requestAnimationFrame(()=>focusCamera(cameraFocus));
    }
  };
  const observer=new ResizeObserver(resize);
  observer.observe(element);resize();
  const art=makeRasterArt();
  const {painted,backdropSource,paintedFloor,kilnArtReview,paintedDetail,patronPortrait,workerPaintings,machineMasters,machineWorking,machinePreviewActive}=
    await loadWorkshopPaintedArt(assetBase);
  element.dataset.backdropSource=backdropSource;
  element.dataset.machineArt=kilnArtReview&&paintedDetail.well&&paintedDetail.garden
    ?'all-painted-machine-reviews':'mixed-machine-art';
  element.dataset.machineEffectStyle='layered-resource-v2';
  element.dataset.machineMaterialStyle='glass-botanical-crystal-v1';
  element.dataset.machineActuatorStyle='piston-leaves-iris-v1';
  element.dataset.machineWorkingAtlases=String(Object.keys(machineWorking).length);
  element.dataset.machinePreviewScale=machinePreviewActive?'painted-1.075-1.125':'normal';
  const approvedMachinePaintings=Object.values(machineMasters).reduce(
    (count,byLevel)=>count+Object.keys(byLevel??{}).length,0);
  element.dataset.machineArtworkTier=machinePreviewActive?'review-webp':
    approvedMachinePaintings===0?'review-avif':
    approvedMachinePaintings===9?'full-master-webp':'partial-master-webp';
  element.dataset.visualTheme=painted?'painted-moonwork':'procedural-fallback';
  element.dataset.floorArt=paintedFloor?'painted-moonstone':'procedural-floor';
  const backdrop=new Sprite(painted??art.backdrop);
  if(painted){
    const cover=Math.max(W/painted.width,H/painted.height);
    backdrop.width=painted.width*cover;backdrop.height=painted.height*cover;
    backdrop.position.set((W-backdrop.width)/2,(H-backdrop.height)/2);
  }else{
    backdrop.width=W;backdrop.height=H;
  }
  app.stage.addChild(backdrop);
  app.stage.addChild(new Graphics().rect(0,0,W,H)
    .fill({color:0x101e2c,alpha:painted?.25:0}));
  // Eight distinct human-form pose frames per adult craftsperson, assembled once.
  element.dataset.renderer='pixi-webgl-bitmap';
  element.dataset.workerFrames='8';
  element.dataset.workerArt=Object.keys(workerPaintings).length===3?'painted-transparent-humanoid':'hi-dpi-transparent-humanoid';
  element.dataset.workerPaintings=String(Object.keys(workerPaintings).length);
  // Immutable foundation: ground, numbered plaques and borders are built
  // exactly once. Only machine-dependent floor tint/opacity changes on sync.
  const foundation=new Container();app.stage.addChild(foundation);
  const floorTiles:Sprite[]=[];
  const stage=new Container();app.stage.addChild(stage);
  for(let i=0;i<BOARD_SIZE;i++){
    const {x,y}=plotXY(i);
    const tile=new Sprite(paintedFloor??art.floor);
    tile.width=CELL;tile.height=CELL;
    if(paintedFloor){
      tile.anchor.set(.5);
      tile.position.set(x+CELL/2,y+CELL/2);
      tile.rotation=((i%4)*Math.PI)/2;
    }else tile.position.set(x,y);
    tile.eventMode='none';
    foundation.addChild(tile);floorTiles.push(tile);
    const border=frame(x,y,CELL,CELL,0x1b324b,0x91a5b0);
    border.alpha=.18;border.eventMode='none';
    foundation.addChild(border);
    const number=glabel(String(i+1).padStart(2,'0'),12,0x8b9aa4);
    number.position.set(x+12,y+9);number.eventMode='none';
    foundation.addChild(number);
  }
  element.dataset.foundationTiles=String(floorTiles.length);
  const motes=new Container();app.stage.addChild(motes);
  const moving:Graphics[]=[];
  const actors:AnimatedSprite[]=[];
  const paintedActors:{sprite:Sprite;baseY:number;seed:number}[]=[];
  /** Single-frame painted artwork should breathe, not repeat fake poses. */
  const createWorkerSprite=(
    id:WorkerId,x:number,y:number,width:number,height:number,seed:number,speed:number
  ):Sprite=>{
    const texture=workerPaintings[id];
    const sprite:Sprite=texture?new Sprite(texture):new AnimatedSprite(art.workers[id]);
    sprite.anchor.set(.5,1);sprite.position.set(x,y);
    sprite.width=width;sprite.height=height;
    if(sprite instanceof AnimatedSprite){
      sprite.animationSpeed=speed;
      sprite.loop=true;sprite.gotoAndPlay(seed%8);
      actors.push(sprite);
    }else paintedActors.push({sprite,baseY:y,seed});
    return sprite;
  };
  const machineArt:{sprite:Sprite;detail:Sprite|null;baseY:number;state:MachineVisualState;index:number}[]=[];
  const machineEffects:{ring:Graphics;state:MachineVisualState;index:number}[]=[];
  const deviceEffects:ReturnType<typeof createMachineEffects>[]=[];
  const materialEffects:ReturnType<typeof createMachineMaterial>[]=[];
  const actuatorEffects:ReturnType<typeof createMachineActuators>[]=[];
  const machineAnimations:AnimatedSprite[]=[];
  let flowPaths:{from:{x:number;y:number};to:{x:number;y:number};tint:number}[]=[];
  const flowLayer=new Graphics();
  app.stage.addChild(flowLayer);
  // A single contextual, non-interactive teaching cue above the painted map.
  // It disappears after the first delivery and never intercepts plot clicks.
  const tutorialLayer=new Container();
  tutorialLayer.eventMode='none';
  app.stage.addChild(tutorialLayer);
  // Feedback overlays are independent of the rebuildable board scene.
  // A completed shift cannot silently change inventory without visual cues.
  const feedbackLayer=new Container();
  app.stage.addChild(feedbackLayer);
  // One stable full-tile hit target per plot: painted sprites, floating labels,
  // sprite animations and production overlays must not steal input.
  // Kept outside the re-rendered `stage` so every refresh retains its handlers.
  const plotHits=new Container();
  app.stage.addChild(plotHits);
  // Selection feedback never recreates actors or machine sprites.
  const focusLayer=new Graphics();
  focusLayer.eventMode='none';
  app.stage.addChild(focusLayer);
  for(let index=0;index<BOARD_SIZE;index++){
    const {x,y}=plotXY(index);
    const target=new Graphics().roundRect(x,y,CELL,CELL,13)
      .fill({color:0xffffff,alpha:0.001});
    target.eventMode='static';
    target.cursor='pointer';
    target.on('pointertap',()=>callbacks.plot(index));
    plotHits.addChild(target);
  }
  const pulses:{sprite:Graphics;age:number}[]=[];
  const cargo:{sprite:Graphics;age:number;from:{x:number;y:number};
    to:{x:number;y:number}}[]=[];
  /** Settlement visuals use the PREVIOUS snapshot. The station that produced
   * a unit is never guessed from the new save or from a global report total. */
  const emitProductionPulses=(cycles:MachineCycle[])=>{
    if(!animationEnabled)return;
    for(const cycle of cycles){
      if(cycle.amount<=0)continue;
      const {x,y}=plotXY(cycle.index);
      const ring=new Graphics().circle(0,0,15)
        .stroke({width:3,color:COLORS[cycle.craft],alpha:.95});
      ring.position.set(x+CELL*.5,y+CELL*.57);
      ring.eventMode='none';
      feedbackLayer.addChild(ring);
      pulses.push({sprite:ring,age:0});
      if(cycle.sourceIndex===null)continue;
      const from=plotXY(cycle.sourceIndex);
      const fromPoint={x:from.x+CELL*.5,y:from.y+CELL*.5};
      const toPoint={x:x+CELL*.5,y:y+CELL*.5};
      const item=new Graphics().circle(0,0,5)
        .fill({color:COLORS[cycle.craft],alpha:.93});
      item.position.copyFrom(fromPoint);
      item.eventMode='none';
      feedbackLayer.addChild(item);
      cargo.push({sprite:item,age:0,from:fromPoint,to:toPoint});
    }
  };
  const feedback=createFloatingFeedback(feedbackLayer,glabel);
  const {showFeedback}=feedback;
  let elapsed=0;
  let shiftBurst=0;
  for(let i=0;i<20;i++){
    const mote=new Graphics().circle(0,0,1+i%3).fill({color:0xefcf9b,alpha:.24});
    mote.position.set(60+i*49%940,35+i*71%560);
    motes.addChild(mote);moving.push(mote);
  }
  const reducedMotionQuery=window.matchMedia('(prefers-reduced-motion: reduce)');
  const motionKey='monster-apartment:gothic-motion-reduced';
  const motionEvent='monster-apartment:motion-changed';
  let animationEnabled=false;
  let presentationMode=initialPresentationMode;
  const allowMotion=()=>{
    let savedStill=false;
    try{savedStill=window.localStorage.getItem(motionKey)==='1';}
    catch{/* Private storage: still honor system preference. */}
    return presentationMode==='grid'&&!document.hidden&&!reducedMotionQuery.matches&&!savedStill;
  };
  const updateMotion=()=>{
    const allowed=allowMotion();
    animationEnabled=allowed;
    element.dataset.motionState=allowed?'running':'paused';
    motes.visible=allowed;flowLayer.visible=allowed;
    tutorialLayer.alpha=allowed?.85:1;
    for(const actor of actors){if(allowed)actor.play();else actor.stop();}
    for(const machine of machineAnimations){if(allowed)machine.play();else machine.stop();}
    if(!allowed)for(const actor of paintedActors)actor.sprite.y=actor.baseY;
    // A still-mode board still needs short action feedback and live stock
    // painting, but does not need a full-speed WebGL frame on every RAF.
    // Keep normal motion uncapped and keep hidden/cinematic tabs stopped.
    app.ticker.maxFPS=allowed?0:15;
    if(document.hidden||presentationMode==='cinematic')app.ticker.stop();
    else app.ticker.start();
    element.dataset.pixiFrameCap=String(app.ticker.maxFPS);
    element.dataset.presentationMode=presentationMode;
    element.dataset.pixiTicker=app.ticker.started?'running':'stopped';
  };
  const onMotionStorage=(event:StorageEvent)=>{
    if(!event.key||event.key===motionKey)updateMotion();
  };
  reducedMotionQuery.addEventListener('change',updateMotion);
  document.addEventListener('visibilitychange',updateMotion);
  window.addEventListener(motionEvent,updateMotion);
  window.addEventListener('storage',onMotionStorage);
  // Measure 1/4 of ticker callbacks. Publish a rolling 128-sample window
  // every 32 samples (~128 live frames), never on each animation frame.
  const frameMeter=createWorkshopFrameMeter();
  let frameCounter=0;
  app.ticker.add(ticker=>{
    const measure=(++frameCounter%4)===0;
    const startedAt=measure?performance.now():0;
    const finishSample=()=>{
      if(!measure)return;
      // deltaMS is capped by Pixi minFPS (normally at 100ms). elapsedMS
      // is the uncapped actual ticker interval for meaningful diagnostics.
      const report=frameMeter.sample(ticker.elapsedMS,performance.now()-startedAt);
      if(!report)return;
      element.dataset.frameSamples=String(report.totalSamples);
      element.dataset.frameWindow=String(report.windowSamples);
      element.dataset.frameIntervalP50Ms=String(report.intervalP50Ms);
      element.dataset.frameIntervalP95Ms=String(report.intervalP95Ms);
      element.dataset.frameUpdateP95Ms=String(report.updateP95Ms);
      element.dataset.frameUpdateMaxMs=String(report.updateMaxMs);
    };
    const dt=ticker.deltaTime;
    // Feedback must still complete when a player disables decorative motion.
    feedback.tick(dt);
    for(let i=pulses.length-1;i>=0;i--){
      const item=pulses[i];
      item.age+=dt/60;
      item.sprite.scale.set(1+item.age*2.1);
      item.sprite.alpha=Math.max(0,1-item.age/1.1);
      if(item.age>=1.1){
        feedbackLayer.removeChild(item.sprite);
        item.sprite.destroy();
        pulses.splice(i,1);
      }
    }
    for(let i=cargo.length-1;i>=0;i--){
      const packet=cargo[i];
      packet.age+=dt/60;
      const t=Math.min(1,packet.age/.85);
      const smooth=t*t*(3-2*t);
      packet.sprite.position.set(
        packet.from.x+(packet.to.x-packet.from.x)*smooth,
        packet.from.y+(packet.to.y-packet.from.y)*smooth-17*Math.sin(t*Math.PI));
      packet.sprite.alpha=Math.min(1,(1-t)*2);
      if(t>=1){
        feedbackLayer.removeChild(packet.sprite);
        packet.sprite.destroy();
        cargo.splice(i,1);
      }
    }
    for(const fx of deviceEffects)fx.tick(elapsed+dt/60,animationEnabled);
    for(const material of materialEffects)material.tick(elapsed+dt/60,animationEnabled);
    for(const actuator of actuatorEffects)actuator.tick(elapsed+dt/60,animationEnabled);
    if(!animationEnabled){
      finishSample();
      return;
    }
    elapsed+=dt/60;
    for(const actor of paintedActors){
      actor.sprite.y=actor.baseY+Math.sin(elapsed*2.2+actor.seed*.75)*
        (shiftBurst>0?3.2:1.4);
    }
    shiftBurst=Math.max(0,shiftBurst-dt/60);
    moving.forEach((m,i)=>{
      m.y-=dt*(.11+i%4*.055);
      if(m.y<0)m.y=H;
    });
    for(const item of machineArt){
      if(item.state!=='working')continue;
      // Only staffed, unblocked machinery vibrates. Idle machines stand still.
      const bob=Math.sin(elapsed*3+item.index*.8)*
        (shiftBurst>0?1.55:.24);
      item.sprite.y=item.baseY+bob;
      if(item.detail)item.detail.y=item.baseY+bob;
    }
    for(const item of machineEffects){
      if(item.state==='working')
        item.ring.alpha=(shiftBurst>0?.53:.17)+
          .15*(1+Math.sin(elapsed*(shiftBurst>0?8:3)+item.index))*.5;
      else if(item.state==='blocked')
        item.ring.alpha=.25+.13*(1+Math.sin(elapsed*1.3+item.index))*.5;
      else item.ring.alpha=.1;
    }
    tutorialLayer.alpha=.81+.19*Math.sin(elapsed*2.5);
    flowLayer.clear();
    for(const [i,flow] of flowPaths.entries()){
      const progress=(elapsed*.36+i*.31)%1;
      const x=flow.from.x+(flow.to.x-flow.from.x)*progress;
      const y=flow.from.y+(flow.to.y-flow.from.y)*progress;
      flowLayer.circle(x,y,5).fill({color:flow.tint,alpha:.9});
      flowLayer.circle(x,y,12).fill({color:flow.tint,alpha:.13});
    }
    finishSample();
  });
  // The first render below starts the ticker only after the board is built.
  // Pure DOM-control changes must never dispose and restart animated sprites.
  // The engine returns immutable world snapshots for all material changes.
  let lastSnapshot:WorkshopState|null=null;
  let lastSelection:number|null=null;
  let sceneRefreshes=0;
  let stockPatches=0;
  const machineLabels:Array<Text|null>=Array.from({length:BOARD_SIZE},()=>null);
  // Each plot owns its own display tree. Recycling one plot cannot dispose
  // a neighboring machine, its worker sprite, or a different effect loop.
  const plotLayers:Array<Container|null>=Array.from({length:BOARD_SIZE},()=>null);
  const plotRevisions=Array.from({length:BOARD_SIZE},()=>0);
  const animatedPlots=new Set<number>();
  let scenePlotPatches=0;
  const drawPlot=(
    i:number,plotLayer:Container,current:WorkshopState,
    stationModel:ReturnType<typeof presentWorkshopStations>,
    signals:ReturnType<typeof inspectMachineSignals>,
    previousSignals:ReturnType<typeof inspectMachineSignals>|null,
    shiftCycles:MachineCycle[]
  )=>{
      const {x,y}=plotXY(i);
      const machine=stationModel.byPlot[i]?.machine??null;
      // Foundation sprites survive every world snapshot and every shift.
      const tile=floorTiles[i];
      tile.tint=machine?0xffffff:0xc9d6e0;
      tile.alpha=painted?(machine?.87:.76):1;
      if(!machine){
        const plus=glabel('＋',28,0x4a6976);plus.anchor.set(.5);
        plus.position.set(x+CELL/2,y+CELL/2);plotLayer.addChild(plus);
        plotRevisions[i]++;
        return;
      }
      // Connections are physical routes between adjacent machines.
      if(machine.craft==='garden'){
        const connected=current.tiles.some((other,j)=>
          other?.craft==='well'&&linked(i,j));
        if(!connected){
          const marker=glabel('缺水源',12,0xffab9c,true);
          marker.position.set(x+58,y+9);plotLayer.addChild(marker);
        }
      }
      if(machine.craft==='kiln'){
        const connected=current.tiles.some((other,j)=>
          other?.craft==='garden'&&linked(i,j));
        if(!connected){
          const marker=glabel('缺温室',12,0xffab9c,true);
          marker.position.set(x+54,y+9);plotLayer.addChild(marker);
        }
      }
      const level=stationModel.byPlot[i]!.level;
      const signal=signals[i]!;
      const glow=new Graphics().ellipse(x+CELL*.5,y+CELL*.78,CELL*.35,CELL*.19)
        .fill({color:signal.state==='working'?COLORS[machine.craft]:
          signal.state==='blocked'?0xea7968:0x6d7183,alpha:.36});
      glow.eventMode='none';
      glow.alpha=signal.state==='working'?.36:signal.state==='blocked'?.25:.10;
      plotLayer.addChild(glow);
      machineEffects.push({ring:glow,state:signal.state,index:i});
      if(level>1){
        const glow=new Graphics().ellipse(x+CELL*.49,y+CELL*.79,
          CELL*.34+(level-2)*12,CELL*.21+(level-2)*5)
          .fill({color:level===3?0xffd7a5:COLORS[machine.craft],alpha:.22})
          .stroke({width:2,color:0xffdea5,alpha:level===3?.82:.43});
        glow.eventMode='none';plotLayer.addChild(glow);
      }
      // Approved 512px transparent production painting always wins. A review
      // overlay is used only until that craft/level has an audited master.
      const master=machineMasters[machine.craft]?.[String(level) as '1'|'2'|'3'];
      // Audited working atlas replaces the still painting only while this
      // machine is actually staffed and supplied; blocked devices stay still.
      // The existing working.webp contract depicts a Lv.2 mechanism only.
      // Never show a lower-level machine during a Lv.1/Lv.3 production cycle.
      const atlas=signal.state==='working'&&level===2&&master
        ?machineWorking[machine.craft]:undefined;
      const fixture:Sprite=atlas?new AnimatedSprite(atlas):
        new Sprite(master??(machine.craft==='kiln'&&kilnArtReview
          ?kilnArtReview:art.machines[machine.craft]));
      fixture.anchor.set(.5,(atlas||master)?0.92:1);
      if(atlas&&fixture instanceof AnimatedSprite){
        fixture.animationSpeed=.085;fixture.loop=true;
        fixture.gotoAndStop(i%4);
        machineAnimations.push(fixture);
        animatedPlots.add(i);
      }
      // Preserve tile geometry and input hit areas. Review paintings have
      // meaningful transparent margins, so enlarge only their DISPLAY sprite,
      // not the board or the interaction region.
      const enlargedReview=machinePreviewActive&&Boolean(master);
      fixture.position.set(x+CELL*.49,y+CELL*.92);
      fixture.width=CELL*(enlargedReview?1.075+(level-1)*.025:.89+(level-1)*.03);
      fixture.height=CELL*(enlargedReview?1.075+(level-1)*.025:.88+(level-1)*.035);
      if(enlargedReview){
        // The independent, fixed CELL-sized plotHits layer owns all clicks.
        // Never let a large painted silhouette select a neighboring plot.
        fixture.eventMode='none';
      }else{
        fixture.eventMode='static';fixture.cursor='pointer';
        fixture.on('pointertap',()=>callbacks.plot(i));
      }
      plotLayer.addChild(fixture);
      const detail=master||atlas?null:machine.craft==='well'?paintedDetail.well:
        machine.craft==='garden'?paintedDetail.garden:null;
      let overlay:Sprite|null=null;
      if(detail){
        overlay=new Sprite(detail);
        overlay.anchor.set(.5,1);
        overlay.position.copyFrom(fixture.position);
        overlay.width=fixture.width;
        overlay.height=fixture.height;
        overlay.eventMode='none'; // never intercept plot/fixture interaction
        plotLayer.addChild(overlay);
      }
      machineArt.push({sprite:fixture,detail:overlay,baseY:fixture.y,
        state:signal.state,index:i});
      const newlyStarted=signal.state==='working'&&
        !!previousSignals&&previousSignals[i]?.state!=='working';
      const justProduced=shiftCycles.some(c=>c.index===i&&c.amount>0);
      // Restrained internal material light lies on the actual painted vessel
      // / glazing / crystal, beneath the human worker and outside hit targets.
      // Programmatic pistons, leaves and crystal overlays were aligned to
      // the old geometric chassis. They cover a detailed CG painting with
      // toy-like shapes, so painted review masters use the actual bitmap
      // without those mismatched layers. Normal gameplay is unchanged.
      if(!enlargedReview){
        const material=createMachineMaterial(machine.craft,signal.state,i,
          x+CELL*.49,y+CELL*.54,newlyStarted?elapsed:null,
          justProduced?elapsed:null);
        plotLayer.addChild(material.node);materialEffects.push(material);
        if(!atlas){
          const actuator=createMachineActuators(machine.craft,signal.state,i,
            x+CELL*.49,y+CELL*.55,newlyStarted?elapsed:null,
            justProduced?elapsed:null);
          plotLayer.addChild(actuator.node);actuatorEffects.push(actuator);
        }
      }
      const fx=createMachineEffects(machine.craft,signal.state,i,
        x+CELL*.50,y+CELL*.69,newlyStarted?elapsed:null,
        justProduced?elapsed:null);
      plotLayer.addChild(fx.node);deviceEffects.push(fx);
      if(machine.worker){
        const actor=createWorkerSprite(
          machine.worker,x+CELL*.77,y+CELL*.94,CELL*.60,CELL*.60,i,
          signal.state==='working'?.13+(.01*(i%3)):.025);
        actor.eventMode='static';actor.cursor='pointer';
        actor.on('pointertap',()=>callbacks.plot(i));
        plotLayer.addChild(actor);
      }
      if(level>1){
        const star=glabel(level===3?'✦ Lv.3':'✦ Lv.2',12,0xffdaa1,true);
        star.position.set(x+CELL-62,y+11);
        plotLayer.addChild(star);
      }
      if(enlargedReview){
        const placard=new Graphics().roundRect(x+CELL*.05,y+CELL-23,
          CELL*.90,20,6).fill({color:0x171021,alpha:.89})
          .stroke({color:0xdbb582,alpha:.32,width:1});
        placard.eventMode='none';plotLayer.addChild(placard);
      }
      const label=glabel(workshopMachineCaption(
        machine.craft,machine.stored,signal
      ),11,signal.state==='blocked'?0xffac99:COLORS[machine.craft],true);
      machineLabels[i]=label;
      label.anchor.set(.5,0);
      label.position.set(x+CELL/2,y+CELL-(enlargedReview?21:29));
      plotLayer.addChild(label);

    plotRevisions[i]++;
  };
  // Global actors (the visitor/mobile portrait row) never belong to a plot.
  // The isolated lifecycle layer disposes only references owned by this plot.
  const resetPlot=(index:number)=>{
    const layer=plotLayers[index];
    if(!layer)return;
    releaseWorkshopPlot(index,layer,{
      actors,paintedActors,machineAnimations,machineArt,machineEffects,
      deviceEffects,materialEffects,actuatorEffects,animatedPlots,machineLabels,
    });
  };
  const publishPlotState=()=>{
    element.dataset.machineAnimatedTiles=[...animatedPlots].sort((a,b)=>a-b).join(';');
    element.dataset.plotRevisions=plotRevisions.join(',');
  };
  /** R07 measurement: count live Pixi display objects, not guesses about FPS
   * or GPU memory. Invoked only after a save-driven scene update, never inside
   * the animation ticker. No game state or texture ownership is modified. */
  const publishSceneMetrics=()=>{
    let live=0;
    const pending:Container[]=[stage];
    while(pending.length){
      const item=pending.pop()!;
      live++;
      pending.push(...item.children);
    }
    element.dataset.sceneObjectCount=String(live);
    element.dataset.sceneAnimatedCount=String(actors.length+machineAnimations.length);
    element.dataset.sceneEffectCount=String(
      deviceEffects.length+materialEffects.length+actuatorEffects.length
    );
    element.dataset.scenePlotContainerCount=String(plotLayers.filter(Boolean).length);
  };

  const paintFocus=(selected:number|null)=>{
    focusLayer.clear();
    if(selected===null||selected<0||selected>=BOARD_SIZE)return;
    const {x,y}=plotXY(selected);
    focusLayer.roundRect(x-3,y-3,CELL+6,CELL+6,15)
      .stroke({color:0xffdea2,alpha:1,width:4});
  };
  const render=(current:WorkshopState,selected:number|null)=>{
    if(lastSnapshot===current){
      if(lastSelection!==selected){
        lastSelection=selected;
        paintFocus(selected);
        if(selected!==null){cameraFocus=selected;focusCamera(selected);}
      }
      return;
    }
    const previousSnapshot=lastSnapshot;
    // Mobile's global worker portraits show employment, so a workforce
    // presence change must repaint the whole scene on narrow screens.
    const mobileRosterChanged=Boolean(MOBILE&&previousSnapshot&&
      (['brook','fern','cinder'] as const).some(id=>
        previousSnapshot.tiles.some(tile=>tile?.worker===id)!==
          current.tiles.some(tile=>tile?.worker===id)));
    // R07.2 keeps independent machine trees alive across changes to a
    // different plot. Global pipes, tutorial, contract or daily settlement
    // still require a full redraw (checked by workshopStagePlotPatch).
    const patch=previousSnapshot&&!mobileRosterChanged
      ?workshopStagePlotPatch(previousSnapshot,current):null;
    if(patch!==null&&
       patch.stockPlots.every(index=>machineLabels[index]!==null)&&
       patch.rebuildPlots.every(index=>plotLayers[index]!==null)){
      const stationModel=presentWorkshopStations(current,selected);
      const signals=stationModel.byPlot.map(station=>station?.signal??null);
      const previousSignals=inspectMachineSignals(previousSnapshot!);
      for(const index of patch.stockPlots){
        const machine=current.tiles[index]!;
        machineLabels[index]!.text=workshopMachineCaption(
          machine.craft,machine.stored,signals[index]!
        );
      }
      for(const index of patch.rebuildPlots){
        resetPlot(index);
        drawPlot(index,plotLayers[index]!,current,stationModel,signals,
          previousSignals,[]);
      }
      if(patch.rebuildPlots.length){
        scenePlotPatches+=patch.rebuildPlots.length;
        element.dataset.scenePlotPatches=String(scenePlotPatches);
        element.dataset.machineStates=signals.map((entry,index)=>
          entry?index+':'+entry.state:'').filter(Boolean).join(';');
        publishPlotState();
        updateMotion();
      }
      lastSnapshot=current;lastSelection=selected;
      paintFocus(selected);
      if(selected!==null){cameraFocus=selected;focusCamera(selected);}
      element.dataset.sceneStockPatches=String(++stockPatches);
      element.dataset.lastStockPlots=patch.stockPlots.join(',');
      element.dataset.lastPatchedPlots=patch.rebuildPlots.join(',');
      publishSceneMetrics();
      return;
    }
    const previousPatronStatus=previousSnapshot?.patron?.status;
    const previousOrderReward=lastSnapshot?.order.reward??0;
    const completedShift=isObservedManualShift(previousSnapshot,current);
    lastSnapshot=current;lastSelection=selected;
    paintFocus(selected);
    if(selected!==null){cameraFocus=selected;focusCamera(selected);}
    element.dataset.sceneRefreshes=String(++sceneRefreshes);
    element.dataset.lastStockPlots='';
    element.dataset.lastPatchedPlots='';
    machineLabels.fill(null);
    plotLayers.fill(null);
    animatedPlots.clear();
    for(const actor of actors)actor.stop();
    for(const machine of machineAnimations)machine.stop();
    actors.length=0;paintedActors.length=0;machineAnimations.length=0;
    machineArt.length=0;machineEffects.length=0;deviceEffects.length=0;
    materialEffects.length=0;actuatorEffects.length=0;
    flowPaths=[];
    // Dispose each Graphics without options to release its owned context.
    // Passing only {children:true} to Pixi 8 can retain geometry caches.
    destroyWorkshopDisplayChildren(stage);
    destroyWorkshopDisplayChildren(tutorialLayer);
    const stationModel=presentWorkshopStations(current,selected);
    const signals=stationModel.byPlot.map(station=>station?.signal??null);
    // The live transport cues correspond to inputs a real next shift would
    // consume. Neighboring tiles alone do not imply that goods can flow.
    const supplyTrails=projectedSupplyTrails(current);
    element.dataset.supplyRoutes=supplyTrails.map(route=>
      route.from+'>'+route.to+':'+route.kind).join(';');
    const previousSignals=previousSnapshot?inspectMachineSignals(previousSnapshot):null;
    const shiftCycles=completedShift&&previousSnapshot
      ?projectMachineProduction(previousSnapshot).cycles:[];
    element.dataset.devicePhaseEvents=shiftCycles.filter(c=>c.amount>0)
      .map(c=>c.index+':output').join(';');
    element.dataset.machineStates=signals.map((entry,index)=>entry?index+':'+entry.state:'').filter(Boolean).join(';');
    const hint=workshopHint(current);
    element.dataset.guideAction=hint.action;
    element.dataset.guideSource=hint.source===null?'':String(hint.source);
    element.dataset.guideTarget=hint.target===null?'':String(hint.target);
    element.dataset.guideWorker=hint.worker??'';
    const firstDeliveryPending=current.completed===0;
    const text=glabel('月光工坊 · 生产区',19,0xebd3b0,true);
    text.position.set(LEFT,MOBILE?22:48);stage.addChild(text);
    if(MOBILE){
      const portraitPanel=new Graphics().roundRect(15,54,800,135,15)
        .fill({color:0x17293b,alpha:.84})
        .stroke({color:0xc7ac85,alpha:.37,width:2});
      stage.addChild(portraitPanel);
      const caption=glabel('今天的三位工匠 · 派他们到擅长的机器上',17,0xe9d3ae,true);
      caption.position.set(32,65);stage.addChild(caption);
      for(const [n,id] of (['brook','fern','cinder'] as const).entries()){
        const x=220+n*220;
        const sprite=createWorkerSprite(id,x,169,94,94,n*2,.11+n*.015);
        stage.addChild(sprite);
        const isWorking=current.tiles.some(tile=>tile?.worker===id);
        const name=glabel((id==='brook'?'泉泡':id==='fern'?'青枝':'炽角')+
          (isWorking?' · 工作中':' · 等派工'),14,
          isWorking?0xc6f3ca:0xc5b8a3,true);
        name.position.set(x+47,125);stage.addChild(name);
      }
    }
    for(let i=0;i<BOARD_SIZE;i++){
      const layer=new Container();
      plotLayers[i]=layer;
      stage.addChild(layer);
      drawPlot(i,layer,current,stationModel,signals,previousSignals,shiftCycles);
    }
    publishPlotState();
    // Hint source and destination are distinct: no fullscreen tutorial modal,
    // no auto-play and no labels hiding the painted machine actors.
    if(firstDeliveryPending){
      for(const [index,label,color] of [
        [hint.source,'① 选这里',0xf5bd82],
        [hint.target,
          hint.action==='move'?'② 搬到这里':
          hint.action==='build'?'② 在这里建造':
          hint.action==='staff'?'② 点这里派工':'',
          0xaff1d4],
      ] as const){
        if(index===null||index<0||!label)continue;
        const {x,y}=plotXY(index);
        const outline=new Graphics().roundRect(x-3,y-3,CELL+6,CELL+6,15)
          .stroke({width:4,color,alpha:.95});
        outline.eventMode='none';
        tutorialLayer.addChild(outline);
        const ribbon=new Graphics().roundRect(x+5,y+CELL-27,CELL-10,23,7)
          .fill({color:0x17111e,alpha:.96})
          .stroke({color,alpha:.75,width:1});
        ribbon.eventMode='none';tutorialLayer.addChild(ribbon);
        const caption=glabel(label,14,color,true);
        caption.anchor.set(.5,0);
        caption.position.set(x+CELL/2,y+CELL-24);
        caption.eventMode='none';tutorialLayer.addChild(caption);
      }
    }
    // Lines on the floor tell the player that this is one connected factory.
    for(let i=0;i<BOARD_SIZE;i++){
      const first=current.tiles[i];
      if(!first)continue;
      for(let j=i+1;j<BOARD_SIZE;j++){
        const second=current.tiles[j];
        if(!second||!linked(i,j))continue;
        const water=(first.craft==='well'&&second.craft==='garden')||
          (second.craft==='well'&&first.craft==='garden');
        const fiber=(first.craft==='garden'&&second.craft==='kiln')||
          (second.craft==='garden'&&first.craft==='kiln');
        if(!water&&!fiber)continue;
        const a=plotXY(i),b=plotXY(j);
        const pipe=new Graphics().moveTo(a.x+CELL/2,a.y+CELL/2)
          .lineTo(b.x+CELL/2,b.y+CELL/2)
          .stroke({color:water?0x69d2ed:0xd5eaa1,width:7,alpha:.6});
        stage.addChildAt(pipe,0);
        const supply=supplyTrails.find(route=>
          (route.from===i&&route.to===j)||(route.from===j&&route.to===i));
        if(supply){
          const source=plotXY(supply.from),target=plotXY(supply.to);
          flowPaths.push({
            from:{x:source.x+CELL/2,y:source.y+CELL/2},
            to:{x:target.x+CELL/2,y:target.y+CELL/2},
            tint:supply.kind==='water'?0x73d6ef:0xc7f1a9,
          });
        }

      }
    }
    // A mature, distinct guest silhouette. This portrait uses bitmap frames
    // with independently animated hair, eye blink, and sleeve movement.
    // Keep her away from machine hit areas in both stage compositions.
    // Real settlement animates startup -> energy transfer -> result; simple
    // selections, save hydration and denied commands never trigger a burst.
    if(completedShift&&current.last){
      if(animationEnabled)shiftBurst=1.1;
      emitProductionPulses(shiftCycles);
      paintShiftFeedback(current,element,showFeedback,{
        W,H,CELL,MOBILE,plotXY,cycles:shiftCycles,
        previousOrderReward,previousPatronStatus,
      });
    }
    element.dataset.patronVisible=current.patron?'true':'false';
    element.dataset.patronArt=current.patron
      ?patronPortrait?'painted-medallion':'animated-raster-fallback'
      :'hidden';
    element.dataset.patronFrames=current.patron&&!patronPortrait?'8':'0';
    if(current.patron){
      const isMobile=MOBILE;
      const x=isMobile?100:975,y=isMobile?118:490;
      if(patronPortrait){
        // A sharply cropped, circular painted cameo is more faithful than
        // stretching a flat portrait into fake animated limbs.
        const radius=isMobile?57:73;
        const halo=new Graphics().circle(x,y,radius+8)
          .fill({color:0x160f21,alpha:.92})
          .stroke({color:0xf6d29d,alpha:.8,width:3});
        halo.eventMode='none';stage.addChild(halo);
        const mask=new Graphics().circle(x,y,radius-3).fill(0xffffff);
        mask.eventMode='none';stage.addChild(mask);
        const portrait=new Sprite(patronPortrait);
        portrait.anchor.set(.5);portrait.position.set(x,y);
        portrait.width=radius*2;portrait.height=radius*2;
        portrait.mask=mask;
        portrait.eventMode=current.patron.status==='offered'?'static':'none';
        portrait.cursor=current.patron.status==='offered'?'pointer':'default';
        const target=contractTarget(current.patron);
        portrait.on('pointertap',()=>callbacks.patronTap?.(target,current.deviceEpoch));
        stage.addChild(portrait);
        const ring=new Graphics().circle(x,y,radius+3)
          .stroke({color:0xffdaa2,alpha:.83,width:2});
        ring.eventMode='none';stage.addChild(ring);
      }else{
        const visitor=new AnimatedSprite(patronFrames());
        visitor.anchor.set(.5,1);visitor.position.set(x,isMobile?198:610);
        visitor.width=isMobile?126:165;visitor.height=isMobile?161:235;
        visitor.animationSpeed=.11;visitor.loop=true;
        visitor.gotoAndPlay(current.day%8);
        visitor.eventMode=current.patron.status==='offered'?'static':'none';
        visitor.cursor=current.patron.status==='offered'?'pointer':'default';
        const target=contractTarget(current.patron);
        visitor.on('pointertap',()=>callbacks.patronTap?.(target,current.deviceEpoch));
        stage.addChild(visitor);actors.push(visitor);
      }
      const tag=glabel('月纱 · 成年魔女',isMobile?14:13,0xf6d2bc,true);
      tag.anchor.set(.5,0);
      tag.position.set(x,isMobile?192:603);
      stage.addChild(tag);
    }
    // Shift settlement cues are bound to measured output, not animation RNG.
    // A paused device never emits a fake production pulse.
    updateMotion();
    publishSceneMetrics();
  };
  render(state,null);
  return {
    sync:render,
    setPresentationMode:(mode)=>{
      if(presentationMode===mode)return;
      presentationMode=mode;
      updateMotion();
    },
    destroy:()=>{
    observer.disconnect();
    reducedMotionQuery.removeEventListener('change',updateMotion);
    document.removeEventListener('visibilitychange',updateMotion);
    window.removeEventListener(motionEvent,updateMotion);
    window.removeEventListener('storage',onMotionStorage);
    actors.forEach(actor=>actor.stop());
    machineAnimations.forEach(actor=>actor.stop());
    // Teardown also walks the persistent foundation, effects, and hit areas.
    // All Sprite textures are retained for art-cache reuse on next mount.
    destroyWorkshopDisplayChildren(app.stage);
    app.destroy(true,{children:true});
    canvas.remove();
  }};
}
