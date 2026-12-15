import {expect,test} from '@playwright/test';
import {INITIAL_GACHA_STATE} from '../src/lib/summon/gacha-engine';
import {CHARACTER_CARDS,characterAbilities,type CollectionState} from '../src/core/character-collection';
import {WORKSHOP_SAVE_LOCK} from '../engine/src/workshop-save-transaction';

test('A05 character gallery displays five human contracts and opens the real summon scene',async({page})=>{
  test.setTimeout(90_000);
  await page.setViewportSize({width:1440,height:900});
  await page.goto('/characters/');
  const gallery=page.getByTestId('painted-worker-gallery');
  await expect(gallery).toBeVisible({timeout:25_000});
  await expect(page.getByTestId('character-gallery-header')).toBeVisible();
  await expect(page.getByTestId('gallery-collected-count')).toContainText('0/5');
  await expect(page.locator('.gothic-summon-shell')).toHaveCount(0);
  const summonLink=page.getByTestId('open-cinematic-summon');
  await expect(summonLink).toHaveCount(1);
  // Native hash navigation must remain same-document in BOTH dev and
  // /monster-apartment/ GitHub Pages deployments, never jumping to site root.
  const nativeTarget=await summonLink.evaluate(el=>{
    const target=new URL((el as HTMLAnchorElement).href);
    return {
      currentPath:window.location.pathname.split('/').filter(Boolean).join('/'),
      targetPath:target.pathname.split('/').filter(Boolean).join('/'),
      hash:target.hash,
      origin:target.origin,
      currentOrigin:window.location.origin,
    };
  });
  expect(nativeTarget.targetPath).toBe(nativeTarget.currentPath);
  expect(nativeTarget.origin).toBe(nativeTarget.currentOrigin);
  expect(nativeTarget.hash).toBe('#summon-screen');
  await expect(gallery.locator('.cg-card')).toHaveCount(5);
  for(const id of ['brook','fern','cinder']){
    const card=page.getByTestId('worker-card-'+id);
    await expect(card).toBeAttached();
    await expect(card).toHaveAttribute('data-owned','false');
    await expect(card).toHaveAttribute('data-art-layout','figure');
    await expect(card).toHaveAttribute('data-art-status','candidate');
    await expect(card.locator('img.cg-card__image')).toBeVisible();
  }
  const columns=await gallery.evaluate(node=>getComputedStyle(node).gridTemplateColumns.split(' ').length);
  expect(columns).toBe(5);
  await page.getByTestId('open-cinematic-summon').click();
  await expect(page).toHaveURL(/\/characters\/?#summon-screen$/);
  await expect(page.getByTestId('gothic-summon-stage')).toBeVisible();
  await page.reload();
  await expect(page.getByTestId('gothic-summon-stage')).toBeVisible();
});

test('incomplete gacha storage blocks summoning without breaking the character scene',async({page})=>{
  const partial='{"version":2,"tickets":999,"history":[],"ownedIds":[]}';
  await page.addInitScript(value=>{
    localStorage.setItem('monster-apartment:gacha-v2',value);
  },partial);
  await page.goto('/characters/#summon-screen');
  await expect(page.getByTestId('gothic-summon-stage')).toBeVisible();
  await expect(page.getByTestId('summon-save-error')).toBeVisible();
  // A rendering fallback is not the player's balance; the corrupt save remains untouched.
  await expect(page.getByTestId('collection-tickets')).toHaveText('—');
  await expect(page.getByTestId('collection-summon')).toBeDisabled();
  await expect(page.getByTestId('collection-summon-ten')).toBeDisabled();
  expect(await page.evaluate(()=>localStorage.getItem('monster-apartment:gacha-v2')))
    .toBe(partial);
});

test('canonical summon archive forges and equips a real item without a duplicate gacha',async({page})=>{
  await page.goto('/characters/#summon-screen');
  await expect(page.getByTestId('gothic-summon-stage')).toBeVisible();
  await page.evaluate(gacha=>{
    localStorage.setItem('monster-apartment:gacha-v2',JSON.stringify(gacha));
    localStorage.setItem('monster-apartment:character-collection:v1',JSON.stringify({
      version:1,draws:['brook-tide'],shards:3,inventory:[],equipped:{}
    }));
  },{...INITIAL_GACHA_STATE,totalSummons:2,ownedIds:['brook-tide']});
  await page.reload();
  await page.getByRole('button',{name:'查看已收录契约、首饰和装备'}).click();
  const archive=page.getByRole('dialog',{name:'角色契约图鉴与装备锻造'});
  await expect(archive).toBeVisible();
  await expect(archive.getByTestId('collection-card-brook-tide')).toContainText('已收录');
  await expect(archive.getByTestId('collection-equip-target')).toHaveValue('brook');
  await archive.getByTestId('collection-gear-moon-pendant').click();
  await expect(archive.getByTestId('collection-shards')).toHaveText('1');
  await archive.getByTestId('collection-equip-moon-pendant').click();
  await expect(archive.getByTestId('collection-forge-feedback')).toContainText('属性已更新');
  // The archive remains mounted while hidden, retaining the chosen resident
  // and truthful feedback instead of remounting empty state.
  await archive.getByRole('button',{name:'返回契约大厅'}).click();
  await expect(archive).toHaveCount(0);
  await page.getByRole('button',{name:'查看已收录契约、首饰和装备'}).click();
  await expect(archive.getByTestId('collection-equip-target')).toHaveValue('brook');
  await expect(archive.getByTestId('collection-forge-feedback')).toContainText('属性已更新');
  await page.goto('/characters/');
  await page.getByRole('button',{name:/选择泉泡/}).click();
  await page.getByRole('tab',{name:'详情'}).click();
  await expect(page.getByTestId('life-equipped-brook')).toContainText('月纹吊坠');
  await expect(page.getByTestId('gallery-collected-count')).toContainText('1/5');
});

test('collected YueSha opens the real full-body artwork at desktop and mobile sizes',async({page})=>{
  test.setTimeout(90_000);
  await page.goto('/characters/#summon-screen');
  await expect(page.getByTestId('gothic-summon-stage')).toBeVisible({timeout:25_000});
  await page.evaluate(()=>localStorage.setItem('monster-apartment:character-collection:v1',
    JSON.stringify({version:1,draws:['yuesha-eclipse'],shards:0,inventory:[],equipped:{}})));
  await page.reload();
  const openGallery=page.getByRole('button',{name:'查看已收录契约、首饰和装备'});
  await openGallery.click();
  const archive=page.getByRole('dialog',{name:'角色契约图鉴与装备锻造'});
  await expect(archive.getByTestId('collection-card-yuesha-eclipse')).toContainText('已收录');
  await expect(archive.getByTestId('collection-view-art-yuesha-eclipse')).toBeVisible();
  await expect(archive.getByTestId('collection-view-art-yuesha-vow')).toHaveCount(0);
  await archive.getByTestId('collection-view-art-yuesha-eclipse').click();
  const viewer=archive.getByTestId('collection-art-view');
  await expect(viewer).toBeVisible();
  const illustration=viewer.getByTestId('collection-art-image');
  await expect.poll(()=>illustration.evaluate(el=>{
    const img=el as HTMLImageElement;
    return img.complete?{width:img.naturalWidth,height:img.naturalHeight,
      path:new URL(img.currentSrc).pathname,fit:getComputedStyle(img).objectFit}:null;
  }),{timeout:15000}).toMatchObject({
    width:1086,height:1448,fit:'contain',
    path:expect.stringMatching(/\/art\/characters\/yuesha\/cg-eclipse-candidate\.webp$/),
  });
  await page.screenshot({path:'test-results/desktop-yuesha-collection-art.png',animations:'disabled'});
  await page.setViewportSize({width:390,height:844});
  await expect(viewer).toBeVisible();
  const mobile=await viewer.evaluate(el=>({
    viewport:document.documentElement.clientWidth,
    contentWidth:el.getBoundingClientRect().width,
    overflow:document.documentElement.scrollWidth-innerWidth,
  }));
  expect(mobile.contentWidth).toBeLessThanOrEqual(mobile.viewport);
  expect(mobile.overflow).toBeLessThanOrEqual(2);
  await page.screenshot({path:'test-results/mobile-yuesha-collection-art.png',animations:'disabled'});
  await archive.getByTestId('collection-art-back').click();
  await expect(viewer).toHaveCount(0);
  await expect(archive.getByTestId('collection-equip-target')).toBeVisible();
  await archive.getByRole('button',{name:'返回契约大厅'}).click();
  await expect(archive).toHaveCount(0);
});

test('an acquired heroine can be visited directly from the real collection, then return',async({page})=>{
  test.setTimeout(90_000);
  await page.goto('/characters/#summon-screen');
  await expect(page.getByTestId('gothic-summon-stage')).toBeVisible();
  await page.evaluate(()=>localStorage.setItem('monster-apartment:character-collection:v1',JSON.stringify({
    version:1,draws:['brook-tide'],shards:1,inventory:[],equipped:{}
  })));
  await page.reload();
  await page.getByRole('button',{name:'查看已收录契约、首饰和装备'}).click();
  const archive=page.getByRole('dialog',{name:'角色契约图鉴与装备锻造'});
  await expect(archive.getByTestId('collection-visit-brook-tide')).toBeVisible();
  // Link must resolve through Next's basePath in both dev and GitHub Pages.
  const roomLink=await archive.getByTestId('collection-visit-brook-tide').evaluate(el=>{
    const link=new URL((el as HTMLAnchorElement).href);
    const base=window.location.pathname.split('/characters')[0];
    return {origin:link.origin,currentOrigin:window.location.origin,
      targetPath:link.pathname,base,search:link.search};
  });
  expect(roomLink.origin).toBe(roomLink.currentOrigin);
  // Dev may omit the trailing slash; Pages static export uses one.
  expect(roomLink.targetPath.replace(/\/$/,'')).toBe(roomLink.base+'/characters');
  expect(roomLink.search).toBe('?visit=brook');
  await expect(archive.getByTestId('collection-visit-cinder-ember')).toHaveCount(0);
  await archive.getByTestId('collection-visit-brook-tide').click();
  await expect(page).toHaveURL(/\/characters\/?\?visit=brook$/);
  await expect(page.getByTestId('worker-private-room-brook')).toBeVisible();
  await page.getByRole('button',{name:'离开泉泡的房间'}).click();
  await expect(page).toHaveURL(/\/characters\/?$/);
  await expect(page.getByTestId('painted-worker-gallery')).toBeVisible();
});

test('PC Web room deep links stay in sync across in-app route changes and browser Back',async({page})=>{
  test.setTimeout(90_000);
  await page.setViewportSize({width:1440,height:900});
  await page.goto('/characters/');
  await expect(page.getByTestId('painted-worker-gallery')).toBeVisible();

  // A gallery quick action now uses a canonical, shareable URL.
  await page.getByTestId('visit-worker-room-brook').click();
  await expect(page).toHaveURL(/\/characters\/?\?visit=brook$/);
  await expect(page.getByTestId('worker-private-room-brook')).toBeVisible();

  // Use the documented *external* History API form (null state).
  // Reusing window.history.state copies Next's private __NA marker and
  // intentionally bypasses its useSearchParams synchronization.
  // A same-page query change must replace Brook's modal with Fern's room.
  await page.evaluate(()=>window.history.pushState(null,'','?visit=fern'));
  await expect(page).toHaveURL(/\/characters\/?\?visit=fern$/);
  await expect(page.getByTestId('worker-private-room-fern')).toBeVisible();
  await expect(page.getByTestId('worker-private-room-brook')).toHaveCount(0);

  await page.goBack();
  await expect(page.getByTestId('worker-private-room-brook')).toBeVisible();
  await expect(page.getByTestId('worker-private-room-fern')).toHaveCount(0);

  await page.getByRole('button',{name:'离开泉泡的房间'}).click();
  await expect(page).toHaveURL(/\/characters\/?$/);
  await expect(page.getByTestId('worker-private-room-brook')).toHaveCount(0);
  await page.getByTestId('visit-worker-room-cinder').click();
  await expect(page.getByTestId('worker-private-room-cinder')).toBeVisible();
  await expect(page).toHaveURL(/\/characters\/?\?visit=cinder$/);
});

test('corrupt collections remain untouched and cannot award cards',async({page})=>{
  await page.goto('/characters/#summon-screen');
  await expect(page.getByTestId('gothic-summon-stage')).toBeVisible();
  // Keep a valid no-draw summon save to exercise the existing explicit
  // collection-error path separately from the missing-peer guard.
  await page.evaluate(gacha=>{
    localStorage.setItem('monster-apartment:gacha-v2',JSON.stringify(gacha));
    localStorage.setItem('monster-apartment:character-collection:v1','{bad-original');
  },INITIAL_GACHA_STATE);
  await page.reload();
  await expect(page.getByTestId('collection-summon')).toBeDisabled();
  await expect(page.getByTestId('collection-summon-ten')).toBeDisabled();
  await expect(page.getByText(/角色收藏存档已损坏或不可用/)).toBeVisible();
  await expect(page.getByTestId('collection-reveal')).toHaveCount(0);
  expect(await page.evaluate(()=>localStorage.getItem('monster-apartment:gacha-v2'))).toBe(JSON.stringify(INITIAL_GACHA_STATE));
  expect(await page.evaluate(()=>localStorage.getItem('monster-apartment:character-collection:v1')))
    .toBe('{bad-original');
});

test('390px human character gallery fits without horizontal overflow',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/characters/');
  const gallery=page.getByTestId('painted-worker-gallery');
  await expect(gallery).toBeVisible();
  const result=await gallery.evaluate(el=>({
    spill:document.documentElement.scrollWidth-innerWidth,
    scrollable:el.scrollWidth>el.clientWidth,
  }));
  expect(result.spill).toBeLessThanOrEqual(2);
  expect(result.scrollable).toBe(true);
  await page.getByTestId('open-cinematic-summon').click();
  await expect(page.getByTestId('gothic-summon-stage')).toBeVisible();
});

