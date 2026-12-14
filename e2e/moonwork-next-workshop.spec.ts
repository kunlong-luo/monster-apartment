import {test,expect,type Page,type BrowserContext,type Locator} from '@playwright/test';
import {readFile} from 'node:fs/promises';
import {navigateScene,expectSceneNavigation} from './helpers/scene-navigation';
import {newWorkshop,resetWorkshop,runShift,upgradeMachine,salvageMachine,moveMachine,assignWorker,buyTownSupply,placeMachine,type WorkshopState} from '../engine/src/workshop-engine';
import {startWorkshopAuto,setWorkshopAutoDelivery,pauseWorkshopAuto,simulateWorkshopAutoUntil,AUTO_CONTRACT_DAY_MS} from '../engine/src/workshop-auto-production';
import {WORKSHOP_SAVE_LOCK,WORKSHOP_SAVE_KEY} from '../engine/src/workshop-save-transaction';

/** PC now opens in the cinematic scene. Old engine tests deliberately opt
 * into the unchanged, precise 15-plot input surface before tapping canvas. */
async function openPreciseGrid(page:Page){
  const grid=page.getByTestId('workshop-view-grid');
  if(await grid.isVisible())await grid.click();
}


test('automatic production runs from saved machines without advancing contract days',async({page})=>{
  test.setTimeout(90000);
  await page.goto('/workshop/');
  await expect(page.getByTestId('v2-stage').locator('canvas')).toBeVisible({timeout:25000});
  const toggle=page.getByTestId('workshop-auto-toggle');
  await expect(toggle).toBeVisible();
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-pressed','true');
  await expect(page.getByTestId('v2-shift')).toBeDisabled();
  await expect(page.getByTestId('workshop-auto-status')).toContainText('30 秒');
  const baseline=await page.evaluate(()=>{
    const s=JSON.parse(localStorage.getItem('monster-apartment:workshop-v2-lab')!);
    return {day:s.day,coins:s.coins,due:s.order.due,
      water:s.tiles[5].stored,auto:s.auto};
  });
  expect(baseline.auto.enabled).toBe(true);
  // Force a due physical cycle while leaving the real clock and economy
  // untouched: this tests the browser-side scheduler, not fake UI numbers.
  await page.evaluate(()=>{
    const key='monster-apartment:workshop-v2-lab';
    const s=JSON.parse(localStorage.getItem(key)!);
    const now=Date.now();
    s.auto.nextDue[5]=now-1000;
    s.auto.lastSimulatedAt=now-31000;
    localStorage.setItem(key,JSON.stringify(s));
    window.dispatchEvent(new Event('moonwork:v2-update'));
  });
  await expect.poll(()=>page.evaluate(()=>{
    const s=JSON.parse(localStorage.getItem('monster-apartment:workshop-v2-lab')!);
    return s.tiles[5].stored;
  }),{timeout:12000}).toBeGreaterThan(baseline.water);
  const settled=await page.evaluate(()=>{
    const s=JSON.parse(localStorage.getItem('monster-apartment:workshop-v2-lab')!);
    return {day:s.day,coins:s.coins,due:s.order.due,produced:s.auto.produced};
  });
  expect(settled.day).toBe(baseline.day);
  expect(settled.coins).toBe(baseline.coins);
  expect(settled.due).toBe(baseline.due);
  expect(settled.produced.water).toBeGreaterThan(0);
  await page.screenshot({path:'test-results/desktop-workshop-realtime-v1.png',animations:'disabled'});
  await navigateScene(page,'/town/');
  await expect(page).toHaveURL(/\/town\/?$/);
  await page.goto('/workshop/');
  await expect(page.getByTestId('workshop-auto-toggle')).toHaveAttribute('aria-pressed','true');
  await page.getByTestId('workshop-auto-toggle').click();
  await expect(page.getByTestId('workshop-auto-toggle')).toHaveAttribute('aria-pressed','false');
  await expect(page.getByTestId('v2-shift')).toBeEnabled();
  const paused=await page.evaluate(()=>{
    const s=JSON.parse(localStorage.getItem('monster-apartment:workshop-v2-lab')!);
    return {day:s.day,auto:s.auto.enabled};
  });
  expect(paused).toEqual({day:baseline.day,auto:false});
});

test('automatic contract calendar does not replay retained manual production effects',async({page})=>{
  test.setTimeout(90_000);
  await page.setViewportSize({width:1440,height:900});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/workshop/');
  const stage=page.getByTestId('v2-stage');
  await expect(stage.locator('canvas')).toBeVisible({timeout:25_000});
  await expect(page.getByTestId('v2-day')).toHaveText('1');
  const announcement=page.getByTestId('workshop-cinematic-shift-announcement');
  await expect(announcement).toBeAttached();
  await page.getByTestId('v2-shift').click();
  await expect(page.getByTestId('v2-day')).toHaveText('2');
  await expect(announcement).toContainText('第1日生产完成');
  const key='monster-apartment:workshop-v2-lab';
  const previous=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)!).last,key);
  expect(previous).not.toBeNull();
  const auto=page.getByTestId('workshop-auto-toggle');
  await auto.click();
  await expect(auto).toHaveAttribute('aria-pressed','true');
  const contract=page.getByTestId('workshop-auto-contract-toggle');
  await contract.click();
  await expect(contract).toHaveAttribute('aria-pressed','true');
  const tick=()=>page.evaluate(key=>{
    const s=JSON.parse(localStorage.getItem(key)!);
    const now=Date.now();
    s.auto.lastSimulatedAt=now-2000;
    s.auto.nextContractAt=now-1000;
    localStorage.setItem(key,JSON.stringify(s));
    window.dispatchEvent(new Event('moonwork:v2-update'));
  },key);
  await tick();
  await expect(page.getByTestId('v2-day')).toHaveText('3',{timeout:15_000});
  await expect(announcement).toBeEmpty();
  await expect(page.getByTestId('workshop-shift-output-well')).toHaveCount(0);
  await expect(stage).toHaveAttribute('data-device-phase-events','');
  await openPreciseGrid(page);
  await tick();
  await expect(page.getByTestId('v2-day')).toHaveText('4',{timeout:15_000});
  await expect(stage).toHaveAttribute('data-device-phase-events','');
  expect(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)!).last,key)).toEqual(previous);
});

test('Next-owned PixiJS workshop survives SPA navigation and keeps one save',async({page})=>{
  test.setTimeout(90_000);
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('/workshop/');
  const stage=page.getByTestId('v2-stage');
  await expect(stage.locator('canvas')).toBeVisible({timeout:25_000});
  await expect(stage).toHaveAttribute('data-renderer','pixi-webgl-bitmap');
  await expect(stage).toHaveAttribute('data-backdrop-source','world-hall-2k');
  await expect(stage).toHaveAttribute('data-foundation-tiles','15');
  await expect(page.getByTestId('v2-day')).toHaveCount(1);
  await expect(page.getByTestId('v2-coins')).toHaveCount(1);
  await expect(page.getByTestId('v2-internal-day')).toHaveCount(0);
  await expect(page.getByTestId('v2-internal-coins')).toHaveCount(0);
  await expect(page.getByTestId('v2-day')).toHaveText('1');
  await expect(page.getByTestId('v2-world-nav')).toHaveCount(0);
  await expect(page.getByTestId('v2-status')).toBeVisible();
  await expect(page.getByTestId('workshop-react-hud')).toBeVisible();
  await expect(page.locator('#root .game-world-nav')).toHaveCount(0);
  await expect(page.getByTestId('v2-coins')).toHaveText('100');
  await expect(page.getByTestId('v2-scene-menu')).toHaveCount(0);
  await expect(page.getByTestId('scene-navigation-toggle')).toBeVisible();
  await expectSceneNavigation(page,'/workshop/');
  await page.getByTestId('v2-shift').click();
  await expect(page.getByTestId('v2-day')).toHaveText('2');
  await navigateScene(page,'/town/');
  await expect(page).toHaveURL(/\/town\/?$/,{timeout:15_000});
  await expect(page.getByTestId('world-day')).toHaveText('2');
  await navigateScene(page,'/workshop/');
  await expect(page).toHaveURL(/\/workshop\/?$/);
  await expect(page.getByTestId('v2-day')).toHaveText('2');
  await expect(page.getByTestId('v2-stage').locator('canvas')).toHaveCount(1);
  await expect(page.getByTestId('v2-stage')).toHaveAttribute('data-machine-art','all-painted-machine-reviews');
  await navigateScene(page,'/town/');
  await expect(page.getByTestId('world-day')).toHaveText('2');
  expect(errors).toEqual([]);
});

test('Next workshop remains playable on a 390px phone viewport',async({page})=>{
  test.setTimeout(90_000);
  await page.setViewportSize({width:390,height:844});
  await page.goto('/workshop/');
  await expect(page.getByTestId('v2-stage').locator('canvas')).toBeVisible({timeout:25_000});
  await expect(page.getByTestId('v2-world-nav')).toHaveCount(0);
  await expect(page.getByTestId('scene-navigation-toggle')).toBeVisible();
  await page.getByTestId('console-tab-equipment').click();
  await expect(page.getByTestId('v2-build-well')).toBeVisible();
  await page.getByTestId('console-tab-roster').click();
  await expect(page.getByTestId('v2-worker-fern')).toBeVisible();
  await expect(page.getByTestId('v2-shift')).toBeVisible();
  await page.getByTestId('console-tab-logs').click();
  await expect(page.getByTestId('v2-shift')).toBeVisible();
  await page.getByTestId('v2-shift').click();
  await expect(page.getByTestId('v2-day')).toHaveText('2');
  await navigateScene(page,'/town/');
  await expect(page.getByTestId('world-day')).toHaveText('2',{timeout:15_000});
});


test('workshop portal switches to actual contract and stock pages without losing progress',async({page})=>{
  test.setTimeout(90_000);
  await page.goto('/workshop/');
  await expect(page.getByTestId('v2-stage').locator('canvas')).toBeVisible({timeout:25_000});
  await page.getByTestId('v2-shift').click();
  await expect(page.getByTestId('v2-day')).toHaveText('2');
  await navigateScene(page,'/orders/');
  await expect(page).toHaveURL(/\/orders\/?$/);
  await expect(page.getByTestId('world-day')).toHaveText('2');
  await navigateScene(page,'/workshop/');
  await expect(page.getByTestId('v2-day')).toHaveText('2');
  await navigateScene(page,'/warehouse/');
  await expect(page).toHaveURL(/\/warehouse\/?$/);
  await expect(page.getByTestId('world-day')).toHaveText('2');
});


test('untouched first factory is immediately accessible across all scenes',async({page})=>{
  test.setTimeout(90_000);
  await page.goto('/workshop/');
  await expect(page.getByTestId('v2-stage').locator('canvas')).toBeVisible({timeout:25_000});
  await expect.poll(()=>page.evaluate(()=>Boolean(localStorage.getItem(
    'monster-apartment:workshop-v2-lab')))).toBe(true);
  await navigateScene(page,'/characters/');
  await expect(page).toHaveURL(/\/characters\/?$/,{timeout:20_000});
  await expect(page.getByTestId('painted-worker-gallery')).toBeVisible({timeout:25_000});
  await navigateScene(page,'/orders/');
  await expect(page.getByRole('heading',{name:'◇ 正式委托',exact:true})).toBeVisible();
  await navigateScene(page,'/warehouse/');
  await expect(page.getByText('当前真实库存')).toBeVisible();
});

