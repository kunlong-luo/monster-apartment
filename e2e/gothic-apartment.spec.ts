import {test,expect} from '@playwright/test';
import {newWorkshop,buyTownSupply} from '../engine/src/workshop-engine';
import {WORKSHOP_SAVE_LOCK} from '../engine/src/workshop-save-transaction';

const worldKey='monster-apartment:workshop-v2-lab';
const retiredKey='monster-apartment:cozy:v1';

test('apartment and town share one real balance, day and inventory across tabs and reloads',async({page,context})=>{
  const initial={...newWorkshop(),coins:200,warehouse:{core:8}};
  const retired='{"version":1,"coins":999,"retired":true}';
  await page.goto('/apartment/');
  await page.evaluate(({worldKey,retiredKey,initial,retired})=>{
    localStorage.setItem(worldKey,JSON.stringify(initial));
    localStorage.setItem(retiredKey,retired);
  },{worldKey,retiredKey,initial,retired});
  await page.reload();
  await expect(page.getByTestId('ga-coins')).toHaveText('200');
  await expect(page.getByTestId('ga-cores')).toHaveText('8');
  await expect(page.getByTestId('ga-day')).toHaveText(String(initial.day));
  const town=await context.newPage();
  try{
    await town.goto('/town/');
    await expect(town.getByTestId('world-coins')).toHaveText('200');
    await town.getByTestId('town-offer-fiber').getByRole('button',{name:'购买本日货箱'}).click();
    await expect(town.getByTestId('world-coins')).toHaveText('176');
    await expect(page.getByTestId('ga-coins')).toHaveText('176');
    await page.reload();
    await expect(page.getByTestId('ga-coins')).toHaveText('176');
    expect(await page.evaluate(key=>localStorage.getItem(key),retiredKey)).toBe(retired);
  }finally{await town.close();}
});

for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
  test(`two contending town tabs purchase once and mirror the same save at ${viewport.width}px`,async({page,context})=>{
    test.setTimeout(90_000);
    await page.setViewportSize(viewport);
    const initial={...newWorkshop(),coins:200,warehouse:{core:8}};
    const expected=JSON.parse(JSON.stringify(buyTownSupply(initial,'fiber')));
    expect(expected.coins).toBe(176);
    await page.goto('/town/');
    await page.evaluate(({key,initial})=>localStorage.setItem(key,JSON.stringify(initial)),{key:worldKey,initial});
    await page.reload();
    const peer=await context.newPage();
    try{
      await peer.setViewportSize(viewport);
      await peer.goto('/town/');
      for(const tab of [page,peer]){
        await expect(tab.getByTestId('world-coins')).toHaveText('200');
        await expect(tab.getByTestId('town-offer-fiber').getByRole('button',{name:'购买本日货箱'})).toBeEnabled();
      }
      // Hold the real Web Lock long enough for both actual UI actions to queue.
      // No economic outcome is injected: the real reducers settle after release.
      await page.evaluate(lock=>{
        void navigator.locks.request(lock,()=>new Promise<void>(resolve=>{
          window.addEventListener('u10-release-lock',()=>resolve(),{once:true});
        }));
      },WORKSHOP_SAVE_LOCK);
      try{
        await expect.poll(()=>page.evaluate(async lock=>
          (await navigator.locks.query()).held?.filter(entry=>entry.name===lock).length??0,
          WORKSHOP_SAVE_LOCK)).toBe(1);
        await Promise.all([page,peer].map(tab=>tab.getByTestId('town-offer-fiber')
          .getByRole('button',{name:'购买本日货箱'}).click()));
        await expect.poll(()=>page.evaluate(async lock=>
          (await navigator.locks.query()).pending?.filter(entry=>entry.name===lock).length??0,
          WORKSHOP_SAVE_LOCK),{timeout:15_000}).toBeGreaterThanOrEqual(2);
        expect(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)!),worldKey))
          .toEqual(initial);
      }finally{
        await page.evaluate(()=>window.dispatchEvent(new Event('u10-release-lock')));
      }
      for(const tab of [page,peer]){
        await expect(tab.getByTestId('world-coins')).toHaveText('176');
        await expect(tab.getByTestId('market-status')).toContainText('今日交易已完成');
      }
      expect(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)!),worldKey)).toEqual(expected);
      // The backup must match the entire authoritative snapshot, not just day.
      await expect.poll(()=>peer.evaluate(async key=>{
        const db=await new Promise<IDBDatabase>((resolve,reject)=>{
          const request=indexedDB.open('moonwork-local-v1');
          request.onsuccess=()=>resolve(request.result);
          request.onerror=()=>reject(request.error);
        });
        try{
          if(!db.objectStoreNames.contains('saves'))return null;
          return await new Promise<unknown>((resolve,reject)=>{
            const request=db.transaction('saves','readonly').objectStore('saves').get(key);
            request.onsuccess=()=>resolve(request.result?.payload??null);
            request.onerror=()=>reject(request.error);
          });
        }finally{db.close();}
      },worldKey),{timeout:15_000}).toEqual(expected);
      await peer.close();
      await page.reload();
      await expect(page.getByTestId('world-coins')).toHaveText('176');
      expect(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)!),worldKey)).toEqual(expected);
    }finally{
      if(!peer.isClosed())await peer.close();
    }
  });
}

