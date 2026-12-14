'use client';

import { useEffect, useRef, useState } from 'react';
import {SummonHeader} from './summon-header';
import {SummonPoolRail} from './summon-pool-rail';
import {SummonActionBar} from './summon-action-bar';
import {SummonShowcase} from './summon-showcase';
import {SummonCollectionArchive} from './summon-collection-archive';
import {SummonHeroineSpotlight} from './SummonHeroineSpotlight';
import './summon-screen.css';
import summonHall from '../../../public/art/world-scenes/workshop-gothic-hall.webp';
import {useCharacterLife} from '@/lib/game/character-life-store';
import {useWorkshopWorld} from '@/components/moonwork/world-save-react';
import {claimProgressTicketsResult,claimTrialTicketResult,GACHA_CHARACTERS} from '@/lib/summon/gacha-engine';
import {ReliableImage as Image} from '@/components/game/reliable-image';
import Link from 'next/link';
import { useGacha } from '@/lib/summon/use-gacha';
import { GACHA_POOLS, type SummonableCharacter } from '@/lib/summon/gacha-engine';
import { SummonRitualModal } from './summon-ritual-modal';
import {
  SummonHistoryModal,
  PoolDetailsModal,
  CharacterTrialModal,
  UtilityModal,
} from './summon-dialogs';
import {useCharacterCollection} from '@/lib/game/character-collection-store';
import {CHARACTER_NAMES,type WorkerCharacterId} from '@/core/character-life';
import {CHARACTER_CARDS} from '@/core/character-collection';
import {COVENANT_BEASTS} from '@/lib/summon/covenant-beasts';

