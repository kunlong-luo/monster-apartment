'use client';
import Link from 'next/link';
import {useRef,useState} from 'react';
import {WORLD_LINK_CLASS,WORLD_ACTION_CLASS} from './world-primitives';
import {useCharacterLife} from '@/lib/game/character-life-store';
import {useCharacterCollection} from '@/lib/game/character-collection-store';
import {useGacha} from '@/lib/summon/use-gacha';
import {claimProgressTicketsResult,progressTicketEligibility} from '@/lib/summon/gacha-engine';
import {CHARACTER_NAMES,WORKER_CHARACTER_IDS,workerStoryProgress} from '@/core/character-life';
import {R12SceneHeroPainting} from '@/components/game/r12-scene-painting';
import {forecastPatronCommission,forecastOrderChoice,PREMIUM_EXTRA_CORES,PREMIUM_EXTRA_REWARD,PREMIUM_ORDER_PENALTY,STANDARD_ORDER_PENALTY} from '../../../engine/src/workshop-engine';
import type {WorkshopState} from '../../../engine/src/workshop-engine';
import {Panel,Action,WorkshopLink} from './world-primitives';
import {workshopCalendarStatus} from '../../../engine/src/workshop-guidance';

/** A player-visible connection to the existing reward and story transactions.
 * No write on render; a click re-reads every authoritative save under the
 * shared lock. Chapter collection still happens in the real private room. */
function DeliveryGrowth({s}:{s:WorkshopState}){
  const life=useCharacterLife();
  const {status:collectionStatus}=useCharacterCollection();
  const {state,saveStatus}=useGacha();
  const inFlight=useRef(false);
  const [busy,setBusy]=useState(false);
  const [unconfirmed,setUnconfirmed]=useState(false);
  const [notice,setNotice]=useState('');
  const reward=life.status==='ok'&&saveStatus==='ok'&&collectionStatus==='ok'
    ?progressTicketEligibility(s.completed,life.progress.visited.length,state):null;
  const stories=life.status==='ok'?WORKER_CHARACTER_IDS.map(id=>({
    id,...workerStoryProgress(life.progress,id,s.completed),
  })):[];
  const ready=stories.find(story=>story.ready);
  const claim=async()=>{
    if(inFlight.current||unconfirmed||!reward?.available)return;
    inFlight.current=true;
    setBusy(true);
    try{
      const result=await claimProgressTicketsResult();
      if(result.status==='pending')setUnconfirmed(true);
      setNotice(result.status==='applied'?'已领取 '+result.granted+' 张进度券。':
        result.status==='duplicate'?'当前进度已领取，无重复奖励。':
        result.status==='pending'?'领取结果暂未确认，请刷新核对余额，不要重复领取。':
        '领取未完成，请检查存档后重试。');
    }finally{inFlight.current=false;setBusy(false);}
  };
  return <section data-testid="delivery-growth" aria-label="经营与人物成长" className="mt-3 space-y-2 border-t border-gothic-brass/40 pt-3">
    <h3 className="text-sm font-semibold text-gothic-gold">经营与人物成长</h3>
    <p data-testid="delivery-growth-tickets">{reward&&!unconfirmed?
      '进度券待领取 '+reward.available+' 张（正式委托与首次拜访共用领取记录）':
      '进度奖励暂不可确认；已有记录保留。'}</p>
    <p>普通及高额委托成功才计入交付成长；失败、预测和居民交易不增加此进度。</p>
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" data-testid="delivery-growth-claim" className={WORLD_ACTION_CLASS}
        disabled={!reward?.available||busy||unconfirmed} onClick={claim}>领取进度券</button>
      <Link href="/characters/#summon-screen" className={WORLD_LINK_CLASS}>前往契约召唤</Link>
    </div>
    {notice&&<p role="status" data-testid="delivery-growth-notice">{notice}</p>}
    {life.status==='ok'?<>
      <p data-testid="delivery-growth-stories">{stories.map(story=>
        CHARACTER_NAMES[story.id]+' '+story.current+'/2 幕'+(story.ready?'（可收录）':'')).join(' · ')}</p>
      <p>首单与第三单解锁工坊往事资格，仍需拜访、交谈及房间线索。</p>
      <Link data-testid="delivery-growth-room" className={WORLD_LINK_CLASS}
        href={ready?'/characters/?visit='+ready.id:'/characters/'}>{ready?'拜访'+CHARACTER_NAMES[ready.id]+' · 收录往事':'前往人物图鉴 · 探索往事'}</Link>
    </>:<p>人物档案暂不可用，原记录保留。</p>}
  </section>;
}