test('a fresh player has four actual character rooms and never creates the retired housing save',async({page})=>{
  await page.setViewportSize({width:1440,height:900});
  await page.goto('/apartment/');
  await expect(page.getByTestId('ga-coins')).toHaveText(String(newWorkshop().coins));
  await expect(page.locator('.ga-door')).toHaveCount(4);
  for(const [index,id,name] of [[0,'yuesha','月纱'],[1,'brook','泉泡'],[2,'fern','青枝'],[3,'cinder','炽角']] as const){
    const door=page.getByTestId('ga-room-'+index);
    await expect(door).toContainText(name);
    await expect(door).toHaveAttribute('href',new RegExp('visit='+id));
  }
  await page.getByTestId('ga-room-0').click();
  await expect(page.getByTestId('yuesha-private-room')).toBeVisible();
  await expect(page.getByTestId('yuesha-living-state')).toContainText('已交付');
  expect(await page.evaluate(key=>localStorage.getItem(key),retiredKey)).toBeNull();
});

test('corrupt legacy housing payload remains exportable without blocking or modifying the shared game',async({page})=>{
  await page.addInitScript(({retiredKey})=>localStorage.setItem(retiredKey,'{broken-legacy'),{retiredKey});
  await page.goto('/apartment/');
  await expect(page.getByTestId('ga-coins')).toHaveText(String(newWorkshop().coins));
  await page.getByRole('button',{name:'公寓日志'}).click();
  const pending=page.waitForEvent('download');
  await page.getByRole('button',{name:'导出旧公寓经营记录'}).click();
  const download=await pending;
  expect(download.suggestedFilename()).toBe('monster-apartment-retired-housing-v1.json');
  expect(await page.evaluate(key=>localStorage.getItem(key),retiredKey)).toBe('{broken-legacy');
});

test('corrupt unified economic record is not replaced or presented as a new balance',async({page})=>{
  await page.addInitScript(({worldKey})=>localStorage.setItem(worldKey,'{broken-workshop'),{worldKey});
  await page.goto('/apartment/');
  await expect(page.getByTestId('ga-coins')).toHaveText('—');
  await expect(page.getByTestId('ga-day')).toHaveText('—');
  await expect(page.getByTestId('ga-cores')).toHaveText('—');
  await expect(page.locator('.ga-story')).toContainText('经营记录暂不可用');
  expect(await page.evaluate(key=>localStorage.getItem(key),worldKey)).toBe('{broken-workshop');
  await page.goto('/');
  await expect(page.getByTestId('lobby-coins')).toHaveText('—');
  await expect(page.getByTestId('lobby-cores')).toHaveText('—');
  await expect(page.getByRole('button',{name:'打开玩家资料'})).toContainText('第 — 天');
  await page.getByRole('button',{name:'打开玩家资料'}).click();
  await expect(page.getByRole('dialog')).toContainText('经营记录暂不可用');
  expect(await page.evaluate(key=>localStorage.getItem(key),worldKey)).toBe('{broken-workshop');
  for(const route of ['/town/','/warehouse/','/orders/','/characters/']){
    await page.goto(route);
    await expect(page.getByTestId('world-coins')).toHaveText('—');
    await expect(page.getByTestId('world-day')).toHaveText('—');
    await expect(page.getByTestId('world-cores')).toHaveText('—');
    expect(await page.evaluate(key=>localStorage.getItem(key),worldKey)).toBe('{broken-workshop');
  }
  await page.goto('/workshop/');
  await expect(page.getByRole('alertdialog',{name:'工坊存档需要处理'})).toBeVisible();
  await expect(page.getByTestId('v2-coins')).toHaveText('—');
  await expect(page.getByTestId('v2-day')).toHaveText('—');
  await expect(page.getByTestId('v2-cores')).toHaveText('—');
  await expect(page.getByTestId('workshop-console')).toHaveCount(0);
  await expect(page.getByTestId('workshop-cinematic-stock-well')).toHaveCount(0);
  await expect(page.getByTestId('workshop-cinematic-stock-garden')).toHaveCount(0);
  await expect(page.getByTestId('v2-deadline')).toHaveCount(0);
  expect(await page.evaluate(key=>localStorage.getItem(key),worldKey)).toBe('{broken-workshop');
});