export function GothicSummonScreen() {
  const {
    state,
    saveStatus,
    activePoolId,
    setActivePoolId,
    summon,
  } = useGacha();

  const { collection, status: collectionStatus } = useCharacterCollection();
  const ownedCards = GACHA_CHARACTERS.filter(c => c.baseCardKey && collection.draws.includes(c.baseCardKey));

  // Active pool object
  const currentPool = GACHA_POOLS.find((p) => p.id === activePoolId) || GACHA_POOLS[0];

  // Theme changes only the story spotlight, never the disclosed roll weights.
  const featuredWorkers:Partial<Record<string,WorkerCharacterId>>={
    'eternal-struggle':'cinder','bond-echo':'fern','memory-remnant':'brook',
  };
  const featuredWorker=featuredWorkers[activePoolId]??null;
  const featuredName=CHARACTER_NAMES[featuredWorker??'yuesha'];
  const featuredBeast=COVENANT_BEASTS[featuredWorker??'yuesha'];
  // Use the actual gacha catalog grade, not a guessed label from potential
  // tier. Brook is N, not R; visual themes never change draw weights.
  const featuredCardKey=featuredWorker
    ?CHARACTER_CARDS.find(card=>card.character===featuredWorker)?.key:'yuesha-eclipse';
  const featuredCard=GACHA_CHARACTERS.find(c=>c.id===featuredCardKey)??GACHA_CHARACTERS[0];


  // Active modals
  const [ritualModal, setRitualModal] = useState<{open:boolean;characters:SummonableCharacter[];sequence:number}>({
    open:false,characters:[],sequence:0,
  });
  const [showHistory, setShowHistory] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [showTrial, setShowTrial] = useState(false);
  const [showReplenish, setShowReplenish] = useState(false);
  const [utilityModal, setUtilityModal] = useState<'bag' | 'mail' | 'notice' | 'settings' | null>(null);
  const [summonError, setSummonError] = useState('');
  const [summonPending,setSummonPending]=useState(false);
  const [summonUnconfirmed,setSummonUnconfirmed]=useState(false);
  const summonInFlight=useRef(false);
  const [showGalleryTab, setShowGalleryTab] = useState(false);
  const [currentQuote, setCurrentQuote] = useState('「……你也想，成为我的所有物吗？」');

  // Featured character for preview

  const workshop=useWorkshopWorld();
  const life=useCharacterLife();
  const progressUnconfirmed=useRef(false);
  useEffect(()=>{
    if(workshop&&life.status==='ok'&&saveStatus==='ok'&&!progressUnconfirmed.current)
      void claimProgressTicketsResult().then(result=>{
        if(result.status==='pending'){
          progressUnconfirmed.current=true;
          setSummonError('进度奖励结果暂未确认，请刷新核对余额，不要重复领取。');
        }
      });
  },[workshop,life.status,life.progress.visited.length,saveStatus]);
  const choosePool=async(id:string)=>{
    const result=await setActivePoolId(id);
    if(result==='pending')setSummonError('卡池切换结果暂未确认，请刷新核对当前卡池。');
    else if(result!=='applied'&&result!=='duplicate')setSummonError('卡池切换未完成，请检查存档。');
    else setSummonError('');
  };
  const performSummon=async(count:1|10)=>{
    if(summonInFlight.current||summonUnconfirmed||saveStatus!=='ok'||collectionStatus!=='ok')return;
    summonInFlight.current=true;
    setSummonPending(true);
    setSummonError('');
    try{
      const result=await summon(count);
      if(result.success&&result.characters.length)
        setRitualModal(previous=>({open:true,characters:result.characters,sequence:previous.sequence+1}));
      else{
        if(result.pending)setSummonUnconfirmed(true);
        setSummonError(result.error??'召唤未完成，请检查资源。');
      }
    }finally{summonInFlight.current=false;setSummonPending(false);}
  };
  const handleSingleSummon=()=>performSummon(1);
  const handleTenSummon=()=>performSummon(10);

  return (
    <div
      data-testid="character-collection"
      className="summon-cinematic relative flex h-dvh w-full flex-col overflow-hidden bg-[#0c050b] font-serif text-[#f4ddc5]"
    >
      {/* Reuse the gallery's transitional architecture, not a portrait baked
          into the lobby. If it fails to load, retain the dark scene surface
          rather than reintroduce a different character as fallback. */}
      <div className="pointer-events-none absolute inset-0 z-0" aria-hidden="true">
        <Image src={summonHall} alt="" fill priority unoptimized sizes="100vw"
          data-testid="summon-background-painting"
          className="select-none object-cover object-center" draggable={false}/>
      </div>

      {/* Atmospheric dark vignetting overlay */}
      <div
        className="pointer-events-none absolute inset-0 z-0 bg-[radial-gradient(circle_at_center,transparent_40%,#09030ab0_80%,#060207f2_100%)]"
        aria-hidden="true"
      />

      {/* ------------------------------------------------------------- */}
      {/* 1. TOP HEADER BAR                                             */}
      {/* ------------------------------------------------------------- */}
      <SummonHeader tickets={saveStatus==='ok'?state.tickets:null} crystals={saveStatus==='ok'?state.crystals:null}
        moonstones={saveStatus==='ok'?state.moonstones:null} onOpenResources={()=>setShowReplenish(true)}
        onUtility={setUtilityModal}/>

      {/* ------------------------------------------------------------- */}
      {/* 2. MAIN 3-COLUMN STAGE AREA                                  */}
      {/* ------------------------------------------------------------- */}
      <main
        data-testid="gothic-summon-stage"
        className="summon-cinematic-main relative z-10 flex flex-1 w-full min-h-0 flex-col lg:flex-row items-stretch justify-between px-2 sm:px-4 py-1 overflow-hidden"
      >
        {/* ----------------------------------------------------------- */}
        {/* LEFT COLUMN: 5 GACHA POOLS TABS                             */}
        {/* ----------------------------------------------------------- */}
        <SummonPoolRail activePoolId={activePoolId} featuredWorkers={featuredWorkers}
          disabled={saveStatus!=='ok'} onSelectPool={id=>{void choosePool(id);}}/>

        {/* ----------------------------------------------------------- */}
        {/* CENTER STAGE: HEROINE, TITLE, QUOTE & SUMMON BUTTONS       */}
        {/* ----------------------------------------------------------- */}
        {/* The full-height character painting and the actual summon actions
            are ONE middle column, not two independent flex siblings.
            This restores the approved left / art / right 3-zone layout. */}
        <div className="summon-cinematic-center-column relative z-10 flex min-h-0 min-w-0 flex-1 flex-col items-stretch">
          <SummonHeroineSpotlight
            featuredWorker={featuredWorker}
            featuredBeastName={featuredBeast.name}
            poolTitle={currentPool.bannerTitle}
            poolSub={currentPool.bannerSub}
            dateRange={currentPool.dateRange}
            quoteIndex={0}
            onQuoteClick={() => {}}
            onQuoteChange={(quote) => setCurrentQuote(quote)}
            saveStatus={saveStatus}
            onShowDetails={() => setShowDetails(true)}
            summonError={summonError||(collectionStatus!=='ok'?'角色收藏存档已损坏或不可用；不会消耗资源。':'')}
          />
  
          <SummonActionBar disabled={saveStatus!=='ok'||collectionStatus!=='ok'||ritualModal.open||summonPending||summonUnconfirmed}
            pityCountdown={saveStatus==='ok'?state.pityCountdown:null} hasLegacyCrystals={saveStatus==='ok'&&state.crystals>0} onHistory={()=>setShowHistory(true)}
            onSingle={handleSingleSummon} onTen={handleTenSummon}/>
        </div>

        {/* ----------------------------------------------------------- */}
        {/* RIGHT COLUMN: SSR CARD SHOWCASE & PROBABILITIES             */}
        {/* ----------------------------------------------------------- */}
        <SummonShowcase featuredWorker={featuredWorker} featuredName={featuredName}
          featuredBeastName={featuredBeast.name} featuredCard={featuredCard}
          quote={currentQuote}
          ownedCardCount={collectionStatus==='ok'?ownedCards.length:null} onOpenTrial={()=>setShowTrial(true)}
          onOpenCollection={()=>setShowGalleryTab(true)}
          onOpenResources={()=>setShowReplenish(true)}/>
      </main>

      {/* ------------------------------------------------------------- */}
      {/* 4. MODALS & DIALOGS                                           */}
      {/* ------------------------------------------------------------- */}
      {ritualModal.open && (
        <SummonRitualModal
          key={ritualModal.sequence}
          characters={ritualModal.characters}
          onClose={() => setRitualModal(previous=>({...previous,open:false,characters:[]}))}
          onSummonAgain={state.tickets+Math.floor(state.crystals/160)>=ritualModal.characters.length
            &&collectionStatus==='ok'&&saveStatus==='ok'&&!summonPending&&!summonUnconfirmed
            ?()=>performSummon(ritualModal.characters.length===10?10:1):undefined}
          onViewCollection={()=>{
            setRitualModal(previous=>({...previous,open:false,characters:[]}));
            setShowGalleryTab(true);
          }}
        />
      )}

      {showHistory && (
        <SummonHistoryModal records={saveStatus==='ok'?state.history:null} onClose={() => setShowHistory(false)} />
      )}

      {showDetails && (
        <PoolDetailsModal pool={currentPool} onClose={() => setShowDetails(false)} />
      )}


      {showTrial && (
        <CharacterTrialModal
          onRewardClaimed={claimTrialTicketResult}
          alreadyClaimed={state.claimedProgressRewards.includes(-1)}
          onClose={() => setShowTrial(false)}
        />
      )}

      {showReplenish&&<div role="dialog" aria-modal="true" aria-label="契约资源来源"
        className="fixed inset-0 z-[90] grid place-items-center bg-black/85 p-4">
        <section className="w-full max-w-sm rounded-xl border border-[#e6b478] bg-[#211020] p-5 text-sm text-[#ffe0bb]">
          <h3 className="text-lg font-semibold">契约资源来源与用途</h3>
          <p className="my-3 leading-7">初始赠送 3 张召唤券（契约信物）。首次拜访角色房间、完成工坊委托可获得进度券；月纱技能试炼首通另获 1 张。单抽消耗 1 张，十连消耗 10 张。</p>
          <p className="my-3 leading-7">每张召唤获得的契约卡奖励 1 枚锻造碎片，重复契约额外获得该卡品阶数量的碎片；碎片用于打造首饰和装备。</p>
          <p className="my-3 leading-7">历史血晶与月光石没有现行获取入口。原余额保留；血晶仍可按每缺 1 张券消耗 160 颗补足召唤，月光石暂无消费用途。星币与经营晶核不是召唤货币。</p>
          <div className="flex gap-2">
            <Link className="rounded border border-[#c99b64] px-3 py-2" href="/workshop/">前往工坊</Link>
            <Link className="rounded border border-[#c99b64] px-3 py-2" href="/characters/">拜访角色</Link>
            <button onClick={()=>setShowReplenish(false)} className="ml-auto rounded border border-[#c99b64] px-3 py-2">关闭</button>
          </div>
        </section>
      </div>}

      {utilityModal && (
        <UtilityModal type={utilityModal} onClose={() => setUtilityModal(null)} />
      )}

      <SummonCollectionArchive open={showGalleryTab} collection={collection}
        collectionStatus={collectionStatus} onClose={()=>setShowGalleryTab(false)}/>
    </div>
  );
}
