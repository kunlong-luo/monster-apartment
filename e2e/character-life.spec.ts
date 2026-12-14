import {test,expect} from '@playwright/test';
import type {Page} from '@playwright/test';
import {WORKSHOP_SAVE_LOCK,parseWorkshopSnapshot} from '../engine/src/workshop-save-transaction';
import {assignWorker,moveMachine,placeMachine,runShift,newWorkshop} from '../engine/src/workshop-engine';
import {decideWorker,inspectCharacterRoom,newCharacterLife,visitCharacter} from '../src/core/character-life';

/** Acquire an actual browser lock before issuing UI actions in both tabs. */
async function holdLifeTestLock(page:Page){
  await page.evaluate(lock=>new Promise<void>((ready,reject)=>{
    void navigator.locks.request(lock,()=>new Promise<void>(release=>{
      window.addEventListener('u10-release-life-test-lock',()=>release(),{once:true});
      ready();
    })).catch(reject);
  }),WORKSHOP_SAVE_LOCK);
}
async function waitForLifeContenders(page:Page){
  await expect.poll(()=>page.evaluate(async lock=>
    (await navigator.locks.query()).pending?.filter(entry=>entry.name===lock).length??0,
    WORKSHOP_SAVE_LOCK),{timeout:15_000}).toBeGreaterThanOrEqual(2);
}
async function releaseLifeTestLock(page:Page){
  await page.evaluate(()=>window.dispatchEvent(new Event('u10-release-life-test-lock')));
}

// A rendered room or animation is not proof that the asynchronous save has
// initialized. Capture the real validated primary, never a null baseline.
async function initializedWorkshopRaw(page:Page){
  const read=()=>page.evaluate(()=>localStorage.getItem('monster-apartment:workshop-v2-lab'));
  await expect.poll(async()=>parseWorkshopSnapshot(await read())).not.toBeNull();
  const raw=await read();
  if(!raw||!parseWorkshopSnapshot(raw))throw Error('Workshop primary is not valid');
  return raw;
}