test('Next workshop uses React-owned worker and machine controls with the original Pixi engine',async({page})=>{
  test.setTimeout(90000);
  await page.goto('/workshop/');
  const stage=page.getByTestId('v2-stage');
  const canvas=stage.locator('canvas');
  await expect(canvas).toBeVisible({timeout:25000});
  await expect(page.locator('#root')).toHaveAttribute('data-react-controls','true');
  // Scenic HUD intentionally hides the three management columns on desktop.
  // Explicitly open the contextual scheduler before selecting a worker.
  if(await page.getByTestId('workshop-stage-layout-toggle').isVisible())
    await page.getByTestId('workshop-stage-layout-toggle').click();
  const worker=page.getByTestId('v2-worker-brook');
  await expect(worker).toBeVisible();
  await worker.click();
  await expect(worker).toHaveAttribute('aria-pressed','true');
  await expect(page.getByTestId('v2-status')).toContainText('选择一台机器');
  const kiln=page.getByTestId('v2-build-kiln');
  await kiln.click();
  await expect(kiln).toHaveAttribute('aria-pressed','true');
  await expect(worker).toHaveAttribute('aria-pressed','false');
  const box=await canvas.boundingBox();
  expect(box).not.toBeNull();
  // Empty plot 07 (index 6) on the original 1050x645 Pixi stage.
  await openPreciseGrid(page);
  await canvas.click({position:{
    x:(131+160+73)/1050*box!.width,
    y:(104+160+73)/645*box!.height
  }});
  await expect(page.getByTestId('v2-coins')).toHaveText('62');
  await expect(kiln).toHaveAttribute('aria-pressed','false');
  await expect.poll(()=>page.evaluate(()=>{
    const raw=localStorage.getItem('monster-apartment:workshop-v2-lab');
    return raw?JSON.parse(raw).tiles[6]?.craft:null;
  })).toBe('kiln');
  await navigateScene(page,'/orders/');
  await expect(page.getByTestId('world-coins')).toHaveText('62');
});

test('workshop reset keeps the save when cancelled and only resets after confirmation', async ({page}) => {
  test.setTimeout(90_000);
  await page.goto('/workshop/');
  await expect(page.getByTestId('v2-stage').locator('canvas')).toBeVisible({timeout:25_000});
  await page.getByTestId('v2-shift').click();
  await expect(page.getByTestId('v2-day')).toHaveText('2');
  const snapshot=()=>page.evaluate(()=>{
    const saved=JSON.parse(localStorage.getItem('monster-apartment:workshop-v2-lab')!);
    return {day:saved.day,coins:saved.coins,completed:saved.completed,tiles:saved.tiles};
  });
  const before=await snapshot();
  const reset=page.getByTestId('v2-reset');

  let cancelPromptSeen=false;
  page.once('dialog',dialog=>{
    expect(dialog.type()).toBe('confirm');
    expect(dialog.message()).toContain('覆盖当前工坊存档');
    cancelPromptSeen=true;
    void dialog.dismiss();
  });
  await reset.click();
  expect(cancelPromptSeen).toBe(true);
  await expect(page.getByTestId('v2-day')).toHaveText('2');
  expect(await snapshot()).toEqual(before);

  let acceptPromptSeen=false;
  page.once('dialog',dialog=>{
    expect(dialog.type()).toBe('confirm');
    acceptPromptSeen=true;
    void dialog.accept();
  });
  await reset.click();
  expect(acceptPromptSeen).toBe(true);
  await expect(page.getByTestId('v2-day')).toHaveText('1');
  await expect(page.getByTestId('v2-coins')).toHaveText('100');
  await expect.poll(async()=> (await snapshot()).day).toBe(1);
});

// U12: verify actual exported bytes and explicit reset on both viewports.
for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
  test(`invalid save survives download until explicit recovery at ${viewport.width}px`,async({page})=>{
    test.setTimeout(90_000);
    await page.setViewportSize(viewport);
    const raw='{broken\r\n月纱 🌙\n';
    await page.addInitScript(({key,raw})=>{
      if(sessionStorage.getItem('u12-seeded')===null){
        localStorage.setItem(key,raw);
        sessionStorage.setItem('u12-seeded','1');
      }
    },{key:WORKSHOP_SAVE_KEY,raw});
    await page.goto('/workshop/');
    const recovery=page.getByRole('alertdialog',{name:'工坊存档需要处理'});
    await expect(recovery).toBeVisible();
    await expect(recovery.getByTestId('workshop-backup-status')).toContainText('未找到可用的本地备份。');
    const readRaw=()=>page.evaluate(key=>localStorage.getItem(key),WORKSHOP_SAVE_KEY);
    expect(await readRaw()).toBe(raw);
    const [download]=await Promise.all([
      page.waitForEvent('download'),recovery.getByTestId('workshop-download-broken-save').click(),
    ]);
    expect(download.suggestedFilename()).toBe('monster-apartment-workshop-original.txt');
    const path=await download.path();
    if(!path)throw new Error('Original save export did not produce a file');
    expect(await readFile(path)).toEqual(Buffer.from(raw,'utf8'));
    expect(await readRaw()).toBe(raw);
    await recovery.getByRole('button',{name:'确认重新开始'}).click();
    await expect(recovery).toHaveCount(0);
    await expect(page.locator('#root')).toHaveAttribute('data-runtime-ready','true',{timeout:30_000});
    await expect(page.getByTestId('v2-day')).toHaveText('1');
    const reset=await readU10Auto(page);
    expect(reset.deviceEpoch).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
    expect(reset).toEqual({...newWorkshop(),deviceEpoch:reset.deviceEpoch});
    const saved=await readRaw();
    await page.reload();
    await expect(page.getByTestId('v2-day')).toHaveText('1');
    expect(await readRaw()).toBe(saved);
  });
}

for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
  test(`real second-tab recovery protects the repaired save against stale reset and restore at ${viewport.width}px`,async({page,context})=>{
    test.setTimeout(120_000);
    await openU10AutoWorkshop(page,viewport,u10AutoStart);
    await page.getByTestId('v2-shift').click();
    await expect(page.getByTestId('v2-day')).toHaveText('2');
    const original=await page.evaluate(key=>localStorage.getItem(key)!,WORKSHOP_SAVE_KEY);
    // Wait for the actual mirror before introducing corruption.
    await expect.poll(()=>page.evaluate(async key=>{
      const db=await new Promise<IDBDatabase>((resolve,reject)=>{
        const req=indexedDB.open('moonwork-local-v1');
        req.onsuccess=()=>resolve(req.result);
        req.onerror=()=>reject(req.error);
      });
      try{
        return await new Promise<unknown>((resolve,reject)=>{
          const req=db.transaction('saves','readonly').objectStore('saves').get(key);
          req.onsuccess=()=>resolve(req.result?.payload??null);
          req.onerror=()=>reject(req.error);
        });
      }finally{db.close();}
    },WORKSHOP_SAVE_KEY),{timeout:15_000}).toEqual(JSON.parse(original));
    await page.evaluate(key=>localStorage.setItem(key,'{broken'),WORKSHOP_SAVE_KEY);
    await page.reload();
    const recovery=page.getByRole('alertdialog',{name:'工坊存档需要处理'});
    await expect(recovery).toBeVisible();
    await expect(recovery.getByTestId('workshop-backup-status')).toContainText('第 2 天',{timeout:15_000});
    const peer=await context.newPage();
    try{
      await peer.setViewportSize(viewport);
      await peer.emulateMedia({reducedMotion:'reduce'});
      await peer.clock.setFixedTime(u10AutoStart);
      await peer.goto('/workshop/');
      const repair=peer.getByRole('alertdialog',{name:'工坊存档需要处理'});
      await expect(repair.getByTestId('workshop-backup-status')).toContainText('第 2 天',{timeout:15_000});
      expect(await peer.evaluate(key=>localStorage.getItem(key),WORKSHOP_SAVE_KEY)).toBe('{broken');
      // Another actual page performs recovery using the existing UI + lock.
      await peer.getByTestId('workshop-restore-backup').click();
      await readyU10AutoWorkshop(peer);
      await expect(peer.getByTestId('v2-day')).toHaveText('2');
      const restored=await readU10Auto(peer);
      expect(restored.deviceEpoch).toMatch(/^[0-9a-f-]{36}$/);
      expect(restored.deviceEpoch).not.toBe(JSON.parse(original).deviceEpoch);
      expect(restored).toEqual({...JSON.parse(original),deviceEpoch:restored.deviceEpoch});
      await peer.getByTestId('v2-shift').click();
      await expect(peer.getByTestId('v2-day')).toHaveText('3');
      const progressed=await peer.evaluate(key=>localStorage.getItem(key)!,WORKSHOP_SAVE_KEY);
      expect(JSON.parse(progressed)).toEqual(runShift(restored));
      await page.bringToFront();
      await expect(recovery).toBeVisible();
      await recovery.getByRole('button',{name:'确认重新开始'}).click();
      await expect(recovery.getByRole('alert')).toContainText('其它标签页更新');
      expect(await page.evaluate(key=>localStorage.getItem(key),WORKSHOP_SAVE_KEY)).toBe(progressed);
      await recovery.getByTestId('workshop-restore-backup').click();
      await expect(recovery.getByRole('alert')).toContainText('存档恢复未完成');
      expect(await page.evaluate(key=>localStorage.getItem(key),WORKSHOP_SAVE_KEY)).toBe(progressed);
      await peer.close();
      await page.reload();
      await readyU10AutoWorkshop(page);
      await expect(page.getByTestId('v2-day')).toHaveText('3');
      expect(await page.evaluate(key=>localStorage.getItem(key),WORKSHOP_SAVE_KEY)).toBe(progressed);
    }finally{if(!peer.isClosed())await peer.close();}
  });
}

test('a corrupt workshop save can restore its verified IndexedDB backup without wiping progress',async({page})=>{
  test.setTimeout(90_000);
  await page.goto('/workshop/');
  await expect(page.getByTestId('v2-stage').locator('canvas')).toBeVisible({timeout:25_000});
  await page.getByTestId('v2-shift').click();
  await expect(page.getByTestId('v2-day')).toHaveText('2');
  // Wait for the real asynchronous backup, not just the localStorage write.
  await expect.poll(()=>page.evaluate(async()=>{
    const db=await new Promise<IDBDatabase>((resolve,reject)=>{
      const request=indexedDB.open('moonwork-local-v1');
      request.onsuccess=()=>resolve(request.result);
      request.onerror=()=>reject(request.error);
    });
    try{
      return await new Promise<number|null>((resolve,reject)=>{
        const request=db.transaction('saves','readonly').objectStore('saves')
          .get('monster-apartment:workshop-v2-lab');
        request.onsuccess=()=>resolve(request.result?.payload?.day??null);
        request.onerror=()=>reject(request.error);
      });
    }finally{db.close();}
  }),{timeout:15_000}).toBe(2);
  await page.evaluate(()=>localStorage.setItem('monster-apartment:workshop-v2-lab','{broken'));
  await page.reload();
  const recovery=page.getByRole('alertdialog',{name:'工坊存档需要处理'});
  await expect(recovery).toBeVisible();
  await expect(recovery.getByTestId('workshop-backup-status')).toContainText('第 2 天',{timeout:15_000});
  expect(await page.evaluate(()=>localStorage.getItem('monster-apartment:workshop-v2-lab'))).toBe('{broken');
  await recovery.getByTestId('workshop-restore-backup').click();
  await expect(page.getByTestId('v2-stage').locator('canvas')).toBeVisible({timeout:25_000});
  await expect(page.getByTestId('v2-day')).toHaveText('2');
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('monster-apartment:workshop-v2-lab')!).day)).toBe(2);
});

test('canceling machine movement does not alter the real factory save', async ({page}) => {
  test.setTimeout(90_000);
  await page.goto('/workshop/');
  const canvas = page.getByTestId('v2-stage').locator('canvas');
  await expect(canvas).toBeVisible({timeout: 25_000});
  const box = await canvas.boundingBox();
  expect(box).not.toBeNull();
  // Plot 06 (index 5) starts with the water pump.
  await openPreciseGrid(page);
  await canvas.click({position: {
    x: (131 + 73) / 1050 * box!.width,
    y: (104 + 160 + 73) / 645 * box!.height,
  }});
  const move = page.getByTestId('v2-move');
  await expect(move).toBeEnabled();
  await move.click();
  await expect(move).toHaveAttribute('aria-pressed', 'true');
  await move.click();
  await expect(move).toHaveAttribute('aria-pressed', 'false');
  await expect(page.getByTestId('v2-status')).toContainText('已取消设备搬动');
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('monster-apartment:workshop-v2-lab') || '{}'));
  expect(saved.tiles[5].craft).toBe('well');
  expect(saved.tiles[6]).toBeNull();
  expect(saved.coins).toBe(100);
});