export function Orders({s}:{s:WorkshopState}){
  const p=s.patron;
  const forecast=forecastPatronCommission(s);
  const choice=forecastOrderChoice(s);
  const calendar=workshopCalendarStatus(s);
  return <>
    <section className="mw-world-art-hero mw-order-hero" data-testid="painted-order-hero">
      <R12SceneHeroPainting area="orders" alt="月夜委托所环境绘景"/>
      <div className="mw-world-hero-copy">
        <h2>月夜契约账簿</h2>
        <p>普通委托、月纱契约与居民交易共享晶核库存。</p>
      </div>
    </section>
    <div className="mw-grid mw-columns mw-operation-grid mt-2.5 grid grid-cols-1 gap-2.5">
    <Panel title="◇ 正式委托">
      <p className="mw-big">{s.warehouse.core} <small>/ {s.order.cores} 晶核</small></p>
      <div className="mw-meter"><i style={{width:Math.min(100,100*s.warehouse.core/s.order.cores)+'%'}}/></div>
      <div className="mw-order-facts" data-testid="order-primary-facts">
        <p>交期 <b>第 {s.order.due} 天</b><span>剩余 {Math.max(0,s.order.due-s.day+1)} 个生产日</span></p>
        <p>奖励 <b>✦{s.order.reward}</b><span>{s.warehouse.core>=s.order.cores?'当前库存已足够':'还缺 '+(s.order.cores-s.warehouse.core)+' 枚晶核'}</span></p>
      </div>
      <p data-testid="orders-calendar-status">{calendar.text}</p>
      <p>累计交付 {s.completed} 单 · 累计逾期 {s.failed} 单 · 手动轮班违约损失 ✦{s.order.premium?PREMIUM_ORDER_PENALTY:STANDARD_ORDER_PENALTY} · {s.order.premium?'高额订单已接受':'普通交付'}</p>
      <div className="flex flex-wrap items-center gap-2"><WorkshopLink>前往工坊调整产线</WorkshopLink>
        <Link className={WORLD_LINK_CLASS} href="/warehouse/">去仓库查看材料 ↗</Link></div>
      {choice&&<div className="mw-risk-choice" data-testid="world-premium-offer">
        <strong>高额大宗订单 · 可选</strong>
        <p>本期追加 {PREMIUM_EXTRA_CORES} 枚晶核、成功多赚 ✦{PREMIUM_EXTRA_REWARD}；
        原交期不变，手动轮班违约损失增至 ✦{PREMIUM_ORDER_PENALTY}。一经接受不可撤回。</p>
        <p data-testid="world-premium-forecast" className={choice.premium==='missed'?'mw-risk-high':'mw-risk-safe'}>
          按手动生产日推演：普通{choice.standard==='fulfilled'?'可交付':'可能违约'}；
          大宗{choice.premium==='fulfilled'?'可交付':'可能违约'}。
          {s.patron?.status==='active'&&choice.patronIfPremium==='missed'?'手动结算时同时可能导致月纱委托失败。':''}
        </p>
        <Action world={s} type="premium">接受高额大宗订单</Action>
      </div>}
      <DeliveryGrowth s={s}/>
    </Panel>
    <Panel title="☽ 月纱的特别委托">
      {!p?<p>首次交付普通订单之后，28 岁的魔女商人月纱才会到访。她的订单与普通订单共享真实库存。</p>:
      <>
        <div className="mw-order-facts"><p>目标 <b>{p.cores} 枚</b><span>截止第 {p.due} 天</span></p><p>奖励 <b>✦{p.reward}</b><span>手动违约损失 ✦20</span></p></div>
        <p>当前状态：{({offered:'待接受',active:'进行中',completed:'交付完成',missed:'未能如约交付',expired:'邀请已过期'} as const)[p.status]}</p>
        {forecast&&<p>按手动生产日推演 {forecast.available}/{forecast.required}，{forecast.deficit?'仍缺 '+forecast.deficit+' 枚':'有望如期完成'}。普通订单{forecast.nextNormalOrder==='missed'?'可能逾期':'仍需留意'}。</p>}
        {p.status==='offered'&&<Action world={s} type="accept">接受月纱委托</Action>}
        {p.status==='completed'&&<Link className={WORLD_LINK_CLASS} href="/apartment/?visit=yuesha">拜访月纱 · 继续故事</Link>}
      </>}
    </Panel>
    </div>
  </>;
}