test('Moonsha private room preserves a meaningful first choice without changing apartment money',async({page})=>{
  await page.goto('/apartment/');
  await page.getByRole('button',{name:'与女主人月纱交流'}).click();
  await expect(page.getByRole('dialog',{name:'与月纱交谈'})).toContainText('累计交付');
  await page.getByTestId('visit-yuesha-room').click();
  await expect(page.getByTestId('yuesha-private-room')).toBeVisible();
  const chamber=page.getByRole('dialog',{name:'与月纱交谈'});
  const bounds=await chamber.boundingBox();
  expect(bounds?.width).toBeGreaterThan(1040);
  await expect(page.getByTestId('room-scene-backdrop')).toHaveAttribute('data-scene-id','yuesha');
  await expect(page.getByTestId('room-scene-backdrop')).toHaveAttribute('data-composition','layered-concept');
  await expect(page.getByTestId('room-scene-backdrop').locator('img')).toHaveAttribute('src',/yuesha\/concept-scene\.svg/);
  await expect(page.getByTestId('room-resident-layer')).toHaveAttribute('data-render-mode','separate');
  await expect(page.getByTestId('room-resident-embedded-yuesha')).toHaveCount(0);
  await expect(page.getByTestId('room-resident-present-yuesha')).toHaveCount(1);
  await page.screenshot({path:'test-results/room-yuesha-desktop.png'});
  await expect(page.getByTestId('life-profile-yuesha')).toContainText('谨慎而机敏');
  const before=await initializedWorkshopRaw(page);
  await page.getByTestId('yuesha-choice-transparent').click();
  await expect(page.getByTestId('yuesha-dialogue')).toContainText('账本摊开');
  expect(await page.evaluate(()=>localStorage.getItem('monster-apartment:workshop-v2-lab'))).toBe(before);
  await expect(page.getByTestId('room-topic-yuesha-contract')).toBeDisabled();
  await expect(page.getByTestId('yuesha-memory-progress')).toContainText('0 / 4');
  await expect(page.getByTestId('yuesha-memory-card-contract')).toBeDisabled();
  await expect(page.getByTestId('room-scene-focus')).toHaveCount(0);
  await page.getByRole('button',{name:'月纹蜡封'}).click();
  await expect(page.getByTestId('room-scene-focus')).toHaveAttribute('data-object-id','seal');
  await expect(page.getByTestId('room-scene-focus')).toHaveAttribute('data-focus-pose','guarded');
  await page.screenshot({path:'test-results/room-yuesha-inspection-desktop.png'});
  await expect(page.getByTestId('scene-discovery')).toContainText('月纹');
  await expect(page.getByTestId('yuesha-hotspot-text')).toContainText('月纹');
  await expect(page.getByTestId('room-resident-reaction')).toContainText('半月印纹');
  await page.getByRole('button',{name:'香料茶杯'}).click();
  await expect(page.getByTestId('room-scene-focus')).toHaveAttribute('data-focus-pose','warm');
  await page.getByRole('button',{name:'旧账簿'}).click();
  await expect(page.getByTestId('yuesha-room-easter-egg')).toContainText('真相');
  await expect(page.getByTestId('yuesha-memory-progress')).toContainText('4 / 4');
  await page.getByTestId('yuesha-memory-card-contract').click();
  await expect(page.getByTestId('yuesha-memory-secret')).toContainText('半月');
  await page.getByTestId('yuesha-memory-card-seal').click();
  await expect(page.getByTestId('room-scene-focus')).toHaveAttribute('data-object-id','seal');
  await expect(page.getByTestId('room-topic-yuesha-contract')).toBeEnabled();
  await page.getByTestId('room-topic-yuesha-contract').click();
  await expect(page.getByTestId('room-topic-response-yuesha')).toContainText('正在场景中演出');
  await expect(page.getByTestId('room-dialogue-theater')).toBeVisible();
  await page.getByTestId('room-theater-skip').click();
  await expect(page.getByTestId('room-theater-line')).toContainText('见证人');
  // R12.30: the room URL is the source of truth. Refresh restores the
  // private room directly; the conversation trigger behind it is blocked
  // intentionally by the modal, not a usable next step.
  await expect.poll(()=>new URL(page.url()).searchParams.get('visit')).toBe('yuesha');
  const loreBeforeReload=await page.evaluate(()=>localStorage.getItem('monster-apartment:character-life:v1'));
  expect(loreBeforeReload).not.toBeNull();
  await page.reload();
  await expect(page.getByTestId('yuesha-private-room')).toBeVisible();
  await expect(chamber).toBeVisible();
  await expect.poll(()=>new URL(page.url()).searchParams.get('visit')).toBe('yuesha');
  await expect(page.getByTestId('yuesha-dialogue')).toContainText('账本摊开');
  await expect(page.getByTestId('yuesha-choice-careful')).toHaveCount(0);
  await expect(page.getByTestId('yuesha-memory-progress')).toContainText('4 / 4');

  // Actually leave the room before using the in-world conversation trigger.
  // This exercises real modal dismissal, not force-clicking through it.
  await chamber.getByRole('button',{name:'关闭月纱对话'}).click();
  await expect(chamber).toHaveCount(0);
  await expect.poll(()=>new URL(page.url()).searchParams.has('visit')).toBe(false);
  await page.getByRole('button',{name:'与女主人月纱交流'}).click();
  await page.getByTestId('visit-yuesha-room').click();
  await expect(page.getByTestId('yuesha-private-room')).toBeVisible();
  await expect(page.getByTestId('yuesha-dialogue')).toContainText('账本摊开');
  await expect(page.getByTestId('yuesha-choice-careful')).toHaveCount(0);
  await expect(page.getByTestId('yuesha-memory-progress')).toContainText('4 / 4');
  // Check the saved decision/observations rather than byte equality: visits
  // may legitimately update other lore metadata on entering the room.
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('monster-apartment:character-life:v1')||'{}'));
  expect(saved.visited).toEqual(['yuesha']);
  expect(saved.decisions['yuesha-first-visit']).toBe('transparent');
});