test('selected machine can be safely dismantled to recover money and rebuild',async({page})=>{
  test.setTimeout(90_000);
  await page.goto('/workshop/');
  const canvas=page.getByTestId('v2-stage').locator('canvas');
  await expect(canvas).toBeVisible({timeout:25_000});
  await expect(page.getByTestId('v2-next-step')).toContainText('温室');
  const refund=page.getByTestId('v2-salvage');
  await expect(refund).toBeHidden();
  const box=await canvas.boundingBox();
  expect(box).not.toBeNull();
  // Initial greenhouse is on plot 08 (index 7).
  await openPreciseGrid(page);
  await canvas.click({position:{
    x:(131+2*160+73)/1050*box!.width,
    y:(104+160+73)/645*box!.height
  }});
  await expect(refund).toBeVisible();
  await expect(refund).toContainText('15');
  page.once('dialog',dialog=>dialog.accept());
  await refund.click();
  await expect(page.getByTestId('v2-coins')).toHaveText('115');
  await expect(refund).toBeHidden();
  await expect.poll(()=>page.evaluate(()=>{
    const raw=localStorage.getItem('monster-apartment:workshop-v2-lab');
    const state=raw?JSON.parse(raw):null;
    return state?.tiles?.[7]===null&&state?.coins===115;
  })).toBe(true);
  await page.reload();
  await expect(page.getByTestId('v2-coins')).toHaveText('115');
  await expect(page.getByTestId('v2-stage').locator('canvas')).toBeVisible({timeout:25_000});
});


test('first-shift scene highlights actual garden move and updates the next target',async({page})=>{
  test.setTimeout(90_000);
  await page.goto('/workshop/');
  const canvas=page.getByTestId('v2-stage').locator('canvas');
  await expect(canvas).toBeVisible({timeout:25_000});
  const stage=page.getByTestId('v2-stage');
  await expect(stage).toHaveAttribute('data-guide-action','move');
  await expect(stage).toHaveAttribute('data-guide-source','7');
  await expect(stage).toHaveAttribute('data-guide-target','6');
  await expect(page.getByTestId('v2-guide-instruction')).toContainText('07 号地块');
  const box=await canvas.boundingBox();
  expect(box).not.toBeNull();
  // Initial garden 08 -> empty 07, using the actual Pixi stage coordinate grid.
  await openPreciseGrid(page);
  await canvas.click({position:{
    x:(131+2*160+73)/1050*box!.width,
    y:(104+160+73)/645*box!.height
  }});
  await page.getByTestId('v2-move').click();
  await openPreciseGrid(page);
  await canvas.click({position:{
    x:(131+160+73)/1050*box!.width,
    y:(104+160+73)/645*box!.height
  }});
  await expect(stage).toHaveAttribute('data-guide-action','build');
  await expect(page.getByTestId('v2-next-step')).toContainText('晶核熔炉');
  await expect.poll(()=>page.evaluate(()=>{
    const raw=localStorage.getItem('monster-apartment:workshop-v2-lab');
    return raw?JSON.parse(raw).tiles[6]?.craft:null;
  })).toBe('garden');
  await page.reload();
  await expect(page.getByTestId('v2-stage')).toHaveAttribute('data-guide-action','build');
});


test('plot selection only repaints focus without restarting the Pixi scene',async({page})=>{
  test.setTimeout(90_000);
  await page.goto('/workshop/');
  const stage=page.getByTestId('v2-stage');
  const canvas=stage.locator('canvas');
  await expect(canvas).toBeVisible({timeout:25_000});
  await expect(stage).toHaveAttribute('data-scene-refreshes',/^[1-9]\d*$/,{timeout:25_000});
  const baseline=await stage.getAttribute('data-scene-refreshes');
  const box=await canvas.boundingBox();
  expect(box).not.toBeNull();
  await openPreciseGrid(page);
  await canvas.click({position:{
    x:(131+73)/1050*box!.width,y:(104+160+73)/645*box!.height,
  }});
  await expect(page.getByTestId('v2-next-step')).toContainText('06 号地块');
  await expect(stage).toHaveAttribute('data-scene-refreshes',baseline!);
  await openPreciseGrid(page);
  await canvas.click({position:{
    x:(131+2*160+73)/1050*box!.width,y:(104+160+73)/645*box!.height,
  }});
  await expect(page.getByTestId('v2-next-step')).toContainText('08 号地块');
  await expect(stage).toHaveAttribute('data-scene-refreshes',baseline!);
  await expect(stage).toHaveAttribute('data-foundation-tiles','15');
  await page.getByTestId('v2-shift').click();
  await expect(page.getByTestId('v2-day')).toHaveText('2');
  await expect.poll(async()=>Number(await stage.getAttribute('data-scene-refreshes'))).toBeGreaterThan(Number(baseline));
  await expect(stage).toHaveAttribute('data-foundation-tiles','15');
});


test('accurate next-shift forecast becomes production and a visible first contract reward',async({page})=>{
  test.setTimeout(90_000);
  const initial={
    version:2,day:1,coins:62,
    tiles:Array.from({length:15},(_,i)=>
      i===5?{craft:'well',worker:'brook',stored:0}:
      i===6?{craft:'garden',worker:'fern',stored:0}:
      i===7?{craft:'kiln',worker:'cinder',stored:0}:null),
    warehouse:{core:0},order:{due:5,cores:2,reward:70},
    last:null,completed:0,failed:0,patron:null
  };
  // Init scripts also execute on reload; seed once so the persistence
  // assertion checks the real game save instead of overwriting it.
  await page.addInitScript(seed=>{
    const key='monster-apartment:workshop-v2-lab';
    if(localStorage.getItem(key)===null)
      localStorage.setItem(key,JSON.stringify(seed));
  },initial);
  await page.goto('/workshop/');
  const stage=page.getByTestId('v2-stage');
  await expect(stage).toHaveAttribute('data-scene-refreshes',/^[1-9]\d*$/,{timeout:25_000});
  await expect(page.getByTestId('v2-shift-forecast')).toContainText('水汽 +2');
  await expect(page.getByTestId('v2-shift-forecast')).toContainText('孢子 +2');
  await expect(page.getByTestId('v2-shift-forecast')).toContainText('晶核 +2');
  expect((await page.evaluate(()=>JSON.parse(localStorage.getItem(
    'monster-apartment:workshop-v2-lab')!).day))).toBe(1);
  await page.getByTestId('v2-shift').click();
  await expect(stage).toHaveAttribute('data-last-shift-flow','water:2;fiber:2;cores:2');
  await expect(page.getByTestId('v2-output')).toHaveText('2');
  await expect(page.getByTestId('v2-stock')).toHaveText('2');
  for(let day=3;day<=5;day++){
    await page.getByTestId('v2-shift').click();
    await expect(page.getByTestId('v2-day')).toHaveText(String(day));
  }
  await expect(page.getByTestId('v2-shift-forecast')).toContainText('本班结算订单');
  await page.getByTestId('v2-shift').click();
  await expect(page.getByTestId('v2-day')).toHaveText('6');
  await expect(stage).toHaveAttribute('data-last-shift-delivery','first');
  await expect(page.getByTestId('v2-coins')).toHaveText('132');
  await expect(page.getByTestId('v2-diagnosis')).toContainText('订单完成');
  await expect(page.getByTestId('v2-patron-card')).toBeVisible();
  await page.reload();
  await expect(page.getByTestId('v2-coins')).toHaveText('132');
  await expect(page.getByTestId('v2-day')).toHaveText('6');
  await expect(page.getByTestId('v2-stage')).not.toHaveAttribute('data-last-shift-delivery','first');
});

// Animation switches must not recreate the Pixi scene or alter the save.
test('factory honors system and in-game reduced motion while preserving gameplay',async({page})=>{
  test.setTimeout(90_000);
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/workshop/');
  const stage=page.getByTestId('v2-stage');
  await expect(stage.locator('canvas')).toBeVisible({timeout:25_000});
  await expect(stage).toHaveAttribute('data-motion-state','paused');
  await expect(stage).toHaveAttribute('data-pixi-frame-cap','15');
  await expect(stage).toHaveAttribute('data-backdrop-source','world-hall-2k');
  const baseline=await stage.getAttribute('data-scene-refreshes');
  await page.emulateMedia({reducedMotion:'no-preference'});
  await expect(stage).toHaveAttribute('data-motion-state','running');
  await expect(stage).toHaveAttribute('data-pixi-frame-cap','0');
  await page.evaluate(()=>{
    localStorage.setItem('monster-apartment:gothic-motion-reduced','1');
    window.dispatchEvent(new Event('monster-apartment:motion-changed'));
  });
  await expect(stage).toHaveAttribute('data-motion-state','paused');
  await expect(stage).toHaveAttribute('data-scene-refreshes',baseline!);
  await page.getByTestId('v2-shift').click();
  await expect(page.getByTestId('v2-day')).toHaveText('2');
  await expect(stage).toHaveAttribute('data-foundation-tiles','15');
  await page.evaluate(()=>{
    localStorage.setItem('monster-apartment:gothic-motion-reduced','0');
    window.dispatchEvent(new Event('monster-apartment:motion-changed'));
  });
  await expect(stage).toHaveAttribute('data-motion-state','running');
  await navigateScene(page,'/');
  await expect(page.getByTestId('gothic-lobby')).toBeVisible();
  await page.goBack();
  await expect(page.getByTestId('v2-stage')).toHaveAttribute('data-foundation-tiles','15',{timeout:25_000});
  await expect(page.getByTestId('v2-day')).toHaveText('2');
});

test('gothic workshop renders an optional guest as a real portrait cameo',async({page})=>{
  test.setTimeout(90_000);
  const seed={
    version:2,day:6,coins:100,
    tiles:Array.from({length:15},(_,i)=>
      i===5?{craft:'well',worker:null,stored:0}:
      i===7?{craft:'garden',worker:null,stored:0}:null),
    warehouse:{core:0},order:{due:10,cores:2,reward:70},
    last:null,completed:1,failed:0,
    patron:{status:'offered',due:8,cores:7,reward:200}
  };
  await page.addInitScript(value=>{
    const key='monster-apartment:workshop-v2-lab';
    if(localStorage.getItem(key)===null)localStorage.setItem(key,JSON.stringify(value));
  },seed);
  await page.goto('/workshop/');
  const stage=page.getByTestId('v2-stage');
  await expect(stage.locator('canvas')).toBeVisible({timeout:25_000});
  await expect(stage).toHaveAttribute('data-patron-visible','true');
  await expect(stage).toHaveAttribute('data-patron-art','painted-medallion');
  await expect(stage).toHaveAttribute('data-patron-frames','0');
  await navigateScene(page,'/');
  await expect(page.getByTestId('gothic-lobby')).toBeVisible();
  await page.goBack();
  await expect(page.getByTestId('v2-stage')).toHaveAttribute('data-patron-art','painted-medallion',{timeout:25_000});
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('monster-apartment:workshop-v2-lab')!).patron.status)).toBe('offered');
});


// Read the real native recovery record, never an injected successful result.
const readU12Backup=(page:Page)=>page.evaluate(async key=>{
  const db=await new Promise<IDBDatabase>((resolve,reject)=>{
    const req=indexedDB.open('moonwork-local-v1');
    req.onsuccess=()=>resolve(req.result);
    req.onerror=()=>reject(req.error);
  });
  try{
    return await new Promise<unknown>((resolve,reject)=>{
      const req=db.transaction('saves','readonly').objectStore('saves').get(key);
      req.onsuccess=()=>resolve(req.result?.payload??null);
      req.onerror=()=>reject(req.error);
    });
  }finally{db.close();}
},WORKSHOP_SAVE_KEY);

