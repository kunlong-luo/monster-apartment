import {test,expect,type Page} from '@playwright/test';
import {readFile} from 'node:fs/promises';
import {newWorkshop,buyTownSupply,type WorkshopState} from '../engine/src/workshop-engine';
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
  await page.getByRole('button',{name:'关闭月纱对话'}).click();
  await page.getByRole('button',{name:'公寓日志'}).click();
  await page.getByRole('button',{name:'导出旧公寓经营记录'}).click();
  await expect(page.getByRole('status').filter({hasText:'没有旧版公寓经营记录'})).toBeVisible();
  expect(await page.evaluate(key=>localStorage.getItem(key),retiredKey)).toBeNull();
  await page.reload();
  await expect(page.getByTestId('ga-coins')).toHaveText(String(newWorkshop().coins));
  expect(await page.evaluate(key=>localStorage.getItem(key),retiredKey)).toBeNull();
});

// U11: seed once, never on subsequent navigations, so an accidental rewrite
// or deletion cannot be concealed by an init script.
for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
  for(const [kind,raw] of [
    ['normal',' {\r\n  "version":1,"coins":999,"note":"月纱 🌙"\r\n}\n'],
    ['corrupt','{broken-legacy\r\n月纱 🌙\n'],
  ] as const){
    test(`retired ${kind} housing bytes survive download, purchase and reload at ${viewport.width}px`,async({page})=>{
      test.setTimeout(90_000);
      await page.setViewportSize(viewport);
      const initial={...newWorkshop(),coins:200,warehouse:{core:8}};
      const expected=buyTownSupply(initial,'fiber');
      const readRecords=()=>page.evaluate(({worldKey,retiredKey})=>({
        world:localStorage.getItem(worldKey),retired:localStorage.getItem(retiredKey)
      }),{worldKey,retiredKey});
      await page.goto('/apartment/');
      await expect(page.getByTestId('ga-coins')).toHaveText(String(newWorkshop().coins));
      await page.evaluate(({worldKey,retiredKey,initial,raw})=>{
        localStorage.setItem(worldKey,JSON.stringify(initial));
        localStorage.setItem(retiredKey,raw);
      },{worldKey,retiredKey,initial,raw});
      await page.reload();
      await expect(page.getByTestId('ga-coins')).toHaveText('200');
      await expect(page.getByTestId('ga-cores')).toHaveText('8');
      const before=await readRecords();
      expect(before).toEqual({world:JSON.stringify(initial),retired:raw});
      await page.getByRole('button',{name:'公寓日志'}).click();
      const pending=page.waitForEvent('download');
      await page.getByRole('button',{name:'导出旧公寓经营记录'}).click();
      const download=await pending;
      expect(download.suggestedFilename()).toBe('monster-apartment-retired-housing-v1.json');
      const path=await download.path();
      if(!path)throw new Error('Legacy export did not produce a file');
      expect(await readFile(path)).toEqual(Buffer.from(raw,'utf8'));
      await expect(page.getByRole('status').filter({hasText:'已请求导出原始记录'})).toBeVisible();
      expect(await readRecords()).toEqual(before);
      await page.goto('/town/');
      await expect(page.getByTestId('world-coins')).toHaveText('200');
      await page.getByTestId('town-offer-fiber').getByRole('button',{name:'购买本日货箱'}).click();
      await expect(page.getByTestId('world-coins')).toHaveText('176');
      const after=await readRecords();
      expect(JSON.parse(after.world!)).toEqual(expected);
      expect(after.retired).toBe(raw);
      await page.goto('/apartment/');
      await expect(page.getByTestId('ga-coins')).toHaveText('176');
      await page.reload();
      await expect(page.getByTestId('ga-coins')).toHaveText('176');
      expect(await readRecords()).toEqual(after);
    });
  }
}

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

async function u10ReadBackup(tab:Page){
  return tab.evaluate(async key=>{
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
  },worldKey);
}
async function u10SeedTown(tab:Page,initial:WorkshopState){
  await tab.addInitScript(({key,raw})=>{
    if(localStorage.getItem(key)===null)localStorage.setItem(key,raw);
  },{key:worldKey,raw:JSON.stringify(initial)});
}
const u10ReadPrimary=(tab:Page)=>tab.evaluate(key=>JSON.parse(localStorage.getItem(key)!),worldKey);