for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
  test(`I03 story rooms and covenant ownership stay independent at ${viewport.width}px`,async({page})=>{
    test.setTimeout(120_000);
    await page.setViewportSize(viewport);
    const collectionKey='monster-apartment:character-collection:v1';
    const loreKey='monster-apartment:character-life:v1';
    const readCollection=()=>page.evaluate(key=>localStorage.getItem(key),collectionKey);
    const readVisits=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)||'{}').visited,loreKey);
    await page.goto('/characters/');
    const empty=JSON.stringify({version:1,draws:[],shards:0,inventory:[],equipped:{}});
    await page.evaluate(({key,raw})=>localStorage.setItem(key,raw),{key:collectionKey,raw:empty});
    const visited:string[]=[];
    for(const id of ['yuesha','brook','fern','cinder']){
      await page.goto((id==='yuesha'?'/apartment/':'/characters/')+'?visit='+id);
      await expect(page.getByTestId(id==='yuesha'?'yuesha-private-room':'worker-private-room-'+id)).toBeVisible();
      visited.push(id);
      await expect.poll(readVisits).toEqual(visited);
      expect(await readCollection()).toBe(empty);
    }
    // Controlled ownership fixtures isolate room access from random draw outcomes.
    // The production settlement path is covered by the existing gacha tests.
    for(const draws of [['yuesha-vow'],['yuesha-vow','yuesha-eclipse']]){
      const raw=JSON.stringify({version:1,draws,shards:0,inventory:[],equipped:{}});
      await page.evaluate(({key,raw})=>localStorage.setItem(key,raw),{key:collectionKey,raw});
      await page.goto('/characters/');
      await expect(page.getByTestId('gallery-collected-count')).toHaveText(draws.length+'/5');
      await expect(page.getByTestId('character-gallery-header')).toContainText('房间拜访无需抽卡');
      for(const key of ['yuesha-vow','yuesha-eclipse']){
        const card=page.getByTestId('gallery-card-'+key);
        await expect(card).toHaveAttribute('data-owned',String(draws.includes(key)));
        await card.getByRole('button',{name:/^选择/}).click();
        const link=page.getByRole('link',{name:'进入房间',exact:true});
        const target=await link.evaluate(el=>{
          const url=new URL((el as HTMLAnchorElement).href);
          const base=window.location.pathname.replace(/\/characters\/?$/,'');
          return {path:url.pathname,search:url.search,origin:url.origin,currentOrigin:window.location.origin,base};
        });
        expect(target.origin).toBe(target.currentOrigin);
        expect(target.path.replace(/\/$/,'')).toBe(target.base+'/apartment');
        expect(target.search).toBe('?visit=yuesha');
      }
      await page.getByRole('link',{name:'进入房间',exact:true}).click();
      await expect(page.getByTestId('yuesha-private-room')).toBeVisible();
      await expect.poll(readVisits).toEqual(visited);
      expect(await readCollection()).toBe(raw);
    }
  });
}