// Exercise both real recovery actions under each injected failure. Reload
// removes the fault; one explicit successful action then replaces the save.
for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
  for(const fault of ['no-lock','quota'] as const){
    test(`explicit recovery and reset fail closed under ${fault} at ${viewport.width}px`,async({page})=>{
      test.setTimeout(120_000);
      await openU10AutoWorkshop(page,viewport,u10AutoStart);
      await page.getByTestId('v2-shift').click();
      await expect(page.getByTestId('v2-day')).toHaveText('2');
      const original=await readU10Auto(page);
      await expect.poll(()=>readU12Backup(page),{timeout:15_000}).toEqual(original);
      const damaged='{broken-u12\r\n月纱 🌙\n';
      await page.evaluate(({key,damaged})=>localStorage.setItem(key,damaged),{key:WORKSHOP_SAVE_KEY,damaged});
      await page.reload();
      const recovery=page.getByRole('alertdialog',{name:'工坊存档需要处理'});
      await expect(recovery.getByTestId('workshop-backup-status')).toContainText('第 2 天',{timeout:15_000});
      const readRaw=()=>page.evaluate(key=>localStorage.getItem(key),WORKSHOP_SAVE_KEY);
      expect(await readRaw()).toBe(damaged);
      // Fault only the native capability in this document, after the real
      // backup was loaded. No lock, successful write or reducer is mocked.
      await page.evaluate(({fault,key})=>{
        if(fault==='no-lock'){
          Object.defineProperty(navigator,'locks',{configurable:true,value:undefined});
        }else{
          const setItem=Storage.prototype.setItem;
          Storage.prototype.setItem=function(name,value){
            if(this===window.localStorage&&name===key){
              const root=document.documentElement;
              root.dataset.u12QuotaFailures=String(Number(root.dataset.u12QuotaFailures??'0')+1);
              throw new DOMException('Injected primary write failure','QuotaExceededError');
            }
            return setItem.call(this,name,value);
          };
        }
      },{fault,key:WORKSHOP_SAVE_KEY});
      if(fault==='no-lock')expect(await page.evaluate(()=>navigator.locks===undefined)).toBe(true);
      const actions=[
        {button:recovery.getByTestId('workshop-restore-backup'),prefix:'存档恢复未完成'},
        {button:recovery.getByRole('button',{name:'确认重新开始'}),prefix:'重新开始未执行'},
      ];
      for(const [i,{button,prefix}] of actions.entries()){
        await button.click();
        const alert=recovery.getByRole('alert');
        await expect(alert).toContainText(prefix);
        await expect(alert).toContainText(fault==='no-lock'?'不支持安全存档锁':'安全存档事务失败');
        await expect(recovery).toBeVisible();
        expect(await readRaw()).toBe(damaged);
        expect(await readU12Backup(page)).toEqual(original);
        if(fault==='quota'){
          await expect(page.locator('html')).toHaveAttribute('data-u12-quota-failures',String(i+1));
          const action=i===0?'restore':'reset';
          await page.screenshot({path:`test-results/i06-workshop-quota-${action}-${viewport.width}.png`,animations:'disabled'});
        }
      }
      // Reload clears only the injected browser fault. No repair is made
      // by the test; the old bytes and real mirror must still be present.
      await page.reload();
      await expect(recovery.getByTestId('workshop-backup-status')).toContainText('第 2 天',{timeout:15_000});
      expect(await readRaw()).toBe(damaged);
      expect(await readU12Backup(page)).toEqual(original);
      expect(await page.evaluate(()=>typeof navigator.locks?.request)).toBe('function');
      const restore=fault==='no-lock';
      await (restore?actions[0].button:actions[1].button).click();
      await expect(recovery).toHaveCount(0);
      await readyU10AutoWorkshop(page);
      const actual=await readU10Auto(page);
      expect(actual.deviceEpoch).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
      expect(actual.deviceEpoch).not.toBe(original.deviceEpoch);
      expect(actual).toEqual({...(restore?original:newWorkshop()),deviceEpoch:actual.deviceEpoch});
      await expect(page.getByTestId('v2-day')).toHaveText(restore?'2':'1');
      await expect.poll(()=>readU12Backup(page),{timeout:15_000}).toEqual(actual);
      await page.reload();
      await readyU10AutoWorkshop(page);
      expect(await readU10Auto(page)).toEqual(actual);
    });
  }
}

// U12: malformed existing recovery records must never be treated as absent.
// Seed the fault only after the real mirror has committed, using the native
// object store. No successful recovery output is injected into the primary.
async function writeU12BackupPayload(page:Page,payload:unknown){
  await page.evaluate(async ({key,payload})=>{
    const db=await new Promise<IDBDatabase>((resolve,reject)=>{
      const req=indexedDB.open('moonwork-local-v1');
      req.onsuccess=()=>resolve(req.result);
      req.onerror=()=>reject(req.error);
    });
    try{
      await new Promise<void>((resolve,reject)=>{
        const tx=db.transaction('saves','readwrite');
        tx.oncomplete=()=>resolve();
        tx.onerror=()=>reject(tx.error);
        tx.onabort=()=>reject(tx.error);
        tx.objectStore('saves').put({key,day:2,updatedAt:Date.now(),payload});
      });
    }finally{db.close();}
  },{key:WORKSHOP_SAVE_KEY,payload});
}

for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
  test(`invalid recovery record remains untouched without a primary at ${viewport.width}px`,async({page})=>{
    test.setTimeout(120_000);
    await openU10AutoWorkshop(page,viewport,u10AutoStart);
    await page.getByTestId('v2-shift').click();
    await expect(page.getByTestId('v2-day')).toHaveText('2');
    const original=await readU10Auto(page);
    await expect.poll(()=>readU12Backup(page),{timeout:15_000}).toEqual(original);
    // Leave gameplay before fault injection so no active producer can
    // repair the injected corruption by writing another valid mirror.
    await page.route('**/u12-recovery-inspector',route=>route.fulfill({
      contentType:'text/html',body:'<!doctype html><title>Recovery inspector</title>'
    }));
    await page.goto('/u12-recovery-inspector');
    const corrupt={...original,version:999};
    await writeU12BackupPayload(page,corrupt);
    await page.evaluate(key=>localStorage.removeItem(key),WORKSHOP_SAVE_KEY);
    await page.goto('/apartment/');
    await expect(page.locator('.ga-story')).toContainText('经营记录暂不可用');
    await expect(page.getByTestId('ga-coins')).toHaveText('—');
    expect(await page.evaluate(key=>localStorage.getItem(key),WORKSHOP_SAVE_KEY)).toBeNull();
    expect(await readU12Backup(page)).toEqual(corrupt);
    await page.reload();
    await expect(page.locator('.ga-story')).toContainText('经营记录暂不可用');
    expect(await page.evaluate(key=>localStorage.getItem(key),WORKSHOP_SAVE_KEY)).toBeNull();
    expect(await readU12Backup(page)).toEqual(corrupt);
    // Remove only the injected test fault by reinstating the prior backup.
    // The actual app must restore the primary under the shared lock.
    await writeU12BackupPayload(page,original);
    await page.reload();
    await expect(page.getByTestId('ga-day')).toHaveText('2');
    const restored=await readU10Auto(page);
    expect(restored.deviceEpoch).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
    expect(restored.deviceEpoch).not.toBe(original.deviceEpoch);
    expect(restored).toEqual({...original,deviceEpoch:restored.deviceEpoch});
    await expect.poll(()=>readU12Backup(page),{timeout:15_000}).toEqual(restored);
  });
}

for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
  for(const readFailure of [false,true]){
    test(`missing primary preserves the full V2 backup ${readFailure?'through a failed read':'on restore'} at ${viewport.width}px`,async({page})=>{
      test.setTimeout(120_000);
      await openU10AutoWorkshop(page,viewport,u10AutoStart);
      await page.getByTestId('v2-shift').click();
      await expect(page.getByTestId('v2-day')).toHaveText('2');
      const original=await readU10Auto(page);
      await expect.poll(()=>readU12Backup(page),{timeout:15_000}).toEqual(original);
      if(readFailure){
        // Block only the native recovery lookup, not successful game writes.
        // A real existing backup is created first. Reload clears the fault.
        await page.addInitScript(()=>{
          if(sessionStorage.getItem('u12-fail-backup-read')!=='1')return;
          const original=IDBObjectStore.prototype.get;
          IDBObjectStore.prototype.get=function(...args:Parameters<IDBObjectStore['get']>){
            if(this.name==='saves'&&this.transaction.db.name==='moonwork-local-v1'){
              const root=document.documentElement;
              root.dataset.u12BackupFailures=String(Number(root.dataset.u12BackupFailures??'0')+1);
              throw new DOMException('Injected backup read failure','InvalidStateError');
            }
            return original.apply(this,args);
          };
        });
        await page.evaluate(()=>sessionStorage.setItem('u12-fail-backup-read','1'));
      }
      await page.evaluate(key=>localStorage.removeItem(key),WORKSHOP_SAVE_KEY);
      await page.goto('/apartment/');
      if(readFailure){
        await expect.poll(()=>page.locator('html').getAttribute('data-u12-backup-failures')).not.toBeNull();
        await expect(page.locator('.ga-story')).toContainText('经营记录暂不可用');
        await expect(page.getByTestId('ga-coins')).toHaveText('—');
        expect(await page.evaluate(key=>localStorage.getItem(key),WORKSHOP_SAVE_KEY)).toBeNull();
        await page.evaluate(()=>sessionStorage.removeItem('u12-fail-backup-read'));
        await page.reload();
      }
      await expect(page.getByTestId('ga-day')).toHaveText('2');
      const restored=await readU10Auto(page);
      expect(restored.deviceEpoch).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
      expect(restored.deviceEpoch).not.toBe(original.deviceEpoch);
      expect(restored).toEqual({...original,deviceEpoch:restored.deviceEpoch});
      await expect.poll(()=>readU12Backup(page),{timeout:15_000}).toEqual(restored);
      await page.goto('/workshop/');
      await readyU10AutoWorkshop(page);
      await expect(page.getByTestId('v2-day')).toHaveText('2');
      expect(await readU10Auto(page)).toEqual(restored);
      await page.reload();
      await readyU10AutoWorkshop(page);
      expect(await readU10Auto(page)).toEqual(restored);
    });
  }
}


test('workshop roster remains legible and operable at desktop and phone widths',async({page})=>{
  test.setTimeout(90_000);
  for(const size of [{width:1440,height:900},{width:390,height:844},{width:320,height:700}]){
    await page.setViewportSize(size);
    await page.goto('/workshop/');
    await expect(page.getByTestId('v2-stage').locator('canvas')).toBeVisible({timeout:30000});
    const console=page.getByTestId('workshop-console');
    await expect(console).toBeVisible();
    if(size.width>900){
      await page.getByTestId('workshop-stage-layout-toggle').click();
      await expect(page.getByTestId('next-workshop-shell')).toHaveAttribute('data-console-layout','expanded');
    }else await page.getByTestId('console-tab-roster').click();
    const roster=page.getByTestId('console-roster');
    await expect(roster).toBeVisible();
    const workers=['brook','fern','cinder'].map(id=>page.getByTestId('v2-worker-'+id));
    for(const worker of workers)await expect(worker).toBeVisible();
    const measurements=await page.evaluate(()=>{
      const list=document.querySelector('#actions');
      const buttons=[...document.querySelectorAll('#actions > button')];
      const panel=document.querySelector('[data-testid="console-roster"]');
      const bounds=buttons.map(button=>button.getBoundingClientRect());
      return {
        display:list?getComputedStyle(list).display:'',
        column:getComputedStyle(list!).flexDirection,
        rowOverlap:bounds.some((a,index)=>bounds.some((b,j)=>j>index&&
          a.left<b.right-1&&a.right>b.left+1&&a.top<b.bottom-1&&a.bottom>b.top+1)),
        horizontalOverflow:bounds.some(box=>box.right>window.innerWidth+1||box.left<0),
        panelWidth:panel?.getBoundingClientRect().width,
        widths:bounds.map(box=>box.width),
      };
    });
    expect(measurements.display).toBe('grid');
    expect(measurements.rowOverlap).toBe(false);
    expect(measurements.horizontalOverflow).toBe(false);
    expect(measurements.widths.every(width=>width>0)).toBe(true);
    if(size.width<=900){
      await page.getByTestId('console-tab-equipment').click();
      await expect(page.getByTestId('console-equipment')).toBeVisible();
      await page.getByTestId('console-tab-logs').click();
      await expect(page.getByTestId('v2-shift')).toBeVisible();
      await page.getByTestId('console-tab-roster').click();
    }
    if(size.width===1440){
      await page.getByTestId('workshop-auto-assign').click();
      await expect.poll(()=>page.evaluate(()=>{
        const raw=localStorage.getItem('monster-apartment:workshop-v2-lab');
        const tiles=raw?JSON.parse(raw).tiles:[];
        return [tiles[5]?.worker,tiles[7]?.worker];
      })).toEqual(['brook','fern']);
      await expect(page.getByTestId('v2-status')).toContainText('已一键派工 2 位工匠');
    }else{
      await expect(page.getByTestId('workshop-auto-assign')).toBeDisabled();
    }
  }
});