test('character gallery can open the same room; corrupt lore save is not silently overwritten',async({page})=>{
  await page.goto('/characters/');
  await page.getByRole('button',{name:/选择泉泡/}).click();
  await page.getByRole('tab',{name:'详情'}).click();
  await expect(page.getByTestId('life-profile-brook')).toBeVisible();
  await page.getByTestId('life-expand-brook').click();
  await expect(page.getByTestId('life-profile-brook')).toContainText('耐力');
  await page.getByRole('button',{name:/选择月纱 · 神话/}).click();
  await page.getByRole('link',{name:'进入房间'}).click();
  await expect(page.getByTestId('yuesha-private-room')).toBeVisible();
  await page.goto('/apartment/');
  await page.evaluate(()=>localStorage.setItem('monster-apartment:character-life:v1','{damaged'));
  await page.reload();
  await page.getByRole('button',{name:'与女主人月纱交流'}).click();
  await page.getByTestId('visit-yuesha-room').click();
  await expect(page.getByTestId('character-life-error')).toContainText('存档损坏');
  expect(await page.evaluate(()=>localStorage.getItem('monster-apartment:character-life:v1'))).toBe('{damaged');
});

test('Brook, Fern and Cinder have unique rooms and persisted personal choices',async({page})=>{
  await page.goto('/characters/');
  for(const person of [
    {id:'brook',name:'泉泡',objects:['toolbox','gauge'],secret:'扳手'},
    {id:'fern',name:'青枝',objects:['herbarium','moonflower'],secret:'水脉图'},
    {id:'cinder',name:'炽角',objects:['hammer','blueprint'],secret:'旧熔炉'},
  ] as const){
    await page.getByTestId('visit-worker-room-'+person.id).click();
    const dialog=page.getByRole('dialog',{name:'拜访'+person.name+'的房间'});
    await expect(dialog).toBeVisible();
    await expect(page.getByTestId('worker-private-room-'+person.id)).toContainText(person.name);
    await expect(page.getByTestId('room-scene-backdrop')).toHaveAttribute('data-composition','layered-concept');
    await expect(page.getByTestId('room-resident-layer')).toHaveAttribute('data-render-mode','separate');
    await page.screenshot({path:'test-results/room-'+person.id+'-desktop.png'});
    await dialog.getByTestId('scene-object-'+person.objects[0]).click();
    await expect(page.getByTestId('room-scene-focus')).toHaveAttribute('data-object-id',person.objects[0]);
    await dialog.getByTestId('scene-object-'+person.objects[1]).click();
    await expect(page.getByTestId('worker-room-secret-'+person.id)).toContainText(person.secret);
    await page.getByTestId('worker-room-choice-'+person.id+'-care').click();
    await expect(page.getByTestId('worker-room-choice-'+person.id+'-practice')).toHaveCount(0);
    await dialog.getByRole('button',{name:'离开'+person.name+'的房间'}).click();
    await expect(dialog).toHaveCount(0);
  }
  await page.reload();
  await page.getByTestId('visit-worker-room-brook').click();
  await expect(page.getByTestId('worker-room-dialogue-brook')).toContainText('先坐一会儿');
  await expect(page.getByTestId('worker-room-secret-brook')).toContainText('扳手');
  const stored=await page.evaluate(()=>JSON.parse(localStorage.getItem('monster-apartment:character-life:v1')||'{}'));
  expect(stored.visited).toEqual(['brook','fern','cinder']);
  expect(stored.workerDecisions).toEqual({brook:'care',fern:'care',cinder:'care'});
  expect(stored.observations.brook).toEqual(['toolbox','gauge']);
});

test('assigned worker is not duplicated in their private room',async({page})=>{
  const world=assignWorker(newWorkshop(),'brook',5);
  await page.addInitScript(seed=>{
    if(!localStorage.getItem('monster-apartment:workshop-v2-lab'))
      localStorage.setItem('monster-apartment:workshop-v2-lab',seed);
  },JSON.stringify(world));
  await page.goto('/characters/');
  await expect(page.getByTestId('worker-card-brook')).toBeVisible();
  await page.getByTestId('visit-worker-room-brook').click();
  await expect(page.getByTestId('room-resident-away-brook')).toBeVisible();
  await expect(page.getByTestId('room-resident-present-brook')).toHaveCount(0);
  await expect(page.getByTestId('worker-room-choice-brook-care')).toHaveCount(0);
  await page.getByTestId('room-scenic-toggle').click();
  await expect(page.getByTestId('room-scene-backdrop')).toHaveAttribute('data-scenic-art','true');
  await expect(page.getByTestId('room-resident-away-brook')).toBeVisible();
  await expect(page.getByTestId('room-resident-present-brook')).toHaveCount(0);
  await page.getByTestId('room-scenic-toggle').click();
  await page.getByRole('button',{name:'空掉的工具挂钩'}).click();
  await expect(page.getByTestId('scene-discovery')).toContainText('扳手');
});


