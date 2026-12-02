'use client';
import Link from 'next/link';
import {WORLD_LINK_CLASS} from './world-primitives';
import {R12SceneHeroPainting} from '@/components/game/r12-scene-painting';
import {forecastPatronCommission,forecastOrderChoice,PREMIUM_EXTRA_CORES,PREMIUM_EXTRA_REWARD,PREMIUM_ORDER_PENALTY,STANDARD_ORDER_PENALTY} from '../../../engine/src/workshop-engine';
import type {WorkshopState} from '../../../engine/src/workshop-engine';
import {Panel,Action,WorkshopLink} from './world-primitives';
import {workshopCalendarStatus} from '../../../engine/src/workshop-guidance';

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
    </Panel>
    <Panel title="☽ 月纱的特别委托">
      {!p?<p>首次交付普通订单之后，28 岁的魔女商人月纱才会到访。她的订单与普通订单共享真实库存。</p>:
      <>
        <div className="mw-order-facts"><p>目标 <b>{p.cores} 枚</b><span>截止第 {p.due} 天</span></p><p>奖励 <b>✦{p.reward}</b><span>手动违约损失 ✦20</span></p></div>
        <p>当前状态：{({offered:'待接受',active:'进行中',completed:'交付完成',missed:'未能如约交付',expired:'邀请已过期'} as const)[p.status]}</p>
        {forecast&&<p>按手动生产日推演 {forecast.available}/{forecast.required}，{forecast.deficit?'仍缺 '+forecast.deficit+' 枚':'有望如期完成'}。普通订单{forecast.nextNormalOrder==='missed'?'可能逾期':'仍需留意'}。</p>}
        {p.status==='offered'&&<Action world={s} type="accept">接受月纱委托</Action>}
      </>}
    </Panel>
    </div>
  </>;
}