test('worker gallery deep link selects the requested artisan instead of ignoring it',async({page})=>{
  test.setTimeout(90_000);
  await page.goto('/workshop/?worker=cinder');
  await expect(page.getByTestId('v2-stage').locator('canvas')).toBeVisible({timeout:30000});
  await expect(page.getByTestId('v2-worker-cinder')).toHaveAttribute('aria-pressed','true');
  await expect(page.getByTestId('next-workshop-shell')).not.toContainText('SparkPrairie');
  await expect(page.getByTestId('next-workshop-shell')).not.toContainText('Lv.60');
});

test('single tap fills two matching jobs; production is accessible from roster on a phone',async({page})=>{
  test.setTimeout(90_000);
  await page.setViewportSize({width:390,height:844});
  await page.goto('/workshop/');
  await expect(page.getByTestId('v2-stage').locator('canvas')).toBeVisible({timeout:25_000});
  await expect(page.getByTestId('console-roster')).toBeVisible();
  await expect(page.getByTestId('v2-shift')).toBeVisible();
  await expect(page.getByTestId('v2-worker-brook')).toContainText('空闲');
  await page.getByTestId('workshop-auto-assign').click();
  await expect(page.getByTestId('v2-worker-brook')).toContainText('水汽泵');
  await expect(page.getByTestId('v2-worker-fern')).toContainText('孢子温室');
  await expect(page.getByTestId('v2-worker-cinder')).toContainText('空闲');
  await expect(page.getByTestId('workshop-auto-assign')).toBeDisabled();
  await page.getByTestId('v2-shift').click();
  await expect(page.getByTestId('v2-day')).toHaveText('2');
  await page.reload();
  await expect(page.getByTestId('v2-worker-brook')).toContainText('水汽泵');
  await expect(page.getByTestId('v2-day')).toHaveText('2');
});


// Fixed wall-clock readings only. Actual browser locks, visibility, buttons,
// timers and settlement remain active. Split command contention from the
// cross-route clock test so a mobile renderer timeout cannot mask the result.
const u10AutoStart=Date.UTC(2026,11,2,0,0,0);
const u10AutoSeed=()=>({...newWorkshop(),day:5,warehouse:{core:2}});
async function openU10AutoWorkshop(tab:Page,viewport:{width:number;height:number},now:number){
  await tab.setViewportSize(viewport);
  await tab.emulateMedia({reducedMotion:'reduce'});
  await tab.clock.setFixedTime(now);
  await tab.bringToFront();
  await tab.goto('/workshop/',{waitUntil:'domcontentloaded'});
  await readyU10AutoWorkshop(tab);
}
async function readyU10AutoWorkshop(tab:Page){
  await expect(tab.locator('#root[data-runtime-ready="true"]')).toBeVisible({timeout:30_000});
  await expect(tab.getByTestId('v2-stage')).toHaveAttribute('data-pixi-frame-cap','15');
  const auto=tab.getByTestId('workshop-auto-toggle');
  if(!await auto.isVisible())await tab.getByTestId('console-tab-logs').click();
  await expect(auto).toBeVisible();
}
async function seedU10AutoWorkshop(page:Page){
  await page.addInitScript(({key,raw})=>{
    if(localStorage.getItem(key)===null)localStorage.setItem(key,raw);
  },{key:WORKSHOP_SAVE_KEY,raw:JSON.stringify(u10AutoSeed())});
}
const readU10Auto=(tab:Page)=>tab.evaluate(key=>JSON.parse(localStorage.getItem(key)!),WORKSHOP_SAVE_KEY);

async function u10NativeButton(tab:Page,button:Locator,label:string){
  await expect.poll(async()=>{
    await tab.bringToFront();
    return tab.evaluate(()=>document.visibilityState);
  },{timeout:15_000,message:`U10 ${label} tab must be active`}).toBe('visible');
  await expect(button).toBeVisible();
  await expect(button).toBeEnabled();
  await button.evaluate(el=>el.scrollIntoView({block:'nearest',inline:'nearest',behavior:'auto'}));
  // Require two real foreground hit samples before one native click.
  // Allow only subpixel geometry jitter, not a different hit target.
  let previous:{x:number;y:number;width:number;height:number}|null=null;
  let point={x:0,y:0};
  let lastHit:unknown=null;
  try{
  await expect.poll(async()=>{
    if(await tab.evaluate(()=>document.visibilityState)!=='visible'){
      await tab.bringToFront();
      previous=null;
    }
    const hit=await button.evaluate((el:HTMLElement)=>{
      const rect=el.getBoundingClientRect(),style=getComputedStyle(el);
      const x=rect.left+rect.width/2,y=rect.top+rect.height/2;
      const target=document.elementFromPoint(x,y);
      const visibility=document.visibilityState;
      const enabled=!el.matches(':disabled,[aria-disabled="true"]')&&!el.closest('[inert]');
      const inViewport=x>=0&&x<innerWidth&&y>=0&&y<innerHeight;
      const ready=visibility==='visible'&&inViewport&&
        rect.width>0&&rect.height>0&&style.visibility==='visible'&&
        style.display!=='none'&&enabled&&target!==null&&el.contains(target);
      return {ready,x,y,width:rect.width,height:rect.height,visibility,enabled,inViewport,
        hit:target?{tag:target.tagName,testId:target.closest('[data-testid]')?.getAttribute('data-testid'),
          className:target.getAttribute('class')?.slice(0,160)}:null};
    });
    const stable=Boolean(hit.ready&&previous&&
      Math.abs(hit.x-previous.x)<=0.25&&Math.abs(hit.y-previous.y)<=0.25&&
      Math.abs(hit.width-previous.width)<=0.25&&Math.abs(hit.height-previous.height)<=0.25);
    if(!hit.inViewport){
      await button.evaluate(el=>el.scrollIntoView({block:'nearest',inline:'nearest',behavior:'auto'}));
    }else if(hit.ready&&!stable){
      await tab.mouse.move(hit.x,hit.y);
    }
    previous=hit.ready?hit:null;
    if(stable)point={x:hit.x,y:hit.y};
    // On failure retain the actual obstruction/visibility/geometry instead
    // of a bare false; never dispatch a synthetic or forced action.
    lastHit={...hit,stable};
    return lastHit;
  },{timeout:15_000,message:`U10 ${label} real button must be stable and unobscured`}).toMatchObject({stable:true});
  }catch(error){
    await test.info().attach('u10NativeButton-last-native-hit',{body:JSON.stringify(lastHit,null,2),contentType:'application/json'});
    console.error('u10NativeButton last native hit:',JSON.stringify(lastHit));
    throw error;
  }
  await tab.mouse.click(point.x,point.y);
}

// Native confirmation must be observed and accepted before waiting for the
// queued transaction. A navigation auto-wait cannot establish reset success.
async function u10ConfirmReset(tab:Page){
  const accepted=tab.waitForEvent('dialog',{timeout:15_000}).then(async dialog=>{
    const type=dialog.type();
    await dialog.accept();
    expect(type).toBe('confirm');
  });
  await Promise.all([accepted,u10NativeButton(tab,tab.getByTestId('v2-reset'),'confirmed reset')]);
}