for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
  test(`I06 invalid collection cannot present missing summon as starter at ${viewport.width}px`,async({page})=>{
    await page.setViewportSize(viewport);
    await page.addInitScript(()=>{
      localStorage.removeItem('monster-apartment:gacha-v2');
      localStorage.setItem('monster-apartment:character-collection:v1','{"version":999}');
    });
    await page.goto('/characters/#summon-screen');
    await expect(page.getByTestId('gothic-summon-stage')).toBeVisible();
    await expect(page.getByTestId('summon-save-error')).toBeVisible();
    await expect(page.getByTestId('collection-tickets')).toHaveText('—');
    await expect(page.getByTestId('collection-summon')).toBeDisabled();
    await expect(page.getByTestId('collection-summon-ten')).toBeDisabled();
    expect(await page.evaluate(()=>[
      localStorage.getItem('monster-apartment:gacha-v2'),
      localStorage.getItem('monster-apartment:character-collection:v1'),
      localStorage.getItem('monster-apartment:summon-settlement:v1'),
    ])).toEqual([null,'{"version":999}',null]);
    await page.screenshot({path:`test-results/i06-invalid-collection-${viewport.width}.png`,animations:'disabled'});
  });
}


for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
  test(`I06 committed summon with denied journal cleanup cannot be repeated at ${viewport.width}px`,async({page})=>{
    test.setTimeout(90_000);
    await page.setViewportSize(viewport);
    await page.goto('/characters/#summon-screen');
    await expect(page.getByTestId('gothic-summon-stage')).toBeVisible();
    await page.evaluate(gacha=>{
      localStorage.setItem('monster-apartment:gacha-v2',JSON.stringify(gacha));
      localStorage.setItem('monster-apartment:character-collection:v1',JSON.stringify({version:1,draws:[],shards:0,inventory:[],equipped:{}}));
    },INITIAL_GACHA_STATE);
    await page.reload();
    await expect(page.getByTestId('collection-tickets')).toHaveText('3');
    await page.evaluate(()=>{
      const remove=Storage.prototype.removeItem;
      Storage.prototype.removeItem=function(key){
        if(key==='monster-apartment:summon-settlement:v1')throw Error('I06 fault: cleanup denied');
        return remove.call(this,key);
      };
    });
    await page.getByTestId('collection-summon').click();
    await expect(page.getByText('召唤结算暂未确认；请刷新核对余额与历史，不要重复召唤。')).toBeVisible();
    await expect(page.getByTestId('collection-summon')).toBeDisabled();
    await expect(page.getByTestId('collection-summon-ten')).toBeDisabled();
    const snapshot=()=>page.evaluate(()=>({
      gacha:localStorage.getItem('monster-apartment:gacha-v2'),
      collection:localStorage.getItem('monster-apartment:character-collection:v1'),
      journal:localStorage.getItem('monster-apartment:summon-settlement:v1'),
    }));
    const committed=await snapshot();
    expect(committed.journal).not.toBeNull();
    expect(JSON.parse(committed.gacha!)).toMatchObject({tickets:2,totalSummons:1});
    expect(JSON.parse(committed.collection!).draws).toHaveLength(1);
    await page.screenshot({path:`test-results/i06-summon-pending-${viewport.width}.png`,animations:'disabled'});
    // Reload removes the injected exception; recovery confirms the already
    // committed pair and cleans the journal without rerolling the draw.
    await page.reload();
    await expect(page.getByTestId('collection-tickets')).toHaveText('2');
    await expect.poll(snapshot).toEqual({...committed,journal:null});
  });
}