test('cinematic conversation auto-advances, can skip, and never rewrites lore decisions',async({page})=>{
  await page.goto('/apartment/');
  await page.getByRole('button',{name:'与女主人月纱交流'}).click();
  await page.getByTestId('visit-yuesha-room').click();
  await expect(page.getByTestId('room-resident-layer')).toHaveAttribute('data-pose','idle');
  await page.getByTestId('scene-object-tea').click();
  await expect(page.getByTestId('room-resident-layer')).toHaveAttribute('data-pose','warm');
  // Pose changes immediately; the inspection is queued behind the shared lock.
  // Wait for the actual persisted visit AND observation before replaying it.
  const readLore=()=>page.evaluate(()=>localStorage.getItem('monster-apartment:character-life:v1'));
  await expect.poll(async()=>JSON.parse(await readLore()||'{}')).toMatchObject({
    visited:['yuesha'],observations:{yuesha:['tea']},decisions:{},
  });
  const before=await readLore();
  expect(before).not.toBeNull();
  await page.getByTestId('room-topic-yuesha-tea').click();
  await expect(page.getByTestId('room-dialogue-theater')).toBeVisible();
  await expect(page.getByTestId('room-theater-line')).toContainText('桂皮');
  await expect(page.getByTestId('room-dialogue-theater')).toHaveAttribute('data-state','playing');
  await page.getByTestId('room-theater-skip').click();
  await expect(page.getByTestId('room-dialogue-theater')).toHaveAttribute('data-state','finished');
  await expect(page.getByTestId('room-theater-line')).toContainText('人也是');
  await page.getByTestId('room-theater-close').click();
  await expect(page.getByTestId('room-dialogue-theater')).toHaveCount(0);
  await expect(page.getByTestId('room-resident-layer')).toHaveAttribute('data-pose','idle');
  expect(await page.evaluate(()=>localStorage.getItem('monster-apartment:character-life:v1'))).toBe(before);
});

test('reduced-motion setting presents complete conversation immediately',async({page})=>{
  await page.goto('/apartment/');
  await page.evaluate(()=>localStorage.setItem('monster-apartment:gothic-motion-reduced','1'));
  await page.reload();
  await page.getByRole('button',{name:'与女主人月纱交流'}).click();
  await page.getByTestId('visit-yuesha-room').click();
  await page.getByTestId('room-topic-yuesha-moon').click();
  await expect(page.getByTestId('room-dialogue-theater')).toHaveAttribute('data-state','finished');
  await expect(page.getByTestId('room-theater-skip')).toHaveCount(0);
  await expect(page.getByTestId('room-theater-line')).toContainText('今晚');
  await page.getByTestId('room-theater-close').click();
});