for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
  // One independent command per case: a failure in a renderer or the
  // paused UI cannot hide the result of a different command.
  for(const command of ['start','enable-delivery','disable-delivery','pause'] as const){
    test(`two real workshop tabs converge ${command} at ${viewport.width}px`,async({page,context})=>{
      test.setTimeout(120_000);
      const t0=u10AutoStart,seed=u10AutoSeed();
      const running=startWorkshopAuto(seed,t0);
      const delivering=setWorkshopAutoDelivery(running,t0,true);
      const optedOut=setWorkshopAutoDelivery(delivering,t0,false);
      const initial=command==='start'?seed:command==='enable-delivery'?running:
        command==='disable-delivery'?delivering:optedOut;
      const expected=command==='start'?running:command==='enable-delivery'?delivering:
        command==='disable-delivery'?optedOut:pauseWorkshopAuto(optedOut);
      const id=command==='start'||command==='pause'?'workshop-auto-toggle':'workshop-auto-contract-toggle';
      const pressed=command==='start'||command==='enable-delivery';
      await page.addInitScript(({key,raw})=>{
        if(localStorage.getItem(key)===null)localStorage.setItem(key,raw);
      },{key:WORKSHOP_SAVE_KEY,raw:JSON.stringify(initial)});
      await openU10AutoWorkshop(page,viewport,t0);
      const peer=await context.newPage();
      const holder=await context.newPage();
      const tabs=[page,peer];
      const queue=(tab:Page)=>tab.evaluate(async lock=>{
        const state=await navigator.locks.query();
        return {pending:(state.pending??[]).filter(entry=>entry.name===lock).length,
          held:(state.held??[]).filter(entry=>entry.name===lock).length};
      },WORKSHOP_SAVE_LOCK);
      const activate=async(tab:Page,label:string)=>{
        // Do not treat a resolved activation request as proof of visibility.
        await expect.poll(async()=>{
          await tab.bringToFront();
          return tab.evaluate(()=>document.visibilityState);
        },{timeout:15_000,message:`U10 ${label} must become visible`}).toBe('visible');
      };
      const assertResult=async(tab:Page)=>{
        await expect(tab.getByTestId('workshop-auto-toggle')).toHaveAttribute('aria-pressed',String(Boolean(expected.auto?.enabled)));
        const delivery=tab.getByTestId('workshop-auto-contract-toggle');
        if(expected.auto?.enabled){
          await expect(delivery).toHaveAttribute('aria-pressed',String(expected.auto.autoDeliver===true));
          await expect(tab.getByTestId('v2-shift')).toBeDisabled();
        }else{
          // The actual control is conditionally rendered only while running.
          // Full save equality below independently verifies the opt-out bit.
          await expect(delivery).toHaveCount(0);
          await expect(tab.getByTestId('v2-shift')).toBeEnabled();
        }
      };
      try{
        await holder.route('**/u10-test-lock-holder',route=>route.fulfill({
          contentType:'text/html',body:'<!doctype html><title>U10 lock observer</title>'
        }));
        await holder.goto('/u10-test-lock-holder');
        await openU10AutoWorkshop(peer,viewport,t0);
        expect(await readU10Auto(peer)).toEqual(initial);
        for(const tab of tabs)await expect(tab.getByTestId(id)).toHaveAttribute('aria-pressed',String(!pressed));
        // Acquire a real exclusive lock in a non-game same-origin document.
        // Closing that document is the release mechanism under test; it
        // cannot depend on a background page executing a release listener.
        await holder.evaluate(lock=>new Promise<void>((ready,reject)=>{
          void navigator.locks.request(lock,()=>new Promise<void>(()=>ready())).catch(reject);
        }),WORKSHOP_SAVE_LOCK);
        await test.step('both actual buttons queue before the holder closes',async()=>{
          const clickVisible=async(tab:Page,label:string)=>{
            await activate(tab,label);
            await readyU10AutoWorkshop(tab);
            await u10NativeButton(tab,tab.getByTestId(id),label);
          };
          await clickVisible(page,'first workshop');
          await expect.poll(async()=> (await queue(page)).pending,{timeout:15_000}).toBe(1);
          await clickVisible(peer,'peer workshop');
          await expect.poll(()=>queue(peer),{timeout:15_000}).toEqual({pending:2,held:1});
          expect(await readU10Auto(peer)).toEqual(initial);
        });
        await test.step('close holder, drain both real transactions, compare full save',async()=>{
          await holder.close();
          // The UI cannot be required to reflect a transaction before the
          // browser has actually granted and drained both queued requests.
          // Alternate real foreground activation while observing the lock.
          let turn=0;
          await expect.poll(async()=>{
            const tab=tabs[turn++%tabs.length];
            await tab.bringToFront();
            return queue(tab);
          },{timeout:15_000,message:'U10 both real transactions must drain'}).toEqual({pending:0,held:0});
          expect(await readU10Auto(peer)).toEqual(expected);
          for(const [index,tab] of tabs.entries()){
            await activate(tab,`settled workshop ${index+1}`);
            await assertResult(tab);
            expect(await readU10Auto(tab)).toEqual(expected);
          }
        });
        await peer.close();
        await page.bringToFront();
        await page.reload({waitUntil:'domcontentloaded'});
        await readyU10AutoWorkshop(page);
        await assertResult(page);
        expect(await readU10Auto(page)).toEqual(expected);
      }finally{
        if(!holder.isClosed())await holder.close();
        if(!peer.isClosed())await peer.close();
      }
    });
  }

  test(`real workshop and town tabs settle each auto clock once and resume after peer closes at ${viewport.width}px`,async({page,context})=>{
    test.setTimeout(120_000);
    const t0=u10AutoStart,seed=u10AutoSeed();
    await seedU10AutoWorkshop(page);
    await openU10AutoWorkshop(page,viewport,t0);
    await page.getByTestId('workshop-auto-toggle').click();
    await expect(page.getByTestId('workshop-auto-toggle')).toHaveAttribute('aria-pressed','true');
    await page.getByTestId('workshop-auto-contract-toggle').click();
    await expect(page.getByTestId('workshop-auto-contract-toggle')).toHaveAttribute('aria-pressed','true');
    let expected=setWorkshopAutoDelivery(startWorkshopAuto(seed,t0),t0,true);
    expect(await readU10Auto(page)).toEqual(expected);
    const peer=await context.newPage();
    try{
      await peer.setViewportSize(viewport);
      await peer.emulateMedia({reducedMotion:'reduce'});
      await peer.clock.setFixedTime(t0);
      await peer.bringToFront();
      await peer.goto('/town/');
      await expect(peer.getByTestId('world-coins')).toHaveText(String(seed.coins));
      const advance=async(now:number)=>{
        await page.clock.setFixedTime(now);
        await peer.clock.setFixedTime(now);
        for(const tab of [page,peer]){
          await tab.bringToFront();
          // Exercise real resume/wake paths, never edit production or rewards.
          await tab.evaluate(()=>window.dispatchEvent(new Event('focus')));
        }
      };
      await test.step('30-second physical production',async()=>{
        await advance(t0+30_000);
        expected=simulateWorkshopAutoUntil(expected,t0+30_000);
        expect(expected.auto?.produced.water).toBe(2);
        expect(expected.day).toBe(5);
        expect(expected.coins).toBe(seed.coins);
        await expect.poll(()=>readU10Auto(peer),{timeout:15_000}).toEqual(expected);
      });
      const due=t0+AUTO_CONTRACT_DAY_MS;
      await test.step('one due order across both routes',async()=>{
        await advance(due);
        expected=simulateWorkshopAutoUntil(expected,due);
        expect(expected.day).toBe(6);
        expect(expected.completed).toBe(1);
        expect(expected.coins).toBe(seed.coins+seed.order.reward);
        expect(expected.warehouse.core).toBe(0);
        await expect.poll(()=>readU10Auto(peer),{timeout:15_000}).toEqual(expected);
        await expect(peer.getByTestId('world-coins')).toHaveText(String(expected.coins));
        await expect(page.getByTestId('v2-day')).toHaveText('6');
        await expect(page.getByTestId('v2-coins')).toHaveText(String(expected.coins));
      });
      await test.step('close a running peer and continue from the same clock',async()=>{
        await peer.close();
        await page.bringToFront();
        await page.clock.setFixedTime(due+30_000);
        await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
        expected=simulateWorkshopAutoUntil(expected,due+30_000);
        await expect.poll(()=>readU10Auto(page),{timeout:15_000}).toEqual(expected);
        expect(expected.day).toBe(6);
        expect(expected.completed).toBe(1);
        await page.getByTestId('workshop-auto-contract-toggle').click();
        await expect(page.getByTestId('workshop-auto-contract-toggle')).toHaveAttribute('aria-pressed','false');
        expected=setWorkshopAutoDelivery(expected,due+30_000,false);
        await page.getByTestId('workshop-auto-toggle').click();
        await expect(page.getByTestId('workshop-auto-toggle')).toHaveAttribute('aria-pressed','false');
        expected=pauseWorkshopAuto(expected);
        expect(await readU10Auto(page)).toEqual(expected);
        await page.clock.setFixedTime(due+AUTO_CONTRACT_DAY_MS);
        await page.reload();
        await readyU10AutoWorkshop(page);
        await expect(page.getByTestId('v2-shift')).toBeEnabled();
        expect(await readU10Auto(page)).toEqual(expected);
        await page.getByTestId('v2-shift').click();
        await expect(page.getByTestId('v2-day')).toHaveText('7');
        expect((await readU10Auto(page)).completed).toBe(1);
        expect((await readU10Auto(page)).auto.enabled).toBe(false);
      });
    }finally{if(!peer.isClosed())await peer.close();}
  });
}

// Reset and stale actions all queue while the initial epoch is displayed.
for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
  test(`old day and market intent cannot cross a confirmed reset at ${viewport.width}px`,async({page,context})=>{
    test.setTimeout(120_000);
    await openU10AutoWorkshop(page,viewport,u10AutoStart);
    const peer=await context.newPage(),town=await context.newPage();
    try{
      await openU10AutoWorkshop(peer,viewport,u10AutoStart);
      await town.setViewportSize(viewport);
      await town.emulateMedia({reducedMotion:'reduce'});
      await town.clock.setFixedTime(u10AutoStart);
      await town.goto('/town/');
      const initial:WorkshopState=await readU10Auto(page);
      expect(initial.day).toBe(1);
      expect(initial.deviceEpoch).toMatch(/^[0-9a-f-]{36}$/);
      const buy=town.getByTestId('town-offer-water').getByRole('button',{name:'购买本日货箱'});
      await expect(buy).toBeEnabled();
      await u10DeviceCompete(context,[
        {tab:page,click:async()=>{
          await u10ConfirmReset(page);
        }},
        {tab:peer,click:()=>u10NativeButton(peer,peer.getByTestId('v2-shift'),'old day shift')},
        {tab:town,click:()=>u10NativeButton(town,buy,'old day purchase')},
      ],initial);
      const restored:WorkshopState=await readU10Auto(page);
      expect(restored.deviceEpoch).toMatch(/^[0-9a-f-]{36}$/);
      expect(restored.deviceEpoch).not.toBe(initial.deviceEpoch);
      expect(restored).toEqual({...resetWorkshop(initial),deviceEpoch:restored.deviceEpoch});
      expect(await readU10Auto(peer)).toEqual(restored);
      await expect(town.getByTestId('world-coins')).toHaveText('100');
      await expect(peer.getByTestId('v2-day')).toHaveText('1');
      await u10NativeButton(town,buy,'fresh purchase');
      const final=buyTownSupply(restored,'water');
      await expect.poll(()=>readU10Auto(town)).toEqual(final);
      expect(await readU10Auto(page)).toEqual(final);
      expect(await readU10Auto(peer)).toEqual(final);
      await town.close();await peer.close();
      await page.reload();await readyU10AutoWorkshop(page);
      expect(await readU10Auto(page)).toEqual(final);
    }finally{
      if(!town.isClosed())await town.close();
      if(!peer.isClosed())await peer.close();
    }
  });
}

// The same user-visible day and reset confirmation must not be reinterpreted
// against a later save just because the exclusive lock was busy.
for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
  test(`two workshop tabs reject stale shifts and confirmed resets at ${viewport.width}px`,async({page,context})=>{
    test.setTimeout(120_000);
    await openU10AutoWorkshop(page,viewport,u10AutoStart);
    const peer=await context.newPage();
    const day=async(value:number)=>{
      for(const tab of [page,peer])await expect(tab.getByTestId('v2-day')).toHaveText(String(value));
    };
    try{
      await openU10AutoWorkshop(peer,viewport,u10AutoStart);
      await day(1);
      const initial:WorkshopState=await readU10Auto(page);
      expect(initial.deviceEpoch).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
      expect(initial).toEqual({...newWorkshop(),deviceEpoch:initial.deviceEpoch});
      expect(await readU10Auto(peer)).toEqual(initial);
      await test.step('same displayed day: two queued shifts, one settlement',async()=>{
        await u10DeviceCompete(context,[
          {tab:page,click:()=>u10NativeButton(page,page.getByTestId('v2-shift'),'first same-day shift')},
          {tab:peer,click:()=>u10NativeButton(peer,peer.getByTestId('v2-shift'),'second same-day shift')},
        ],initial);
        await day(2);
        expect(await readU10Auto(peer)).toEqual(runShift(initial));
      });
      await test.step('confirmed reset waits behind a real shift and cannot erase it',async()=>{
        const before=runShift(initial);
        await u10DeviceCompete(context,[
          {tab:peer,click:()=>u10NativeButton(peer,peer.getByTestId('v2-shift'),'shift before reset')},
          {tab:page,click:async()=>{
            await u10ConfirmReset(page);
          }},
        ],before);
        await day(3);
        expect(await readU10Auto(peer)).toEqual(runShift(before));
      });
      await page.bringToFront();
      await u10NativeButton(page,page.getByTestId('v2-shift'),'fresh shift after reset');
      await day(4);
      expect(await readU10Auto(page)).toEqual(runShift(runShift(runShift(initial))));
      await peer.close();
      await page.reload();
      await expect(page.getByTestId('v2-day')).toHaveText('4');
      expect(await readU10Auto(page)).toEqual(runShift(runShift(runShift(initial))));
    }finally{if(!peer.isClosed())await peer.close();}
  });
}

async function u10ActivatePreciseGrid(tab:Page){
  await expect.poll(async()=>{
    await tab.bringToFront();
    return tab.evaluate(()=>document.visibilityState);
  },{timeout:15_000,message:'U10 precise grid activation'}).toBe('visible');
  const grid=tab.getByTestId('workshop-view-grid');
  if(await grid.isVisible()&&await grid.getAttribute('aria-pressed')!=='true')
    await u10NativeButton(tab,grid,'precise grid');
  await expect(tab.getByTestId('workshop-stage-composition')).toHaveAttribute('data-view','grid');
  const stage=tab.getByTestId('v2-stage');
  await expect(stage).toHaveAttribute('data-presentation-mode','grid');
  await expect(stage).toHaveAttribute('data-pixi-ticker','running');
}
// The scene-first desktop rail hides ALL panels, even in precise grid
// mode. Expand the actual console; only mobile uses its tab strip.
async function u10OpenConsolePanel(tab:Page,mobile:boolean,panel:'roster'|'equipment'){
  await u10ActivatePreciseGrid(tab);
  const panelTab=tab.getByTestId('console-tab-'+panel);
  if(mobile){
    if(await panelTab.getAttribute('aria-pressed')!=='true')
      await u10NativeButton(tab,panelTab,'mobile '+panel);
  }else{
    await expect(panelTab).toBeHidden();
    const shell=tab.getByTestId('next-workshop-shell');
    if(await shell.getAttribute('data-console-layout')!=='expanded')
      await u10NativeButton(tab,tab.getByTestId('workshop-stage-layout-toggle'),'expand desktop console');
    await expect(shell).toHaveAttribute('data-console-layout','expanded');
  }
  await expect(tab.getByTestId('console-'+panel)).toBeVisible({timeout:15_000});
}
async function u10OpenRoster(tab:Page,mobile:boolean){
  await u10OpenConsolePanel(tab,mobile,'roster');
  await expect(tab.getByTestId('v2-worker-brook')).toBeVisible({timeout:15_000});
}
  