for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
  test(`I09 real summon, competing forge and equipped attributes at ${viewport.width}px`,async({page,context})=>{
    test.setTimeout(120_000);
    const key='monster-apartment:character-collection:v1';
    await page.setViewportSize(viewport);
    await page.goto('/characters/#summon-screen');
    await expect(page.getByTestId('gothic-summon-stage')).toBeVisible();
    await page.evaluate(gacha=>{
      localStorage.setItem('monster-apartment:gacha-v2',JSON.stringify(gacha));
      localStorage.setItem('monster-apartment:gothic-motion-reduced','1');
    },{...INITIAL_GACHA_STATE,tickets:10,pityCountdown:1});
    await page.reload();
    await page.getByTestId('collection-summon-ten').click();
    await expect(page.getByTestId('collection-reveal-award')).toHaveCount(10,{timeout:30000});
    await page.getByTestId('collection-reveal-view-collection').click();
    const archive=page.getByRole('dialog',{name:'角色契约图鉴与装备锻造'});
    const read=()=>page.evaluate(key=>localStorage.getItem(key),key);
    const original=JSON.parse((await read())!) as CollectionState;
    const gacha=await page.evaluate(()=>localStorage.getItem('monster-apartment:gacha-v2'));
    expect(original.draws).toHaveLength(10);
    expect(original.shards).toBeGreaterThanOrEqual(10);
    const peer=await context.newPage();
    try{
      await peer.setViewportSize(viewport);
      await peer.goto('/characters/#summon-screen');
      await peer.getByRole('button',{name:'查看已收录契约、首饰和装备'}).click();
      const other=peer.getByRole('dialog',{name:'角色契约图鉴与装备锻造'});
      for(const dialog of [archive,other])await expect(dialog.getByTestId('collection-shards')).toHaveText(String(original.shards));
      await page.evaluate(lock=>new Promise<void>((ready,reject)=>{
        void navigator.locks.request(lock,()=>new Promise<void>(release=>{
          window.addEventListener('i09-release-forge-lock',()=>release(),{once:true});
          ready();
        })).catch(reject);
      }),WORKSHOP_SAVE_LOCK);
      try{
        await Promise.all([archive,other].map(dialog=>dialog.getByTestId('collection-gear-moon-pendant').click()));
        await expect.poll(()=>page.evaluate(async lock=>(await navigator.locks.query()).pending?.filter(x=>x.name===lock).length??0,WORKSHOP_SAVE_LOCK)).toBeGreaterThanOrEqual(2);
        expect(JSON.parse((await read())!)).toEqual(original);
      }finally{await page.evaluate(()=>window.dispatchEvent(new Event('i09-release-forge-lock')));}
      for(const dialog of [archive,other]){
        await expect(dialog.getByTestId('collection-shards')).toHaveText(String(original.shards-2));
        await expect(dialog.getByTestId('collection-gear-moon-pendant')).toBeDisabled();
      }
      const card=CHARACTER_CARDS.find(c=>original.draws.includes(c.key))!;
      await archive.getByTestId('collection-equip-target').selectOption(card.character);
      await archive.getByTestId('collection-equip-moon-pendant').click();
      await expect(archive.getByTestId('collection-forge-feedback')).toContainText('属性已更新');
      const equipped=JSON.parse((await read())!) as CollectionState;
      expect(equipped.inventory).toEqual(['moon-pendant']);
      expect(equipped.equipped[card.character]?.jewelry).toBe('moon-pendant');
      expect(equipped.shards).toBe(original.shards-2);
      await expect(other.getByTestId('collection-owner-moon-pendant')).not.toHaveText('未穿戴');
      await archive.getByTestId('collection-owner-moon-pendant').scrollIntoViewIfNeeded();
      await page.screenshot({path:`test-results/i09-forge-${viewport.width}.png`,animations:'disabled'});
      const expected=characterAbilities(card.character,equipped);
      expect(expected.spirit).toBe(Math.min(100,characterAbilities(card.character,original).spirit+6));
      await page.goto('/characters/');
      await page.locator(`[data-card-key="${card.key}"]`).click();
      const stat=page.locator('.cg-stat').filter({hasText:'灵能'});
      await expect(stat).toHaveAttribute('aria-label','灵能 '+expected.spirit+' / 100');
      await stat.scrollIntoViewIfNeeded();
      await page.screenshot({path:`test-results/i09-attributes-${viewport.width}.png`,animations:'disabled'});
      await page.getByRole('tab',{name:'详情'}).click();
      await expect(page.getByTestId('life-equipped-'+card.character)).toContainText('月纹吊坠');
      await page.reload();
      expect(JSON.parse((await read())!)).toEqual(equipped);
      expect(await page.evaluate(()=>localStorage.getItem('monster-apartment:gacha-v2'))).toBe(gacha);
    }finally{await peer.close();}
  });
  test(`I09 denied write and uncertain confirmation stop equipment replay at ${viewport.width}px`,async({page})=>{
    test.setTimeout(90000);
    await page.setViewportSize(viewport);
    await page.goto('/characters/#summon-screen');
    const raw=JSON.stringify({version:1,draws:['brook-tide'],shards:6,inventory:[],equipped:{},legacy:'keep'});
    const key='monster-apartment:character-collection:v1';
    await page.evaluate(({key,raw,gacha})=>{
      localStorage.setItem(key,raw);
      localStorage.setItem('monster-apartment:gacha-v2',JSON.stringify(gacha));
    },{key,raw,gacha:{...INITIAL_GACHA_STATE,totalSummons:1,ownedIds:['brook-tide']}});
    await page.reload();
    await page.getByRole('button',{name:'查看已收录契约、首饰和装备'}).click();
    const dialog=page.getByRole('dialog',{name:'角色契约图鉴与装备锻造'});
    await page.evaluate(key=>{
      const write=Storage.prototype.setItem;
      Storage.prototype.setItem=function(k,v){if(k===key)throw Error('I09 write denied');return write.call(this,k,v);};
    },key);
    await dialog.getByTestId('collection-gear-moon-pendant').click();
    await expect(dialog.getByTestId('collection-forge-feedback')).toContainText('未完成');
    expect(await page.evaluate(key=>localStorage.getItem(key),key)).toBe(raw);
    await page.reload();
    await page.getByRole('button',{name:'查看已收录契约、首饰和装备'}).click();
    await page.evaluate(key=>{
      const read=Storage.prototype.getItem,write=Storage.prototype.setItem;
      let fail=false;
      Storage.prototype.getItem=function(k){if(k===key&&fail){fail=false;throw Error('I09 confirmation lost');}return read.call(this,k);};
      Storage.prototype.setItem=function(k,v){write.call(this,k,v);if(k===key)fail=true;};
    },key);
    await dialog.getByTestId('collection-gear-moon-pendant').click();
    await expect(dialog.getByTestId('collection-forge-feedback')).toContainText('暂未确认');
    await expect(dialog.getByTestId('collection-gear-swift-boots')).toBeDisabled();
    await dialog.getByRole('button',{name:'返回契约大厅'}).click();
    await page.getByRole('button',{name:'查看已收录契约、首饰和装备'}).click();
    await expect(dialog.getByTestId('collection-gear-swift-boots')).toBeDisabled();
    const committed=await page.evaluate(key=>localStorage.getItem(key),key);
    expect(JSON.parse(committed!)).toMatchObject({shards:4,inventory:['moon-pendant'],legacy:'keep'});
    await dialog.getByTestId('collection-forge-feedback').scrollIntoViewIfNeeded();
    await page.screenshot({path:`test-results/i09-pending-${viewport.width}.png`,animations:'disabled'});
    await page.reload();
    await page.getByRole('button',{name:'查看已收录契约、首饰和装备'}).click();
    await expect(dialog.getByTestId('collection-shards')).toHaveText('4');
    await expect(dialog.getByTestId('collection-gear-moon-pendant')).toBeDisabled();
    await expect(dialog.getByTestId('collection-gear-swift-boots')).toBeEnabled();
    expect(await page.evaluate(key=>localStorage.getItem(key),key)).toBe(committed);
  });
}