for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
  test(`failed backup mirror retries the same primary on focus at ${viewport.width}px`,async({page})=>{
    test.setTimeout(90_000);
    await page.setViewportSize(viewport);
    const initial={...newWorkshop(),coins:200,warehouse:{core:8}};
    await u10SeedTown(page,initial);
    await page.goto('/town/');
    await expect(page.getByTestId('world-coins')).toHaveText('200');
    await expect.poll(()=>u10ReadBackup(page),{timeout:15_000}).toEqual(initial);
    // Fail only the existing backup object-store put, not localStorage or
    // the actual town purchase. Keep failing until the player resumes.
    await page.evaluate(()=>{
      const original=IDBObjectStore.prototype.put;
      document.documentElement.dataset.u10BackupFailures='0';
      IDBObjectStore.prototype.put=function(...args:Parameters<IDBObjectStore['put']>){
        if(this.name==='saves'&&this.transaction.db.name==='moonwork-local-v1'){
          const root=document.documentElement;
          root.dataset.u10BackupFailures=String(Number(root.dataset.u10BackupFailures)+1);
          throw new DOMException('Injected backup quota failure','QuotaExceededError');
        }
        return original.apply(this,args);
      };
      window.addEventListener('u10-restore-backup-put',()=>{IDBObjectStore.prototype.put=original;},{once:true});
    });
    await page.getByTestId('town-offer-fiber').getByRole('button',{name:'购买本日货箱'}).click();
    const expected=buyTownSupply(initial,'fiber');
    await expect(page.getByTestId('world-coins')).toHaveText('176');
    await expect.poll(()=>page.locator('html').getAttribute('data-u10-backup-failures'))
      .not.toBe('0');
    expect(await u10ReadPrimary(page)).toEqual(expected);
    expect(await u10ReadBackup(page)).toEqual(initial);
    // A completed readonly transaction also lets the failed write unwind.
    // Resume without any new economic action or changed primary bytes.
    await page.evaluate(()=>{
      window.dispatchEvent(new Event('u10-restore-backup-put'));
      window.dispatchEvent(new Event('focus'));
    });
    await expect.poll(()=>u10ReadBackup(page),{timeout:15_000}).toEqual(expected);
    expect(await u10ReadPrimary(page)).toEqual(expected);
    await page.reload();
    await expect(page.getByTestId('world-coins')).toHaveText('176');
    expect(await u10ReadPrimary(page)).toEqual(expected);
  });

  test(`closing a queued town buyer cancels only its own request at ${viewport.width}px`,async({page,context})=>{
    test.setTimeout(90_000);
    const initial={...newWorkshop(),coins:200,warehouse:{core:8}};
    await page.setViewportSize(viewport);
    await u10SeedTown(page,initial);
    await page.goto('/town/');
    await expect(page.getByTestId('world-coins')).toHaveText('200');
    const peer=await context.newPage(),holder=await context.newPage();
    const queue=()=>holder.evaluate(async name=>{
      const q=await navigator.locks.query();
      return {held:(q.held??[]).filter(l=>l.name===name).length,pending:(q.pending??[]).filter(l=>l.name===name).length};
    },WORKSHOP_SAVE_LOCK);
    try{
      await peer.setViewportSize(viewport);
      await peer.goto('/town/');
      await expect(peer.getByTestId('world-coins')).toHaveText('200');
      await holder.route('**/u10-queued-buyer-holder',route=>route.fulfill({
        contentType:'text/html',body:'<!doctype html><title>U10 lock holder</title>'
      }));
      await holder.goto('/u10-queued-buyer-holder');
      await holder.evaluate(name=>new Promise<void>((ready,reject)=>{
        void navigator.locks.request(name,()=>new Promise<void>(()=>ready())).catch(reject);
      }),WORKSHOP_SAVE_LOCK);
      await peer.bringToFront();
      await peer.getByTestId('town-offer-core').getByRole('button',{name:'购买本日货箱'}).click({timeout:15_000});
      await expect.poll(queue,{timeout:15_000}).toEqual({held:1,pending:1});
      await page.bringToFront();
      await page.getByTestId('town-offer-fiber').getByRole('button',{name:'购买本日货箱'}).click({timeout:15_000});
      await expect.poll(queue,{timeout:15_000}).toEqual({held:1,pending:2});
      await peer.close();
      await expect.poll(queue,{timeout:15_000}).toEqual({held:1,pending:1});
      expect(await u10ReadPrimary(page)).toEqual(initial);
      await holder.close();
      const expected=buyTownSupply(initial,'fiber');
      await expect(page.getByTestId('world-coins')).toHaveText('176');
      await expect(page.getByTestId('market-status')).toContainText('今日交易已完成');
      expect(await u10ReadPrimary(page)).toEqual(expected);
      await expect.poll(()=>page.evaluate(async name=>{
        const q=await navigator.locks.query();
        return [...(q.held??[]),...(q.pending??[])].filter(l=>l.name===name).length;
      },WORKSHOP_SAVE_LOCK),{timeout:15_000}).toBe(0);
      await expect.poll(()=>u10ReadBackup(page),{timeout:15_000}).toEqual(expected);
      await page.reload();
      await expect(page.getByTestId('world-coins')).toHaveText('176');
      expect(await u10ReadPrimary(page)).toEqual(expected);
    }finally{
      if(!peer.isClosed())await peer.close();
      if(!holder.isClosed())await holder.close();
    }
  });
}

// Direct room entry renders the modal and lighting during initial hydration.
for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
  test(`YueSha deep link honors initial and live reduced motion without hydration mismatch at ${viewport.width}px`,async({page})=>{
    const hydration:string[]=[];
    const mismatch=/hydration|hydrated but some attributes|server rendered HTML/i;
    page.on('console',message=>{if(mismatch.test(message.text()))hydration.push(message.text());});
    page.on('pageerror',error=>{if(mismatch.test(error.message))hydration.push(error.message);});
    await page.setViewportSize(viewport);
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.goto('/apartment/?visit=yuesha');
    const dialogue=page.getByRole('dialog',{name:'与月纱交谈'});
    const room=page.getByTestId('yuesha-private-room');
    const light=room.getByTestId('room-story-light');
    await expect(dialogue).toBeFocused();
    await expect(room).toBeVisible();
    await expect(page.getByTestId('ga-coins')).toHaveText(String(newWorkshop().coins));
    await expect(light).toHaveAttribute('data-motion','still');
    await expect(dialogue).toHaveCSS('opacity','1');
    await page.emulateMedia({reducedMotion:'no-preference'});
    await expect(light).toHaveAttribute('data-motion','playing');
    await page.emulateMedia({reducedMotion:'reduce'});
    await expect(light).toHaveAttribute('data-motion','still');
    await dialogue.getByRole('button',{name:'关闭月纱对话'}).click();
    await expect(dialogue).toHaveCount(0);
    await expect(page).toHaveURL(/\\/apartment\\/?$/);
    expect(hydration).toEqual([]);
  });
}