// Real Pixi pointer locations: the mobile canvas is a pannable full board.
// Scroll its native viewport before tapping, rather than injecting dispatch.
async function u10DevicePlot(tab:Page,index:number,mobile:boolean){
  await u10ActivatePreciseGrid(tab);
  const stage=tab.getByTestId('v2-stage');
  const canvas=stage.locator('canvas');
  await expect(canvas).toBeVisible();
  const ratioX=((mobile?15:131)+(index%5)*160+73)/(mobile?830:1050);
  const ratioY=((mobile?225:104)+Math.floor(index/5)*160+73)/(mobile?820:645);
  // Match the native button contract: two real foreground hits with only
  // subpixel jitter allowed. The desktop canvas fits the stage; only the
  // mobile camera needs native scrolling. Never retry a plot command.
  let previous:{x:number;y:number;width:number;height:number}|null=null;
  let point={x:0,y:0};
  let lastHit:unknown=null;
  try{
  await expect.poll(async()=>{
    if(await tab.evaluate(()=>document.visibilityState)!=='visible'){
      await tab.bringToFront();
      previous=null;
    }
    const hit=await canvas.evaluate((el,{ratioX,ratioY,mobile})=>{
      const stage=el.parentElement!;
      if(mobile){
        const left=Math.max(0,Math.min(stage.scrollWidth-stage.clientWidth,el.clientWidth*ratioX-stage.clientWidth/2));
        const top=Math.max(0,Math.min(stage.scrollHeight-stage.clientHeight,el.clientHeight*ratioY-stage.clientHeight/2));
        if(Math.abs(stage.scrollLeft-left)>1)stage.scrollLeft=left;
        if(Math.abs(stage.scrollTop-top)>1)stage.scrollTop=top;
      }
      const rect=el.getBoundingClientRect();
      const x=rect.left+rect.width*ratioX,y=rect.top+rect.height*ratioY;
      const visibility=document.visibilityState;
      const target=document.elementFromPoint(x,y);
      const mode=stage.dataset.presentationMode,ticker=stage.dataset.pixiTicker;
      const inViewport=x>=0&&x<innerWidth&&y>=0&&y<innerHeight;
      const ready=visibility==='visible'&&rect.width>0&&rect.height>0&&
        mode==='grid'&&ticker==='running'&&inViewport&&target===el;
      return {ready,x,y,width:rect.width,height:rect.height,visibility,mode,ticker,inViewport,
        scrollLeft:stage.scrollLeft,scrollTop:stage.scrollTop,
        hit:target?{tag:target.tagName,testId:target.closest('[data-testid]')?.getAttribute('data-testid'),
          className:target.getAttribute('class')?.slice(0,160)}:null};
    },{ratioX,ratioY,mobile});
    const stable=Boolean(hit.ready&&previous&&
      Math.abs(hit.x-previous.x)<=0.25&&Math.abs(hit.y-previous.y)<=0.25&&
      Math.abs(hit.width-previous.width)<=0.25&&Math.abs(hit.height-previous.height)<=0.25);
    // Prime the real Pixi pointer only after a verified canvas hit.
    if(hit.ready&&!stable)await tab.mouse.move(hit.x,hit.y);
    previous=hit.ready?hit:null;
    if(stable)point={x:hit.x,y:hit.y};
    lastHit={...hit,stable};
    return lastHit;
  },{timeout:15_000,message:`U10 plot ${index} must be visible and stable`}).toMatchObject({stable:true});
  }catch(error){
    await test.info().attach('u10DevicePlot-last-native-hit',{body:JSON.stringify(lastHit,null,2),contentType:'application/json'});
    console.error('u10DevicePlot last native hit:',JSON.stringify(lastHit));
    throw error;
  }
  await tab.mouse.click(point.x,point.y);
}
async function u10DeviceCompete(context:BrowserContext,commands:ReadonlyArray<{tab:Page;click:()=>Promise<void>}>,initial:WorkshopState){
  const holder=await context.newPage();
  const queue=(tab:Page)=>tab.evaluate(async name=>{
    const q=await navigator.locks.query();
    return {held:(q.held??[]).filter(l=>l.name===name).length,pending:(q.pending??[]).filter(l=>l.name===name).length};
  },WORKSHOP_SAVE_LOCK);
  try{
    await holder.route('**/u10-device-lock',route=>route.fulfill({
      contentType:'text/html',body:'<!doctype html><title>U10 device lock</title>'
    }));
    await holder.goto('/u10-device-lock');
    await holder.evaluate(name=>new Promise<void>((ready,reject)=>{
      void navigator.locks.request(name,()=>new Promise<void>(()=>ready())).catch(reject);
    }),WORKSHOP_SAVE_LOCK);
    for(const [i,{tab,click}] of commands.entries()){
      await tab.bringToFront();
      await click();
      await expect.poll(()=>queue(tab),{timeout:15_000}).toEqual({held:1,pending:i+1});
    }
    expect(await readU10Auto(commands[commands.length-1].tab)).toEqual(initial);
    await holder.close();
    await expect.poll(async()=>{
      for(const {tab} of commands)await tab.bringToFront();
      return queue(commands[commands.length-1].tab);
    },{timeout:15_000}).toEqual({held:0,pending:0});
  }finally{if(!holder.isClosed())await holder.close();}
}
const u10DeviceSeed=(tab:Page,state:WorkshopState)=>tab.addInitScript(({key,raw})=>{
  if(localStorage.getItem(key)===null)localStorage.setItem(key,raw);
},{key:WORKSHOP_SAVE_KEY,raw:JSON.stringify(state)});
for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
  const mobile=viewport.width===390;
  for(const competing of ['upgrade','salvage'] as const){
    test(`old ${competing} cannot reinterpret a concurrently upgraded machine at ${viewport.width}px`,async({page,context})=>{
      test.setTimeout(120_000);
      const initial={...newWorkshop(),coins:300,completed:3};
      await u10DeviceSeed(page,initial);
      await openU10AutoWorkshop(page,viewport,u10AutoStart);
      const peer=await context.newPage();
      try{
        await openU10AutoWorkshop(peer,viewport,u10AutoStart);
        for(const tab of [page,peer]){
          await u10DevicePlot(tab,5,mobile);
          await expect(tab.getByTestId('v2-upgrade')).toBeEnabled();
          await expect(tab.getByTestId('v2-salvage')).toBeVisible();
        }
        await u10DeviceCompete(context,[
          {tab:page,click:()=>u10NativeButton(page,page.getByTestId('v2-upgrade'),'first upgrade')},
          {tab:peer,click:()=>u10NativeButton(peer,peer.getByTestId('v2-'+competing),'stale '+competing)},
        ],initial);
        const expected=upgradeMachine(initial,5);
        expect(expected.coins).toBe(260);
        expect(expected.tiles[5]?.level).toBe(2);
        await expect.poll(()=>readU10Auto(peer)).toEqual(expected);
        for(const tab of [page,peer])await expect(tab.getByTestId('v2-coins')).toHaveText('260');
        // A new quote is valid only after the stale selection has cleared
        // and the real upgraded machine is selected again.
        await peer.bringToFront();
        await expect(peer.getByTestId('v2-salvage')).toBeHidden();
        // Retain both original grid selections and both contested commands.
        // On desktop, independently confirm the NEW quote via the player's
        // real panorama station/context panel, as in the same-shape case.
        // This is not evidence that every Pixi re-selection is reliable.
        if(mobile)await u10DevicePlot(peer,5,true);
        else{
          await u10NativeButton(peer,peer.getByTestId('workshop-view-cinematic'),'open fresh station quote');
          const station=peer.getByTestId('workshop-cinematic-machine-well');
          await expect(station).toHaveAttribute('data-plot','5');
          await expect(station).toHaveAttribute('data-level','2');
          await station.click();
          await expect(station).toHaveAttribute('aria-pressed','true');
          await expect(peer.getByTestId('workshop-context-panel')).toContainText('水汽泵 · Lv.2');
        }
        await expect(peer.getByTestId('v2-next-step')).toContainText('选中 06 号地块');
        await expect(peer.getByTestId('v2-upgrade')).toContainText('升级 Lv.2 → 3');
        const freshButton=peer.getByTestId('v2-'+competing);
        await expect(freshButton).toBeEnabled();
        if(mobile)await u10NativeButton(peer,freshButton,'fresh '+competing);
        else await freshButton.click();
        const fresh=competing==='upgrade'?upgradeMachine(expected,5):salvageMachine(expected,5);
        await expect(peer.getByTestId('v2-status')).toContainText(competing==='upgrade'?'已改造':'已回收');
        await expect.poll(()=>readU10Auto(peer)).toEqual(fresh);
        await page.close();
        await peer.reload();
        await expect(peer.getByTestId('v2-coins')).toHaveText(String(fresh.coins));
        expect(await readU10Auto(peer)).toEqual(fresh);
      }finally{await peer.close();}
    });
  }
  test(`queued assignment cannot silently target a moved machine at ${viewport.width}px`,async({page,context})=>{
    test.setTimeout(120_000);
    const initial=newWorkshop();
    await u10DeviceSeed(page,initial);
    await openU10AutoWorkshop(page,viewport,u10AutoStart);
    const peer=await context.newPage();
    try{
      await openU10AutoWorkshop(peer,viewport,u10AutoStart);
      await u10DevicePlot(page,5,mobile);
      await expect(page.getByTestId('v2-next-step')).toContainText('选中 06 号地块');
      await expect(page.getByTestId('v2-move')).toBeEnabled();
      await u10NativeButton(page,page.getByTestId('v2-move'),'move device');
      await expect(page.getByTestId('v2-move')).toHaveAttribute('aria-pressed','true');
      await expect(page.getByTestId('v2-next-step')).toContainText('移动设备：再选一个空格');
      await u10OpenRoster(peer,mobile);
      await u10NativeButton(peer,peer.getByTestId('v2-worker-brook'),'choose Brook');
      await expect(peer.getByTestId('v2-worker-brook')).toHaveAttribute('aria-pressed','true');
      await u10DeviceCompete(context,[
        {tab:page,click:()=>u10DevicePlot(page,6,mobile)},
        {tab:peer,click:()=>u10DevicePlot(peer,5,mobile)},
      ],initial);
      const moved=moveMachine(initial,5,6);
      expect(moved.tiles[5]).toBeNull();
      expect(moved.tiles[6]?.worker).toBeNull();
      await expect.poll(()=>readU10Auto(peer)).toEqual(moved);
      // A new explicit assignment is only meaningful after both runtime
      // boards have actually consumed the moved snapshot, not just storage.
      for(const tab of [page,peer]){
        await tab.bringToFront();
        await expect(tab.locator('#summary')).toContainText('7:水汽泵');
        await expect(tab.locator('#summary')).not.toContainText('6:水汽泵');
      }
      await u10OpenRoster(peer,mobile);
      await expect(peer.getByTestId('v2-worker-brook')).toHaveAttribute('aria-pressed','false');
      await u10NativeButton(peer,peer.getByTestId('v2-worker-brook'),'choose Brook');
      await expect(peer.getByTestId('v2-worker-brook')).toHaveAttribute('aria-pressed','true');
      await expect(peer.getByTestId('v2-next-step')).toHaveText('待派工：泉泡');
      await u10DevicePlot(peer,6,mobile);
      const assigned=assignWorker(moved,'brook',6);
      await expect.poll(()=>readU10Auto(peer)).toEqual(assigned);
      await expect(peer.locator('#summary')).toContainText('7:水汽泵 泉泡');
      expect(await readU10Auto(page)).toEqual(assigned);
      await page.close();
      await peer.reload();
      await expect(peer.getByTestId('v2-coins')).toHaveText(String(initial.coins));
      expect(await readU10Auto(peer)).toEqual(assigned);
    }finally{await peer.close();}
  });
}