for(const viewport of [{width:1440,height:900},{width:390,height:844}]){

  test(`competing first choices preserve lore and report failed writes at ${viewport.width}px`,async({page,context})=>{
    test.setTimeout(90_000);
    const loreKey='monster-apartment:character-life:v1';
    const worldKey='monster-apartment:workshop-v2-lab';
    await page.setViewportSize(viewport);
    await page.goto('/apartment/?visit=yuesha');
    await expect(page.getByTestId('yuesha-private-room')).toBeVisible();
    await expect.poll(()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)||'{}').visited,loreKey))
      .toEqual(['yuesha']);
    const before=await page.evaluate(key=>localStorage.getItem(key),loreKey);
    const worldBefore=await initializedWorkshopRaw(page);
    const initialized=parseWorkshopSnapshot(worldBefore);
    expect(initialized?.deviceEpoch).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(initialized).toEqual({...newWorkshop(),deviceEpoch:initialized?.deviceEpoch});
    await page.evaluate(key=>{
      const set=Storage.prototype.setItem;
      Storage.prototype.setItem=function(name,value){
        if(name===key)throw new DOMException('Test write failure','QuotaExceededError');
        set.call(this,name,value);
      };
    },loreKey);
    await page.getByTestId('yuesha-choice-transparent').click();
    await expect(page.getByText('人物档案无法写入，原存档未被覆盖。')).toBeVisible();
    expect(await page.evaluate(key=>localStorage.getItem(key),loreKey)).toBe(before);
    await page.reload();
    const peer=await context.newPage();
    try{
      await peer.setViewportSize(viewport);
      await peer.goto('/apartment/?visit=yuesha');
      for(const tab of [page,peer]){
        await expect(tab.getByTestId('yuesha-choice-transparent')).toBeEnabled();
        await expect(tab.getByTestId('yuesha-choice-careful')).toBeEnabled();
      }
      await holdLifeTestLock(page);
      try{
        await Promise.all([page.getByTestId('yuesha-choice-transparent').click(),
          peer.getByTestId('yuesha-choice-careful').click()]);
        await waitForLifeContenders(page);
        expect(await page.evaluate(key=>localStorage.getItem(key),loreKey)).toBe(before);
      }finally{await releaseLifeTestLock(page);}
      for(const tab of [page,peer]){
        await expect(tab.getByTestId('yuesha-choice-transparent')).toHaveCount(0);
        await expect(tab.getByTestId('yuesha-choice-careful')).toHaveCount(0);
      }
      const stored=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)!),loreKey);
      expect(stored.visited).toEqual(['yuesha']);
      expect(Object.keys(stored.decisions)).toEqual(['yuesha-first-visit']);
      expect(['transparent','careful']).toContain(stored.decisions['yuesha-first-visit']);
      const winner=stored.decisions['yuesha-first-visit']==='transparent'?'透明公开优先':'稳健交付优先';
      for(const tab of [page,peer])await expect(tab.getByText('已记录的观点：'+winner,{exact:false})).toBeVisible();
      // Distinct investigations must both survive, including in the other tab.
      await holdLifeTestLock(page);
      try{
        await Promise.all([page.getByTestId('scene-object-seal').click(),(async()=>{
          const tea=peer.getByTestId('scene-object-tea');
          if(!await tea.isVisible())await peer.getByTestId('room-offscreen-toggle').click();
          await tea.click();
        })()]);
        await waitForLifeContenders(page);
      }finally{await releaseLifeTestLock(page);}
      await expect.poll(()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)!).observations?.yuesha?.slice().sort(),loreKey))
        .toEqual(['seal','tea']);
      for(const tab of [page,peer])await expect(tab.getByTestId('yuesha-memory-progress')).toContainText('2 / 4');
      expect(await page.evaluate(key=>localStorage.getItem(key),worldKey)).toBe(worldBefore);
      await peer.close();
      await page.reload();
      await expect(page.getByTestId('yuesha-memory-progress')).toContainText('2 / 4');
      await expect(page.getByText('已记录的观点：'+winner,{exact:false})).toBeVisible();
    }finally{if(!peer.isClosed())await peer.close();}
  });