test('redesigned pages never restore the old scrolling web dashboard',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  for(const route of ['/apartment/','/town/','/orders/','/characters/','/warehouse/']){
    await page.goto(route);
    await expect(page.locator('main').first()).toBeVisible();
    const scroll=await page.evaluate(()=>({
      x:document.documentElement.scrollWidth-innerWidth,
      y:document.documentElement.scrollHeight-innerHeight,
    }));
    expect(scroll.x,route+' horizontal scroll').toBeLessThanOrEqual(1);
    expect(scroll.y,route+' vertical scroll').toBeLessThanOrEqual(1);
  }
});

test('PC Web YueSha room deep links stay in sync with browser history and art-review query',async({page})=>{
  test.setTimeout(90_000);
  await page.setViewportSize({width:1440,height:900});
  await page.goto('/apartment/?visit=yuesha');
  await expect(page.getByTestId('gothic-apartment')).toBeVisible();
  await expect(page.getByTestId('yuesha-private-room')).toBeVisible();
  const dialogue=page.getByRole('dialog',{name:'与月纱交谈'});
  await expect(dialogue).toBeVisible();

  // SSR can expose the room before App Router installs its History API bridge.
  // Wait for real client effects (modal focus and shared world hydration), not
  // an arbitrary delay, before simulating an external history entry.
  await expect(dialogue).toBeFocused();
  await expect(page.getByTestId('ga-coins')).toHaveText(String(newWorkshop().coins));
  await page.evaluate(()=>window.history.pushState(null,'','/apartment/'));
  await expect(page).toHaveURL(/\/apartment\/?$/);
  await expect(page.getByTestId('yuesha-private-room')).toHaveCount(0);
  await expect(dialogue).toHaveCount(0);

  await page.getByRole('button',{name:'与女主人月纱交流'}).click();
  await expect(dialogue).toBeVisible();
  await page.getByTestId('visit-yuesha-room').click();
  await expect(page).toHaveURL(/\/apartment\/?\?visit=yuesha$/);
  await expect(page.getByTestId('yuesha-private-room')).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/\/apartment\/?$/);
  await expect(page.getByTestId('yuesha-private-room')).toHaveCount(0);
  await expect(dialogue).toBeVisible(); // conversation the player opened stays open
  await page.getByRole('button',{name:'关闭月纱对话'}).click();
  await expect(dialogue).toHaveCount(0);

  await page.goto('/apartment/?roomArtReview=1');
  await page.getByRole('button',{name:'与女主人月纱交流'}).click();
  await page.getByTestId('visit-yuesha-room').click();
  await expect.poll(()=>new URL(page.url()).searchParams.get('visit')).toBe('yuesha');
  await expect.poll(()=>new URL(page.url()).searchParams.get('roomArtReview')).toBe('1');
  await expect(page.getByTestId('yuesha-private-room')).toBeVisible();
  await page.getByRole('button',{name:'关闭月纱对话'}).click();
  await expect(page).toHaveURL(/\/apartment\/?\?roomArtReview=1$/);
  await expect(dialogue).toHaveCount(0);
});