async function u10InstallMissedNotifications(page:Page){
  // Headless Chromium can report both pages visible. Deliberately suppress
  // the actual primary storage event and incidental lifecycle wakes until
  // the explicit pageshow probe. This tests recovery, not OS backgrounding
  // or a genuine BFCache navigation. Never alter saved bytes or visibility.
  await page.addInitScript(key=>{
    const dropping=()=>document.documentElement.dataset.u10DropStorage==='true';
    window.addEventListener('storage',event=>{
      if(event.key!==key||!dropping())return;
      const root=document.documentElement;
      root.dataset.u10DroppedStorage=String(Number(root.dataset.u10DroppedStorage??'0')+1);
      event.stopImmediatePropagation();
    },{capture:true});
    const suppressWake=(event:Event)=>{if(dropping())event.stopImmediatePropagation();};
    window.addEventListener('focus',suppressWake,{capture:true});
    window.addEventListener('pageshow',suppressWake,{capture:true});
    document.addEventListener('visibilitychange',suppressWake,{capture:true});
  },WORKSHOP_SAVE_KEY);
}

// Keep the original quote visible in a second real page through two
// committed device writes. Only notification delivery is fault-injected;
// both economic operations and the stale retry use real game controls.
for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
  test(`same-shape replacement rejects the old device quote at ${viewport.width}px`,async({page,context})=>{
    test.setTimeout(120_000);
    const mobile=viewport.width===390;
    const initial=placeMachine(salvageMachine(newWorkshop(),5),5,'well');
    await u10DeviceSeed(page,initial);
    await u10InstallMissedNotifications(page);
    await openU10AutoWorkshop(page,viewport,u10AutoStart);
    await u10DevicePlot(page,5,mobile);
    await expect(page.getByTestId('v2-salvage')).toBeVisible();
    await page.evaluate(()=>{document.documentElement.dataset.u10DropStorage='true';});
    const peer=await context.newPage();
    try{
      await openU10AutoWorkshop(peer,viewport,u10AutoStart);
      await u10DevicePlot(peer,5,mobile);
      await u10NativeButton(peer,peer.getByTestId('v2-salvage'),'salvage original device');
      const empty=salvageMachine(initial,5);
      await expect.poll(()=>readU10Auto(peer)).toEqual(empty);
      await expect(peer.getByTestId('v2-coins')).toHaveText(String(empty.coins));
      await expect(peer.locator('#summary')).not.toContainText('6:水汽泵');
      await expect(peer.getByTestId('v2-salvage')).toBeHidden();
      await u10OpenConsolePanel(peer,mobile,'equipment');
      await u10NativeButton(peer,peer.getByTestId('v2-build-well'),'choose water pump');
      await expect(peer.getByTestId('v2-build-well')).toHaveAttribute('aria-pressed','true');
      await expect(peer.getByTestId('v2-next-step')).toHaveText('待建造：水汽泵');
      await u10DevicePlot(peer,5,mobile);
      const replaced=placeMachine(empty,5,'well');
      await expect(peer.getByTestId('v2-status')).toContainText('已建造 水汽泵');
      await expect.poll(()=>readU10Auto(peer)).toEqual(replaced);
      expect(replaced.tiles[5]?.instanceId).not.toBe(initial.tiles[5]?.instanceId);
      await expect.poll(()=>page.evaluate(()=>Number(document.documentElement.dataset.u10DroppedStorage??'0')),{timeout:15_000}).toBeGreaterThanOrEqual(2);
      await expect(page.getByTestId('v2-coins')).toHaveText(String(initial.coins));
      await page.bringToFront();
      await u10NativeButton(page,page.getByTestId('v2-salvage'),'reject stale same-shape device');
      await expect(page.getByTestId('v2-status')).toContainText('本次操作未执行');
      expect(await readU10Auto(page)).toEqual(replaced);
      await page.evaluate(()=>{
        delete document.documentElement.dataset.u10DropStorage;
        window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}));
      });
      await expect(page.getByTestId('v2-coins')).toHaveText(String(replaced.coins));
      await expect(page.locator('#summary')).toContainText('6:水汽泵');
      // Desktop offers a real contextual device button as well as the grid.
      // Keep the stale grid quote above; use the other actual entry for the
      // fresh confirmation instead of repeating a missed Pixi pointer.
      if(mobile)await u10DevicePlot(page,5,true);
      else{
        await u10NativeButton(page,page.getByTestId('workshop-view-cinematic'),'open production panorama');
        const station=page.getByTestId('workshop-cinematic-machine-well');
        await expect(station).toHaveAttribute('data-plot','5');
        await u10NativeButton(page,station,'select current water pump');
        await expect(station).toHaveAttribute('aria-pressed','true');
      }
      await u10NativeButton(page,page.getByTestId('v2-salvage'),'confirm current device');
      const final=salvageMachine(replaced,5);
      await expect.poll(()=>readU10Auto(page)).toEqual(final);
      expect(await readU10Auto(peer)).toEqual(final);
      await peer.close();
      await page.reload();
      await readyU10AutoWorkshop(page);
      expect(await readU10Auto(page)).toEqual(final);
    }finally{if(!peer.isClosed())await peer.close();}
  });
}

// No direct writes after initialization. A real build + salvage makes
// the same plot empty again while the first page misses notifications.
for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
  test(`same-epoch empty plot rejects stale construction at ${viewport.width}px`,async({page,context})=>{
    test.setTimeout(120_000);
    const mobile=viewport.width===390;
    const initial:WorkshopState={...newWorkshop(),deviceEpoch:'11111111-1111-4111-8111-111111111111'};
    await u10DeviceSeed(page,initial);
    await u10InstallMissedNotifications(page);
    await openU10AutoWorkshop(page,viewport,u10AutoStart);
    const chooseBuild=async(tab:Page)=>{
      await u10OpenConsolePanel(tab,mobile,'equipment');
      await u10NativeButton(tab,tab.getByTestId('v2-build-well'),'choose water pump');
      await expect(tab.getByTestId('v2-build-well')).toHaveAttribute('aria-pressed','true');
    };
    await chooseBuild(page);
    await page.evaluate(()=>{document.documentElement.dataset.u10DropStorage='true';});
    const peer=await context.newPage();
    try{
      await openU10AutoWorkshop(peer,viewport,u10AutoStart);
      await chooseBuild(peer);
      await u10DevicePlot(peer,6,mobile);
      const built=placeMachine(initial,6,'well');
      await expect.poll(()=>readU10Auto(peer)).toEqual(built);
      await expect(peer.getByTestId('v2-salvage')).toBeVisible();
      await u10NativeButton(peer,peer.getByTestId('v2-salvage'),'clear occupied plot');
      const cleared=salvageMachine(built,6);
      await expect.poll(()=>readU10Auto(peer)).toEqual(cleared);
      expect(cleared.tiles[6]).toBeNull();
      expect(cleared.deviceEpoch).toBe(initial.deviceEpoch);
      expect(cleared.plotOccupancy?.[6]).toBe(2);
      await expect.poll(()=>page.evaluate(()=>Number(document.documentElement.dataset.u10DroppedStorage??'0')),{timeout:15_000}).toBeGreaterThanOrEqual(2);
      await expect(page.getByTestId('v2-coins')).toHaveText(String(initial.coins));
      await expect(page.getByTestId('v2-build-well')).toHaveAttribute('aria-pressed','true');
      await u10DevicePlot(page,6,mobile);
      await expect(page.getByTestId('v2-status')).toContainText('本次操作未执行');
      expect(await readU10Auto(page)).toEqual(cleared);
      await page.evaluate(()=>{
        delete document.documentElement.dataset.u10DropStorage;
        window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}));
      });
      await expect(page.getByTestId('v2-coins')).toHaveText(String(cleared.coins));
      await chooseBuild(page);
      await u10DevicePlot(page,6,mobile);
      const final=placeMachine(cleared,6,'well');
      await expect.poll(()=>readU10Auto(page)).toEqual(final);
      expect(final.plotOccupancy?.[6]).toBe(3);
      expect(await readU10Auto(peer)).toEqual(final);
      await peer.close();
      await page.reload();await readyU10AutoWorkshop(page);
      expect(await readU10Auto(page)).toEqual(final);
    }finally{if(!peer.isClosed())await peer.close();}
  });
}

test('mobile workshop recovers deliberately missed notifications on lifecycle wake without rewinding its current plot',async({page,context})=>{
  test.setTimeout(120_000);
  const viewport={width:390,height:844};
  const initial=newWorkshop();
  await u10DeviceSeed(page,initial);
  await u10InstallMissedNotifications(page);
  await openU10AutoWorkshop(page,viewport,u10AutoStart);
  await expect(page.getByTestId('v2-coins')).toHaveText(String(initial.coins));
  const stage=page.getByTestId('v2-stage');
  const old=await page.evaluate(key=>localStorage.getItem(key),WORKSHOP_SAVE_KEY);
  expect(old).toBe(JSON.stringify(initial));
  await page.evaluate(()=>{document.documentElement.dataset.u10DropStorage='true';});
  const peer=await context.newPage();
  try{
    await peer.setViewportSize(viewport);
    await peer.emulateMedia({reducedMotion:'reduce'});
    await peer.clock.setFixedTime(u10AutoStart);
    await peer.goto('/town/',{waitUntil:'domcontentloaded'});
    await peer.bringToFront();
    await expect(peer.getByTestId('world-coins')).toHaveText(String(initial.coins));
    await peer.getByTestId('town-offer-water').getByRole('button',{name:'购买本日货箱'}).click();
    const expected=buyTownSupply(initial,'water');
    expect(expected.coins).toBe(initial.coins-12);
    await expect(peer.getByTestId('world-coins')).toHaveText(String(expected.coins));
    await expect.poll(()=>readU10Auto(peer)).toEqual(expected);
    await expect.poll(()=>page.evaluate(()=>Number(document.documentElement.dataset.u10DroppedStorage??'0')),{timeout:15_000}).toBeGreaterThan(0);
    // Prove that the listener missed a real committed write, then explicitly
    // deliver the lifecycle wake while the actual page is foregrounded.
    await expect(page.getByTestId('v2-coins')).toHaveText(String(initial.coins));
    expect(await readU10Auto(page)).toEqual(expected);
    await expect.poll(async()=>{
      await page.bringToFront();
      return page.evaluate(()=>document.visibilityState);
    },{timeout:15_000}).toBe('visible');
    await page.evaluate(()=>{
      delete document.documentElement.dataset.u10DropStorage;
      window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}));
    });
    await expect(page.getByTestId('v2-coins')).toHaveText(String(expected.coins));
    await expect(stage).toHaveAttribute('data-last-stock-plots','5');
    await u10DevicePlot(page,5,true);
    await expect(page.getByTestId('v2-salvage')).toBeVisible();
    const current=await page.evaluate(key=>localStorage.getItem(key),WORKSHOP_SAVE_KEY);
    const revisions=await stage.getAttribute('data-plot-revisions');
    const stock=await stage.getAttribute('data-last-stock-plots');
    // A delayed historical payload must neither restore old stock nor erase
    // the player's new selection. Inject notifications only, not outcomes.
    await page.evaluate(({key,old})=>{
      window.dispatchEvent(new StorageEvent('storage',{key,newValue:old}));
      window.dispatchEvent(new StorageEvent('storage',{key,newValue:null}));
      window.dispatchEvent(new Event('moonwork:v2-update'));
      window.dispatchEvent(new Event('pageshow'));
    },{key:WORKSHOP_SAVE_KEY,old});
    await expect(page.getByTestId('v2-salvage')).toBeVisible();
    await expect(page.getByTestId('v2-coins')).toHaveText(String(expected.coins));
    expect(await stage.getAttribute('data-plot-revisions')).toBe(revisions);
    expect(await stage.getAttribute('data-last-stock-plots')).toBe(stock);
    expect(await page.evaluate(key=>localStorage.getItem(key),WORKSHOP_SAVE_KEY)).toBe(current);
    expect(await readU10Auto(page)).toEqual(expected);
    await peer.close();
    await page.reload({waitUntil:'domcontentloaded'});
    await readyU10AutoWorkshop(page);
    await expect(page.getByTestId('v2-coins')).toHaveText(String(expected.coins));
    expect(await readU10Auto(page)).toEqual(expected);
    expect(await page.evaluate(key=>localStorage.getItem(key),WORKSHOP_SAVE_KEY)).toBe(current);
  }finally{if(!peer.isClosed())await peer.close();}
});