for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
  test(`I09 distinct people compete for one gear and replace slots at ${viewport.width}px`,async({page,context})=>{
    test.setTimeout(120_000);
    const key='monster-apartment:character-collection:v1';
    const gachaKey='monster-apartment:gacha-v2';
    const initial:CollectionState={version:1,draws:['brook-tide','yuesha-vow','yuesha-eclipse'],shards:4,inventory:['moon-pendant','silver-ring'],equipped:{}};
    const gacha=JSON.stringify({...INITIAL_GACHA_STATE,totalSummons:3,ownedIds:initial.draws});
    await page.setViewportSize(viewport);
    await page.goto('/characters/#summon-screen');
    await page.evaluate(({key,gachaKey,initial,gacha})=>{
      localStorage.setItem(key,JSON.stringify(initial));
      localStorage.setItem(gachaKey,gacha);
    },{key,gachaKey,initial,gacha});
    await page.reload();
    const peer=await context.newPage();
    try{
      await peer.setViewportSize(viewport);
      await peer.goto('/characters/#summon-screen');
      for(const tab of [page,peer])await tab.getByRole('button',{name:'查看已收录契约、首饰和装备'}).click();
      const a=page.getByRole('dialog',{name:'角色契约图鉴与装备锻造'});
      const b=peer.getByRole('dialog',{name:'角色契约图鉴与装备锻造'});
      await a.getByTestId('collection-equip-target').selectOption('brook');
      await b.getByTestId('collection-equip-target').selectOption('yuesha');
      // Both real UI commands queue behind the same lock before either can write.
      await page.evaluate(lock=>new Promise<void>((ready,reject)=>{
        void navigator.locks.request(lock,()=>new Promise<void>(release=>{
          window.addEventListener('i09-release-equip-lock',()=>release(),{once:true});
          ready();
        })).catch(reject);
      }),WORKSHOP_SAVE_LOCK);
      const read=async()=>JSON.parse((await page.evaluate(key=>localStorage.getItem(key),key))!) as CollectionState;
      try{
        await Promise.all([a,b].map(dialog=>dialog.getByTestId('collection-equip-moon-pendant').click()));
        await expect.poll(()=>page.evaluate(async lock=>(await navigator.locks.query()).pending?.filter(x=>x.name===lock).length??0,WORKSHOP_SAVE_LOCK)).toBeGreaterThanOrEqual(2);
        expect(await read()).toEqual(initial);
      }finally{await page.evaluate(()=>window.dispatchEvent(new Event('i09-release-equip-lock')));}
      for(const dialog of [a,b])await expect(dialog.getByTestId('collection-forge-feedback')).toContainText('属性已更新');
      const raced=await read();
      const owners=Object.entries(raced.equipped).filter(([,slots])=>slots.jewelry==='moon-pendant');
      expect(owners).toHaveLength(1);
      const winner=owners[0][0] as 'brook'|'yuesha';
      expect(['brook','yuesha']).toContain(winner);
      for(const dialog of [a,b]){
        await expect(dialog.getByTestId('collection-owner-moon-pendant')).toHaveText(winner==='brook'?'泉泡':'月纱');
        await expect(dialog.getByTestId('collection-shards')).toHaveText('4');
      }
      expect(raced.inventory).toEqual(initial.inventory);
      const winnerDialog=winner==='brook'?a:b;
      await winnerDialog.getByTestId('collection-equip-silver-ring').click();
      await expect(winnerDialog.getByTestId('collection-owner-moon-pendant')).toHaveText('未穿戴');
      await expect(winnerDialog.getByTestId('collection-owner-silver-ring')).toHaveText(winner==='brook'?'泉泡':'月纱');
      const replaced=await read();
      expect(replaced.inventory).toEqual(initial.inventory);
      expect(replaced.shards).toBe(4);
      expect(replaced.equipped[winner]?.jewelry).toBe('silver-ring');
      // Verify both real gallery consumers, with a deterministic reference for each.
      await page.goto('/characters/');
      for(const card of ['brook-tide','yuesha-vow','yuesha-eclipse'] as const){
        const actor=card==='brook-tide'?'brook':'yuesha';
        await page.locator(`[data-card-key="${card}"]`).click();
        const spirit=actor==='brook'?87:73;
        await expect(page.locator('.cg-stat').filter({hasText:'灵能'})).toHaveAttribute('aria-label','灵能 '+spirit+' / 100');
        const affinity=(actor==='brook'?83:72)+(actor===winner?4:0);
        await expect(page.locator('.cg-stat').filter({hasText:'亲和'})).toHaveAttribute('aria-label','亲和 '+affinity+' / 100');
        await page.getByRole('tab',{name:'养成'}).click();
        await expect(page.getByTestId('cg-equipped-jewelry')).toContainText(actor===winner?'银辉指环':'可锻造');
      }
      expect(await read()).toEqual(replaced);
      expect(await page.evaluate(key=>localStorage.getItem(key),gachaKey)).toBe(gacha);
    }finally{await peer.close();}
  });
  test(`I09 unreadable gear is not an empty loadout at ${viewport.width}px`,async({page})=>{
    await page.setViewportSize(viewport);
    const key='monster-apartment:character-collection:v1';
    const bad='{"version":999}';
    await page.goto('/characters/');
    await page.evaluate(({key,bad})=>localStorage.setItem(key,bad),{key,bad});
    await page.reload();
    await expect(page.getByTestId('character-gallery-header').getByRole('alert')).toContainText('仅显示基础属性');
    await page.locator('[data-card-key="brook-tide"]').click();
    await page.getByRole('tab',{name:'养成'}).click();
    await expect(page.getByTestId('cg-equipped-jewelry')).toContainText('暂不可确认');
    await expect(page.getByTestId('cg-equipped-equipment')).toContainText('暂不可确认');
    await page.getByRole('tab',{name:'详情'}).click();
    await expect(page.getByTestId('life-profile-brook').getByRole('alert')).toContainText('以下仅为基础属性');
    expect(await page.evaluate(key=>localStorage.getItem(key),key)).toBe(bad);
  });
}