test(`real UI delivery unlocks worker story and summon reward once at ${viewport.width}px`,async({page,context})=>{
  test.setTimeout(120_000);
  await page.setViewportSize(viewport);
  let world=moveMachine(newWorkshop(),7,6);
  world=placeMachine(world,7,'kiln');
  world=assignWorker(world,'brook',5);
  world=assignWorker(world,'fern',6);
  world=assignWorker(world,'cinder',7);
  for(let i=0;i<4;i++)world=runShift(world);
  expect(world.day).toBe(5);
  expect(world.completed).toBe(0);

  let lore=decideWorker(visitCharacter(newCharacterLife(),'brook'),'brook','practice');
  lore=inspectCharacterRoom(lore,'brook','toolbox');
  lore=inspectCharacterRoom(lore,'brook','gauge');
  await page.addInitScript(({workshop,character})=>{
    if(!localStorage.getItem('monster-apartment:workshop-v2-lab'))
      localStorage.setItem('monster-apartment:workshop-v2-lab',workshop);
    if(!localStorage.getItem('monster-apartment:character-life:v1'))
      localStorage.setItem('monster-apartment:character-life:v1',character);
  },{workshop:JSON.stringify(world),character:JSON.stringify(lore)});
  const key='monster-apartment:workshop-v2-lab';
  const raw=()=>page.evaluate(key=>localStorage.getItem(key),key);
  await page.goto('/characters/?visit=brook');
  await expect(page.getByTestId('worker-story-progress-brook')).toContainText('0 / 2');
  await expect(page.getByTestId('worker-story-hint-brook')).toContainText('真实完成 1 单');
  await expect(page.getByTestId('worker-story-collect-brook')).toHaveCount(0);
  await page.goto('/characters/#summon-screen');
  await expect(page.getByTestId('collection-tickets')).toHaveText('4');
  const initialReward=await page.evaluate(()=>localStorage.getItem('monster-apartment:gacha-v2'));
  expect(initialReward).not.toBeNull();
  await page.goto('/workshop/');
  await expect(page.getByTestId('v2-stage').locator('canvas')).toBeVisible({timeout:25_000});
  await expect(page.getByTestId('v2-day')).toHaveText('5');
  const before=await raw();
  await page.evaluate(key=>{
    const set=Storage.prototype.setItem;
    Storage.prototype.setItem=function(name,value){
      if(name===key){
        document.documentElement.dataset.u09WriteRejected='true';
        throw new DOMException('Test storage failure','QuotaExceededError');
      }
      set.call(this,name,value);
    };
  },key);
  await page.getByTestId('v2-shift').click();
  await expect(page.locator('html')).toHaveAttribute('data-u09-write-rejected','true');
  expect(await raw()).toBe(before);
  await expect(page.getByTestId('v2-day')).toHaveText('5');
  await page.goto('/characters/#summon-screen');
  await expect(page.getByTestId('collection-tickets')).toHaveText('4');
  expect(await page.evaluate(()=>localStorage.getItem('monster-apartment:gacha-v2'))).toBe(initialReward);
  await page.goto('/characters/?visit=brook');
  await expect(page.getByTestId('worker-story-hint-brook')).toContainText('真实完成 1 单');
  await expect(page.getByTestId('worker-story-collect-brook')).toHaveCount(0);
  await page.goto('/workshop/');
  await expect(page.getByTestId('v2-stage').locator('canvas')).toBeVisible({timeout:25_000});
  await page.getByTestId('v2-shift').click();
  await expect(page.getByTestId('v2-day')).toHaveText('6');
  await expect(page.getByTestId('v2-completed')).toHaveText('1');
  const delivered=await raw();
  expect(JSON.parse(delivered!)).toEqual(runShift(world));
  await page.goto('/orders/');
  const rewardButton=page.getByTestId('delivery-growth-claim');
  await expect(page.getByTestId('delivery-growth-tickets')).toContainText('待领取 1 张');
  await expect(page.getByTestId('delivery-growth-stories')).toContainText('泉泡 0/2 幕（可收录）');
  await expect(page.getByTestId('delivery-growth-room')).toHaveAttribute('href',/\/characters\/?\?visit=brook$/);
  // Reject only the actual reward write; the delivered workshop is unchanged.
  await page.evaluate(()=>{
    const set=Storage.prototype.setItem;
    Storage.prototype.setItem=function(name,value){
      if(name==='monster-apartment:gacha-v2')throw new DOMException('Test reward failure','QuotaExceededError');
      set.call(this,name,value);
    };
  });
  await rewardButton.click();
  await expect(page.getByTestId('delivery-growth-notice')).toContainText('领取未完成');
  expect(await page.evaluate(()=>localStorage.getItem('monster-apartment:gacha-v2'))).toBe(initialReward);
  expect(await raw()).toBe(delivered);
  await page.reload();
  await expect(rewardButton).toBeEnabled();
  const rewardPeer=await context.newPage();
  try{
    await rewardPeer.setViewportSize(viewport);
    await rewardPeer.goto('/orders/');
    await expect(rewardPeer.getByTestId('delivery-growth-claim')).toBeEnabled();
    await holdLifeTestLock(page);
    try{
      await Promise.all([page,rewardPeer].map(tab=>tab.getByTestId('delivery-growth-claim').click()));
      await waitForLifeContenders(page);
      expect(await page.evaluate(()=>localStorage.getItem('monster-apartment:gacha-v2'))).toBe(initialReward);
    }finally{await releaseLifeTestLock(page);}
    await expect(page.getByTestId('delivery-growth-tickets')).toContainText('待领取 0 张');
    await expect(rewardPeer.getByTestId('delivery-growth-tickets')).toContainText('待领取 0 张');
    await expect(rewardButton).toBeDisabled();
    expect(await raw()).toBe(delivered);
  }finally{await rewardPeer.close();}
  await page.getByTestId('delivery-growth-notice').scrollIntoViewIfNeeded();
  await page.screenshot({path:`test-results/i07-delivery-growth-${viewport.width}.png`,animations:'disabled'});
  // Use the real new navigation link, not a direct URL fixture.
  await page.getByTestId('delivery-growth-room').click();
  await expect(page).toHaveURL(/\/characters\/?\?visit=brook$/);
  await expect(page.getByTestId('worker-private-room-brook')).toBeVisible();
  await expect(page.getByTestId('worker-story-collect-brook')).toBeVisible();
  await page.goto('/characters/#summon-screen');
  await expect(page.getByTestId('collection-tickets')).toHaveText('5');
  const rewarded=await page.evaluate(()=>localStorage.getItem('monster-apartment:gacha-v2'));
  expect(JSON.parse(rewarded!).claimedProgressRewards).toEqual([2]);
  await page.reload();
  await expect(page.getByTestId('collection-tickets')).toHaveText('5');
  expect(await page.evaluate(()=>localStorage.getItem('monster-apartment:gacha-v2'))).toBe(rewarded);
  await page.goto('/characters/?visit=brook');
  await expect(page.getByTestId('room-resident-away-brook')).toBeVisible();
  await expect(page.getByTestId('worker-story-progress-brook')).toContainText('0 / 2');
  await expect(page.getByTestId('worker-story-collect-brook')).toBeVisible();
  const storyPeer=await context.newPage();
  try{
    await storyPeer.setViewportSize(viewport);
    await storyPeer.goto('/characters/?visit=brook');
    await expect(storyPeer.getByTestId('worker-story-collect-brook')).toBeVisible();
    await holdLifeTestLock(page);
    try{
      await Promise.all([page,storyPeer].map(tab=>tab.getByTestId('worker-story-collect-brook').click()));
      await waitForLifeContenders(page);
      expect(await raw()).toBe(delivered);
    }finally{await releaseLifeTestLock(page);}
    await expect(storyPeer.getByTestId('worker-story-progress-brook')).toContainText('1 / 2');
    await expect(page.getByTestId('worker-story-progress-brook')).toContainText('1 / 2');
  }finally{await storyPeer.close();}
  // The winning tab opens its memory; explicitly expand in the other tab.
  const memory=page.getByTestId('worker-story-memory-brook');
  await expect(memory).toBeVisible();
  if(!(await memory.evaluate(el=>(el as HTMLDetailsElement).open)))
    await memory.locator('summary').click();
  await expect(page.getByTestId('worker-story-memory-brook')).toContainText('夜铃后的回声');
  const stored=await page.evaluate(()=>({
    workshop:localStorage.getItem('monster-apartment:workshop-v2-lab'),
    lore:JSON.parse(localStorage.getItem('monster-apartment:character-life:v1')||'{}'),
  }));
  expect(stored.workshop).toBe(delivered);
  expect(stored.lore.workerChapters).toEqual({brook:1});
  await page.reload();
  // Since R12.26 the private suite is a canonical deep link. Reloading
  // /characters/?visit=brook restores Brook's room automatically; a second
  // click would target the obscured gallery behind the already-open modal.
  await expect(page).toHaveURL(/\/characters\/?\?visit=brook$/);
  await expect(page.getByTestId('worker-private-room-brook')).toBeVisible();
  await expect(page.getByTestId('worker-story-progress-brook')).toContainText('1 / 2');
  await expect(page.getByTestId('worker-story-memory-brook')).toBeVisible();
  await expect(page.getByTestId('worker-story-collect-brook')).toHaveCount(0);
});
}
