import {expect,test,type Page} from '@playwright/test';
import {GAME_UI_RELEASE} from '../src/core/game-release';
import {WORKSHOP_SAVE_LOCK} from '../engine/src/workshop-save-transaction';
import {INITIAL_GACHA_STATE} from '../src/lib/summon/gacha-engine';
import {CHARACTER_CARDS} from '../src/core/character-collection';

// Image load/DOM opacity are not proof of compositor output. Use a real
// screenshot and a negative control with only the featured image hidden.
// This is a diagnostic gate for the I04 mobile missing-portrait evidence;
// it must not change game state, add a runtime delay or replace the art.
async function capturePaintedSummonPortrait(page:Page,path:string){
  const portrait=page.getByTestId('summon-featured-portrait');
  const hero=portrait.locator('img');
  await expect(portrait).toHaveAttribute('data-featured-character','yuesha');
  await expect(hero).toHaveCount(1);
  await expect(hero).toHaveAttribute('src',/yuesha-bust-v3/);
  await expect(hero).toBeVisible();
  await expect(hero).toBeInViewport();
  await expect(portrait).toHaveCSS('opacity','1');
  await expect(hero).toHaveCSS('opacity','1');
  const card=page.getByTestId('summon-featured-card-image');
  const background=page.getByTestId('summon-background-painting');
  for(const image of [hero,card,background]){
    await expect.poll(()=>image.evaluate((img:HTMLImageElement)=>img.complete&&img.naturalWidth>0)).toBe(true);
    await image.evaluate((img:HTMLImageElement)=>img.decode());
  }
  await page.evaluate(()=>new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  const box=await hero.boundingBox();
  const viewport=page.viewportSize();
  expect(box).not.toBeNull();
  expect(viewport).not.toBeNull();
  // Central portrait region, clear of the overlaid title and peripheral HUD.
  const x=Math.max(0,Math.ceil(box!.x+box!.width*.22));
  const y=Math.max(0,Math.ceil(box!.y+box!.height*.14));
  const right=Math.min(viewport!.width,Math.floor(box!.x+box!.width*.78));
  const bottom=Math.min(viewport!.height,Math.floor(box!.y+box!.height*.58));
  expect(right-x).toBeGreaterThan(40);
  expect(bottom-y).toBeGreaterThan(40);
  const style='nextjs-portal{display:none!important}';
  const normal=await page.screenshot({path,animations:'disabled',scale:'css',style});
  const without=await page.screenshot({animations:'disabled',scale:'css',
    style:style+'[data-testid="summon-featured-portrait"] img{visibility:hidden!important}'});
  const paintedFraction=await page.evaluate(async({normal,without,x,y,width,height})=>{
    const pixels=async(encoded:string)=>{
      const image=new Image();
      image.src='data:image/png;base64,'+encoded;
      await image.decode();
      const canvas=document.createElement('canvas');
      canvas.width=width;canvas.height=height;
      const ctx=canvas.getContext('2d')!;
      ctx.drawImage(image,x,y,width,height,0,0,width,height);
      return ctx.getImageData(0,0,width,height).data;
    };
    const a=await pixels(normal),b=await pixels(without);
    let changed=0,total=0;
    for(let i=0;i<a.length;i+=4){
      if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>=60)changed++;
      total++;
    }
    return changed/total;
  },{normal:normal.toString('base64'),without:without.toString('base64'),x,y,width:right-x,height:bottom-y});
  console.log('[I04 portrait pixels] '+path+' '+paintedFraction.toFixed(4));
  // A substantial change from hiding just the image demonstrates that the
  // real portrait, rather than merely its DOM node, contributed to the frame.
  // Keep the ordinary screenshot as evidence, never the hidden control.
  expect(paintedFraction,'featured portrait must contribute visible pixels').toBeGreaterThan(.25);
  await expect(hero).toBeVisible();
}

test('the image-guided full-screen summon is a real scene with one persisted pull',async({page})=>{
  test.setTimeout(90_000);
  await page.setViewportSize({width:1440,height:900});
  await page.goto('/characters/#summon-screen');
  await expect(page.getByTestId('gothic-summon-stage')).toBeVisible({timeout:25_000});
  await expect(page.getByTestId('summon-featured-portrait')).toBeVisible();
  await expect(page.getByTestId('game-release')).toContainText(GAME_UI_RELEASE);
  const paintedBackground=page.getByTestId('summon-background-painting');
  await expect(paintedBackground).toBeVisible();
  await expect.poll(()=>paintedBackground.evaluate((image:HTMLImageElement)=>image.naturalWidth)).toBeGreaterThan(0);
  await expect(paintedBackground).toHaveAttribute('src',/workshop-gothic-hall/);
  await expect(paintedBackground).toHaveJSProperty('naturalWidth',1920);
  await expect(paintedBackground).toHaveJSProperty('naturalHeight',1080);
  const defaultPortrait=page.getByTestId('summon-featured-portrait');
  await expect(defaultPortrait).toHaveCSS('opacity','1');
  const defaultImage=defaultPortrait.locator('img');
  await expect(defaultImage).toHaveCount(1);
  await expect(defaultImage).toHaveCSS('opacity','1');
  await expect.poll(()=>defaultImage.evaluate((img:HTMLImageElement)=>img.complete&&img.naturalWidth>0)).toBe(true);
  await page.screenshot({path:'test-results/summon-desktop.png',animations:'disabled',style:'nextjs-portal{display:none!important}'});
  const featuredCardImage=page.getByTestId('summon-featured-card').locator('img').first();
  await expect.poll(()=>featuredCardImage.evaluate((img:HTMLImageElement)=>
    img.complete&&img.naturalWidth>0)).toBe(true);
  await expect(page.getByTestId('summon-featured-card')).toHaveAttribute('data-card-character','yuesha');
  await expect(page.getByTestId('summon-featured-card-tier')).toHaveText('SSR 神话');
  await expect(page.getByTestId('summon-featured-odds')).toContainText('1.00%');
  await expect(page.getByTestId('summon-yuesha-trial')).toBeVisible();
  await expect(page.getByTestId('summon-featured-room-link')).toHaveCount(0);
  await expect(page.getByRole('button',{name:'卡池详情'})).toHaveCount(0);
  await expect(page.getByRole('button',{name:'查看详情'})).toHaveCount(1);
  await expect(page.getByRole('button',{name:'查看档案'})).toHaveCount(0);
  await expect(page.getByRole('button',{name:'查看已收录契约、首饰和装备'})).toHaveCount(1);
  await expect(page.getByRole('navigation',{name:'月影契约世界导航'})).toHaveCount(0);
  await expect(page.getByTestId('scene-navigation-toggle')).toBeVisible();
  await expect(page.getByTestId('collection-tickets')).toHaveText('3');
  await expect(page.getByTestId('collection-odds')).toContainText('1.00%');
  await expect(page.getByTestId('collection-odds')).toContainText('46.00%');
  for(const [id,rarity,rate] of [
    ['yuesha-eclipse','SSR 神话','1.00%'],
    ['yuesha-vow','SSR 传说','5.00%'],
    ['cinder-ember','SR 精英','17.00%'],
    ['fern-spring','R 稀有','31.00%'],
    ['brook-tide','N 常规','46.00%'],
  ] as const){
    await expect(page.getByTestId('summon-odds-'+id)).toContainText(rarity);
    await expect(page.getByTestId('summon-odds-'+id)).toContainText(rate);
  }
  await expect(page.getByTestId('summon-owned-progress')).toHaveText('契约收集进度 0/5');
  await page.getByTestId('summon-available-card').first().click();
  const archive=page.getByRole('dialog',{name:'角色契约图鉴与装备锻造'});
  await expect(archive).toBeVisible();
  await expect(archive.getByTestId('beast-contract-roster')).toBeVisible();
  await expect(archive.locator('[data-beast-art-status="awaiting-independent-cg"]')).toHaveCount(4);
  for(const [id,name] of [['eclipse-dragon','红月深渊龙'],['moon-wolf','皎月霜狼'],
    ['thorn-chimera','荆棘花木奇美拉'],['forge-golem','赤焰熔炉铠兽']] as const)
    await expect(archive.getByTestId('beast-lore-'+id)).toContainText(name);
  await archive.getByRole('button',{name:'返回契约大厅'}).click();
  const pools=page.locator('.summon-pool-item');
  await expect(pools).toHaveCount(5);
  await expect(pools.filter({hasText:'神话 · 月蚀'})).toHaveAttribute('aria-pressed','true');
  await pools.filter({hasText:'红月之邀'}).click();
  await expect(pools.filter({hasText:'红月之邀'})).toHaveAttribute('aria-pressed','true');
  await expect(pools.filter({hasText:'神话 · 月蚀'})).toHaveAttribute('aria-pressed','false');
  await expect(page.getByRole('heading',{name:'红月 · 晚宴之邀'})).toBeVisible();
  for(const [label,hero,beast,rarity,rate] of [
    ['赤焰工坊','cinder','赤焰熔炉铠兽','SR 精英','17.00%'],
    ['荆棘回响','fern','荆棘花木奇美拉','R 稀有','31.00%'],
    ['潮汐来信','brook','皎月霜狼','N 常规','46.00%'],
  ] as const){
    await pools.filter({hasText:label}).click();
    const featured=page.getByTestId('summon-featured-portrait');
    await expect(featured).toHaveAttribute('data-featured-character',hero);
    // The featured figure has character identity; authoritative rarity and
    // odds live on the actual GACHA_CHARACTERS showcase card below.
    await expect(page.getByTestId('summon-featured-card')).toHaveAttribute('data-card-character',hero);
    await expect(page.getByTestId('summon-featured-room-link')).toHaveAttribute('href',new RegExp('visit='+hero));
    await expect(page.getByTestId('summon-yuesha-trial')).toHaveCount(0);
    await expect(page.getByTestId('summon-featured-card')).toContainText(beast);
    await expect(page.getByTestId('summon-featured-card-tier')).toHaveText(rarity);
    await expect(page.getByTestId('summon-featured-odds')).toContainText(rate);
    await expect(page.locator('.summon-cinematic-title')).toContainText(beast);
    const image=featured.locator('img[data-portrait-source="dedicated-heroine"]');
    await expect(image).toBeVisible();
    await expect.poll(()=>image.evaluate(img=>(img as HTMLImageElement).naturalWidth))
      .toBeGreaterThan(0);
    await expect(page.getByTestId('collection-odds')).toContainText('46.00%');
    await expect(featured).toHaveCSS('opacity','1');
    await expect(featured.locator('img')).toHaveCount(1);
    await expect(paintedBackground).toHaveAttribute('src',/workshop-gothic-hall/);
    await page.screenshot({path:'test-results/summon-desktop-'+hero+'.png',animations:'disabled',style:'nextjs-portal{display:none!important}'});
  }
  await pools.filter({hasText:'红月之邀'}).click();
  await page.reload();
  await expect(pools.filter({hasText:'红月之邀'})).toHaveAttribute('aria-pressed','true');
  const ids=await page.getByTestId('summon-available-card').evaluateAll(nodes=>nodes.map(node=>node.getAttribute('data-character-id')));
  expect(ids).toEqual(['yuesha-eclipse','yuesha-vow','cinder-ember','fern-spring','brook-tide']);
  const portraits=page.getByTestId('summon-available-card');
  for(const card of await portraits.all()){
    const face=card.locator('img[data-portrait-source="dedicated-heroin-face"]');
    await expect(face).toBeVisible();
    await expect.poll(()=>face.evaluate(img=>(img as HTMLImageElement).naturalWidth))
      .toBeGreaterThan(0);
  }
  const faces=await portraits.locator('img').evaluateAll(nodes=>
    nodes.map(n=>(n as HTMLImageElement).currentSrc));
  // Two tiers of the same heroine may legitimately have different art.
  // Keep the requirement that the four characters have distinct portraits.
  expect(new Set(faces).size).toBeGreaterThanOrEqual(4);
  await expect(page.getByText('2024/10/24')).toHaveCount(0);
  await page.getByTestId('collection-summon').click();
  await expect(page.getByTestId('collection-reveal')).toBeVisible();
  // Wait for the optional ritual animation; it may have completed already.
  await expect(page.getByTestId('collection-reveal-view-collection')).toBeVisible();
  await expect(page.getByTestId('collection-reveal-award')).toContainText('首次收录');
  await expect(page.getByTestId('collection-reveal-award')).toContainText('+1 锻造碎片');
  await expect(page.getByRole('button',{name:/再抽十次/})).toHaveCount(0);
  await page.getByTestId('collection-reveal-view-collection').click();
  const collected=page.getByRole('dialog',{name:'角色契约图鉴与装备锻造'});
  await expect(collected).toBeVisible();
  await expect(collected.locator('[data-testid^="collection-card-"]')).toHaveCount(5);
  await collected.getByRole('button',{name:'返回契约大厅'}).click();
  const saved=await page.evaluate(()=>{
    const g=JSON.parse(localStorage.getItem('monster-apartment:gacha-v2')||'null');
    const c=JSON.parse(localStorage.getItem('monster-apartment:character-collection:v1')||'null');
    return {tickets:g?.tickets,draws:c?.draws,history:g?.history,shards:c?.shards};
  });
  expect(saved.tickets).toBe(2);
  expect(saved.draws).toHaveLength(1);
  expect(saved.history).toHaveLength(1);
  expect(saved.history[0].characterId).toBe(saved.draws[0]);
  expect(saved.shards).toBeGreaterThanOrEqual(1);
  await expect(page.getByTestId('summon-owned-progress')).toHaveText('契约收集进度 1/5');
  await page.reload();
  await expect(page.getByTestId('collection-tickets')).toHaveText('2');
  await page.getByRole('button',{name:'召唤记录'}).click();
  await expect(page.getByRole('dialog').last()).toContainText('契约召唤历史记录');
});
test('ten-pull card backs can be revealed from keyboard, and collection is accessible afterwards',async({page})=>{
  test.setTimeout(90_000);
  await page.goto('/characters/#summon-screen');
  await expect(page.getByTestId('gothic-summon-stage')).toBeVisible();
  await page.evaluate(()=>{
    const key='monster-apartment:gacha-v2';
    localStorage.setItem(key,JSON.stringify({
      version:2,tickets:10,crystals:0,moonstones:0,pityCountdown:90,
      totalSummons:0,history:[],ownedIds:[],claimedProgressRewards:[],
      activePoolId:'mythic-eclipse'
    }));
  });
  await page.reload();
  await page.getByTestId('collection-summon-ten').click();
  await expect(page.getByTestId('collection-reveal')).toBeVisible();
  await page.getByRole('button',{name:/跳过仪式/}).click();
  const first=page.getByRole('button',{name:'翻开第 1 张契约卡'});
  await expect(first).toBeVisible();
  await first.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button',{name:/已揭晓：/})).toHaveCount(1);
  await page.getByRole('button',{name:'全部翻开'}).click();
  await expect(page.getByTestId('collection-reveal-view-collection')).toBeVisible();
  await expect(page.getByTestId('collection-reveal-award')).toHaveCount(10);
  expect(await page.getByTestId('collection-reveal-award')
    .filter({hasText:'首次收录'}).count()).toBeGreaterThanOrEqual(1);
  expect(await page.getByTestId('collection-reveal-award')
    .filter({hasText:'重复契约'}).count()).toBeGreaterThanOrEqual(5);
  await expect(page.getByRole('button',{name:/再抽十次/})).toHaveCount(0);
  await page.getByTestId('collection-reveal-view-collection').click();
  await expect(page.getByRole('dialog',{name:'角色契约图鉴与装备锻造'})).toBeVisible();
  const state=await page.evaluate(()=>JSON.parse(localStorage.getItem('monster-apartment:gacha-v2')!));
  expect(state.tickets).toBe(0);
  expect(state.totalSummons).toBe(10);
});

test('zero resources cannot mint cards; phone can access the real banners and action',async({page})=>{
  test.setTimeout(90_000);
  await page.setViewportSize({width:390,height:844});
  await page.goto('/characters/#summon-screen');
  await expect(page.getByTestId('gothic-summon-stage')).toBeVisible({timeout:25_000});
  await expect(page.getByTestId('collection-summon')).toBeVisible();
  const before=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
  expect(before).toBeLessThanOrEqual(2);
  await page.evaluate(()=>{
    localStorage.setItem('monster-apartment:gacha-v2',JSON.stringify({
      version:2,tickets:0,crystals:0,moonstones:0,pityCountdown:90,
      totalSummons:0,history:[],ownedIds:[],claimedProgressRewards:[],
      activePoolId:'mythic-eclipse'
    }));
  });
  await page.reload();
  await page.getByTestId('collection-summon').click();
  await expect(page.getByText(/契约信物与血晶不足/)).toBeVisible();
  expect(await page.evaluate(()=>localStorage.getItem('monster-apartment:character-collection:v1')))
    .toBeNull();
  await expect(page.getByTestId('scene-navigation-toggle')).toBeVisible();
});

test('desktop composition preserves the screenshot three-zone balance at 1648px',async({page})=>{
  await page.setViewportSize({width:1648,height:928});
  await page.goto('/characters/#summon-screen');
  await expect(page.getByTestId('gothic-summon-stage')).toBeVisible({timeout:25000});
  const proportions=await page.evaluate(()=>{
    const width=(selector:string)=>document.querySelector(selector)?.getBoundingClientRect().width??0;
    return {
      left:width('.summon-cinematic-pools'),
      center:width('.summon-cinematic-center'),
      right:width('.summon-cinematic-sidebar'),
      viewport:innerWidth,
      overflow:document.documentElement.scrollWidth-innerWidth,
      columns:getComputedStyle(document.querySelector('.summon-cinematic-sidebar')!).gridTemplateColumns
    };
  });
  await expect(page.locator('.summon-cinematic-center-column'))
    .toContainText('单次召唤');
  await expect(page.locator('.summon-cinematic-center-column'))
    .toContainText('十连召唤');
  expect(proportions.left/proportions.viewport).toBeGreaterThan(.16);
  expect(proportions.left/proportions.viewport).toBeLessThan(.21);
  expect(proportions.center/proportions.viewport).toBeGreaterThan(.39);
  expect(proportions.right/proportions.viewport).toBeGreaterThan(.26);
  expect(proportions.right/proportions.viewport).toBeLessThan(.32);
  expect(proportions.columns.split(' ').length).toBe(2);
  expect(proportions.overflow).toBeLessThanOrEqual(2);
});

test('switching pools preserves current currency and never overwrites a corrupt save',async({page})=>{
  await page.goto('/characters/#summon-screen');
  await expect(page.getByTestId('gothic-summon-stage')).toBeVisible();
  await page.evaluate(()=>{
    localStorage.setItem('monster-apartment:gacha-v2',JSON.stringify({
      version:2,tickets:11,crystals:0,moonstones:0,pityCountdown:90,
      totalSummons:0,history:[],ownedIds:[],claimedProgressRewards:[],
      activePoolId:'mythic-eclipse'
    }));
  });
  await page.locator('.summon-pool-item').filter({hasText:'红月之邀'}).click();
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('monster-apartment:gacha-v2')!).tickets)).toBe(11);
  await page.evaluate(()=>localStorage.setItem('monster-apartment:gacha-v2','{corrupt save'));
  await page.reload();
  await expect(page.getByTestId('summon-save-error')).toBeVisible();
  await expect(page.getByTestId('collection-tickets')).toHaveText('—');
  await expect(page.locator('.summon-pool-item').first()).toBeDisabled();
  expect(await page.evaluate(()=>localStorage.getItem('monster-apartment:gacha-v2'))).toBe('{corrupt save');
});

for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
  test('I04 unreadable balances remain unknown on '+viewport.width,async({page})=>{
    await page.setViewportSize(viewport);
    await page.addInitScript(()=>{
      localStorage.setItem('monster-apartment:gacha-v2','{broken gacha');
      localStorage.setItem('monster-apartment:character-collection:v1','{broken collection');
    });
    await page.goto('/');
    await expect(page.getByTestId('lobby-summon-guide-detail')).toContainText('契约记录暂不可用');
    await expect(page.getByTestId('gothic-eclipse-feature')).toHaveAttribute('data-first-contract','false');
    await expect.poll(()=>page.getByTestId('gothic-lobby-painting-image').evaluate(img=>(img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    await page.screenshot({path:'test-results/summon-i04-lobby-unreadable-'+viewport.width+'.png',animations:'disabled',style:'nextjs-portal{display:none!important}'});
    await page.goto('/characters/#summon-screen');
    await expect(page.getByTestId('collection-tickets')).toHaveText('—');
    await expect(page.getByTestId('collection-summon')).toBeDisabled();
    await expect(page.getByTestId('summon-owned-progress')).toContainText('—/5');
    await expect.poll(()=>page.getByTestId('summon-background-painting').evaluate(img=>(img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    await capturePaintedSummonPortrait(page,'test-results/summon-i04-unreadable-'+viewport.width+'.png');
    await page.getByRole('button',{name:'查看已收录契约、首饰和装备'}).click();
    await expect(page.getByTestId('collection-shards')).toHaveText('—');
    await page.screenshot({path:'test-results/summon-i04-archive-unreadable-'+viewport.width+'.png',animations:'disabled',style:'nextjs-portal{display:none!important}'});
    expect(await page.evaluate(()=>[
      localStorage.getItem('monster-apartment:gacha-v2'),
      localStorage.getItem('monster-apartment:character-collection:v1')
    ])).toEqual(['{broken gacha','{broken collection']);
  });
}

for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
  test('I04 real zero and historical currency explanations on '+viewport.width,async({page})=>{
    await page.setViewportSize(viewport);
    await page.goto('/characters/#summon-screen');
    await expect(page.getByTestId('gothic-summon-stage')).toBeVisible();
    await expect(page.getByTestId('collection-tickets')).toHaveText('3');
    const blood=page.getByRole('button',{name:'查看历史血晶说明'});
    const moon=page.getByRole('button',{name:'查看历史月光石说明'});
    await expect(blood).toContainText('0');
    await expect(moon).toContainText('0');
    for(const button of [blood,moon]){
      await expect(button).toContainText('旧');
      await expect(button).not.toContainText('+');
    }
    const single=page.getByTestId('collection-summon').locator('.summon-cinematic-cost');
    const ten=page.getByTestId('collection-summon-ten').locator('.summon-cinematic-cost');
    await expect(single).toHaveText('× 1');
    await expect(ten).toHaveText('× 10');
    const legacy={...INITIAL_GACHA_STATE,tickets:2,crystals:1280,moonstones:7};
    const raw=JSON.stringify(legacy);
    await page.evaluate(value=>localStorage.setItem('monster-apartment:gacha-v2',value),raw);
    await page.reload();
    await expect(page.getByTestId('collection-tickets')).toHaveText('2');
    await expect(blood).toContainText('1,280');
    await expect(moon).toContainText('7');
    await expect(single).toContainText('160');
    await expect(ten).toContainText('1600');
    await expect.poll(()=>page.getByTestId('summon-background-painting').evaluate(img=>(img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    // Retain the original early frame to distinguish capture timing from a persistent defect.
    await page.screenshot({path:'test-results/summon-i04-legacy-early-'+viewport.width+'.png',animations:'disabled',style:'nextjs-portal{display:none!important}'});
    await capturePaintedSummonPortrait(page,'test-results/summon-i04-legacy-'+viewport.width+'.png');
    await blood.click();
    const dialog=page.getByRole('dialog',{name:'契约资源来源'});
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText('月纱技能试炼首通另获 1 张');
    await expect(dialog).toContainText('每缺 1 张券消耗 160 颗');
    await expect(dialog).toContainText('月光石暂无消费用途');
    await expect(dialog).toContainText('碎片用于打造首饰和装备');
    const bounds=await dialog.locator('section').boundingBox();
    expect(bounds).not.toBeNull();
    expect(bounds!.x).toBeGreaterThanOrEqual(0);
    expect(bounds!.y).toBeGreaterThanOrEqual(0);
    expect(bounds!.x+bounds!.width).toBeLessThanOrEqual(viewport.width);
    expect(bounds!.y+bounds!.height).toBeLessThanOrEqual(viewport.height);
    await page.screenshot({path:'test-results/summon-i04-resources-'+viewport.width+'.png',animations:'disabled',style:'nextjs-portal{display:none!important}'});
    await dialog.getByRole('button',{name:'关闭',exact:true}).click();
    expect(await page.evaluate(()=>localStorage.getItem('monster-apartment:gacha-v2'))).toBe(raw);
  });
}

test('summon featured-room shortcut opens the real heroine suite without adding a route',async({page})=>{
  test.setTimeout(90_000);
  await page.setViewportSize({width:390,height:844});
  await page.goto('/characters/#summon-screen');
  await expect(page.getByTestId('gothic-summon-stage')).toBeVisible({timeout:25_000});
  await page.locator('.summon-pool-item').filter({hasText:'荆棘回响'}).click();
  await expect(page.getByTestId('summon-featured-card')).toHaveAttribute('data-card-character','fern');
  await page.getByTestId('summon-featured-room-link').click();
  await expect(page).toHaveURL(/\/characters\/?\?visit=fern$/);
  await expect(page.getByTestId('gothic-summon-stage')).toHaveCount(0);
  await expect(page.getByTestId('moonwork-world')).toHaveAttribute('data-area','characters');
  const privateRoom=page.getByTestId('worker-private-room-fern');
  await expect(privateRoom).toBeVisible();
  await expect(privateRoom.getByTestId('room-scene-backdrop')).toHaveAttribute('data-scene-id','fern');
  await page.getByRole('button',{name:'离开青枝的房间'}).click();
  await expect(privateRoom).toHaveCount(0);
  await expect(page).toHaveURL(/\/characters\/?$/);
  await expect(page.getByTestId('scene-navigation-toggle')).toBeVisible();
});
 

test('320px and 390px summon HUD keeps resource row and core actions in first screen',async({page})=>{
  test.setTimeout(90_000);
  for(const [width,height] of [[320,700],[390,844]] as const){
    await page.setViewportSize({width,height});
    await page.goto('/characters/#summon-screen');
    await expect(page.getByTestId('gothic-summon-stage')).toBeVisible({timeout:25_000});
    const header=page.locator('.summon-cinematic-header');
    const wallet=page.locator('.summon-cinematic-wallet');
    await expect(wallet.locator('svg')).toHaveCount(3);
    const controls=page.locator('.summon-cinematic-tools');
    await expect(controls.locator('svg')).toHaveCount(4);
    const pool=page.locator('.summon-cinematic-pools');
    const summon=page.getByTestId('collection-summon');
    const ten=page.getByTestId('collection-summon-ten');
    const mapToggle=page.getByTestId('scene-navigation-toggle');
    for(const element of [header,wallet,controls,pool,summon,ten,mapToggle])
      await expect(element).toBeVisible();
    await expect(page.getByRole('navigation',{name:'月影契约世界导航'})).toHaveCount(0);
    if(width===390){
      // The default mythic pool uses YueSha's bust, not a worker face crop.
      const featured=page.getByTestId('summon-featured-portrait');
      await expect(featured).toHaveAttribute('data-featured-character','yuesha');
      const hero=featured.locator('img');
      await expect(hero).toHaveCount(1);
      await expect(hero).toHaveAttribute('src',/yuesha-bust-v3/);
      await expect(hero).toBeVisible();
      await expect(hero).toBeInViewport();
      await expect(featured).toHaveCSS('opacity','1');
      await expect(hero).toHaveCSS('opacity','1');
      const background=page.getByTestId('summon-background-painting');
      await expect(background).toHaveAttribute('src',/workshop-gothic-hall/);
      await expect.poll(()=>background.evaluate((img:HTMLImageElement)=>img.complete&&img.naturalWidth===1920&&img.naturalHeight===1080)).toBe(true);
      await expect.poll(()=>hero.evaluate(img=>img instanceof HTMLImageElement&&img.complete&&img.naturalWidth>0)).toBe(true);
      await capturePaintedSummonPortrait(page,'test-results/summon-mobile.png');
    }
    const geometry=await page.evaluate(()=>{
      const box=(selector:string)=>{
        const r=document.querySelector(selector)?.getBoundingClientRect();
        if(!r)throw Error('Missing UI region '+selector);
        return {x:r.x,y:r.y,width:r.width,height:r.height,bottom:r.bottom,right:r.right};
      };
      return {
        header:box('.summon-cinematic-header'),
        wallet:box('.summon-cinematic-wallet'),
        tools:box('.summon-cinematic-tools'),
        pools:box('.summon-cinematic-pools'),
        summon:box('[data-testid="collection-summon"]'),
        ten:box('[data-testid="collection-summon-ten"]'),
        spill:document.documentElement.scrollWidth-innerWidth,
      };
    });
    await expect(header).toHaveCSS('height','88px');
    await expect(header).toHaveCSS('padding','4px 8px');
    await expect(header.locator('> div').first()).toHaveCSS('min-width','0px');
    await expect(pool).toHaveCSS('height','72px');
    expect(geometry.spill).toBeLessThanOrEqual(2);
    expect(geometry.tools.right).toBeLessThanOrEqual(width+1);
    expect(geometry.wallet.y).toBeGreaterThan(geometry.tools.y);
    expect(geometry.pools.y).toBeGreaterThanOrEqual(geometry.header.bottom-2);
    expect(geometry.summon.bottom).toBeLessThanOrEqual(height+1);
    expect(geometry.ten.bottom).toBeLessThanOrEqual(height+1);
    await expect(summon).toBeEnabled();
    await expect(ten).toBeEnabled();
    if(width===390){
      for(const [label,id] of [['赤焰工坊','cinder'],['荆棘回响','fern'],['潮汐来信','brook']] as const){
        await pool.locator('.summon-pool-item').filter({hasText:label}).click();
        const featured=page.getByTestId('summon-featured-portrait');
        await expect(featured).toHaveAttribute('data-featured-character',id);
        await expect(featured).toHaveCSS('opacity','1');
        const portrait=featured.locator('img');
        await expect(portrait).toHaveCount(1);
        await expect(portrait).toBeInViewport();
        await expect.poll(()=>portrait.evaluate((img:HTMLImageElement)=>img.complete&&img.naturalWidth>0)).toBe(true);
        await expect(page.getByTestId('summon-background-painting')).toHaveAttribute('src',/workshop-gothic-hall/);
        await page.screenshot({path:'test-results/summon-mobile-'+id+'.png',animations:'disabled',style:'nextjs-portal{display:none!important}'});
      }
      await pool.locator('.summon-pool-item').filter({hasText:'神话 · 月蚀'}).click();
    }
  }
});

for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
  test(`two actual summon tabs compete for the last ticket and one trial reward at ${viewport.width}px`,async({page,context})=>{
    test.setTimeout(120_000);
    const gachaKey='monster-apartment:gacha-v2';
    const collectionKey='monster-apartment:character-collection:v1';
    const journalKey='monster-apartment:summon-settlement:v1';
    const initial=JSON.stringify({...INITIAL_GACHA_STATE,tickets:1});
    await page.setViewportSize(viewport);
    await page.addInitScript(({key,initial})=>{
      if(localStorage.getItem(key)===null)localStorage.setItem(key,initial);
    },{key:gachaKey,initial});
    await page.goto('/characters/#summon-screen');
    await expect(page.getByTestId('collection-tickets')).toHaveText('1');
    const peer=await context.newPage();
    const hold=()=>page.evaluate(lock=>new Promise<void>((ready,reject)=>{
      void navigator.locks.request(lock,()=>new Promise<void>(release=>{
        window.addEventListener('u10-release-summon-test-lock',()=>release(),{once:true});
        ready();
      })).catch(reject);
    }),WORKSHOP_SAVE_LOCK);
    const release=()=>page.evaluate(()=>window.dispatchEvent(new Event('u10-release-summon-test-lock')));
    const contenders=()=>expect.poll(()=>page.evaluate(async lock=>
      (await navigator.locks.query()).pending?.filter(entry=>entry.name===lock).length??0,
      WORKSHOP_SAVE_LOCK),{timeout:15_000}).toBeGreaterThanOrEqual(2);
    const read=()=>page.evaluate(({gachaKey,collectionKey,journalKey})=>({
      gacha:JSON.parse(localStorage.getItem(gachaKey)||'null'),
      collection:JSON.parse(localStorage.getItem(collectionKey)||'null'),
      journal:localStorage.getItem(journalKey),
    }),{gachaKey,collectionKey,journalKey});
    try{
      await peer.setViewportSize(viewport);
      await peer.goto('/characters/#summon-screen');
      for(const tab of [page,peer]){
        await expect(tab.getByTestId('collection-tickets')).toHaveText('1');
        await expect(tab.getByTestId('collection-summon')).toBeEnabled();
      }
      await hold();
      try{
        await Promise.all([page,peer].map(tab=>tab.getByTestId('collection-summon').click()));
        await contenders();
        expect((await read()).gacha.tickets).toBe(1);
        expect((await read()).collection).toBeNull();
      }finally{await release();}
      await expect.poll(async()=> (await read()).gacha.totalSummons).toBe(1);
      await expect.poll(async()=>Number(await page.getByTestId('collection-reveal').isVisible())+
        Number(await peer.getByTestId('collection-reveal').isVisible()),{timeout:25_000}).toBe(1);
      const winner=await page.getByTestId('collection-reveal').isVisible()?page:peer;
      const loser=winner===page?peer:page;
      await expect(loser.getByText(/契约信物与血晶不足/)).toBeVisible();
      const settled=await read();
      expect(settled.gacha).toMatchObject({tickets:0,totalSummons:1});
      expect(settled.gacha.history).toHaveLength(1);
      expect(settled.collection.draws).toEqual([settled.gacha.history[0].characterId]);
      expect(settled.collection.shards).toBe(1);
      expect(settled.journal).toBeNull();
      await expect(winner.getByTestId('collection-reveal-close')).toBeVisible();
      await winner.getByTestId('collection-reveal-close').click();
      for(const tab of [page,peer]){
        await expect(tab.getByTestId('collection-tickets')).toHaveText('0');
        await tab.getByTestId('summon-yuesha-trial').click();
        await tab.getByRole('button',{name:/施放终极绝技/}).click();
        await expect(tab.getByRole('button',{name:'领取 1 张契约信物并返回'})).toBeEnabled();
      }
      await hold();
      try{
        await Promise.all([page,peer].map(tab=>tab.getByRole('button',{name:'领取 1 张契约信物并返回'}).click()));
        await contenders();
        expect((await read()).gacha.tickets).toBe(0);
      }finally{await release();}
      await expect.poll(async()=>(await read()).gacha.tickets).toBe(1);
      await expect.poll(async()=>Number(await page.getByText('角色技能展示',{exact:true}).isVisible())+
        Number(await peer.getByText('角色技能展示',{exact:true}).isVisible())).toBe(1);
      for(const tab of [page,peer]){
        const exit=tab.getByRole('button',{name:'退出试玩'});
        if(await exit.isVisible()){
          await expect(tab.getByRole('button',{name:'首通奖励已领取'})).toBeDisabled();
          await exit.click();
        }
        await expect(tab.getByTestId('collection-tickets')).toHaveText('1');
      }
      const rewarded=await read();
      expect(rewarded.gacha).toMatchObject({tickets:1,totalSummons:1,claimedProgressRewards:[-1]});
      expect(rewarded.collection).toEqual(settled.collection);
      expect(rewarded.journal).toBeNull();
      await peer.close();
      await page.reload();
      await expect(page.getByTestId('collection-tickets')).toHaveText('1');
      expect(await read()).toEqual(rewarded);
    }finally{if(!peer.isClosed())await peer.close();}
  });
}

// Produce an interrupted journal through the actual summoning action.
// Only browser storage faults are injected; the card and payment are real.
const u10SummonKeys={
  gacha:'monster-apartment:gacha-v2',
  collection:'monster-apartment:character-collection:v1',
  journal:'monster-apartment:summon-settlement:v1',
};
const u10SummonRaw=(tab:Page)=>tab.evaluate(keys=>({
  gacha:localStorage.getItem(keys.gacha),
  collection:localStorage.getItem(keys.collection),
  journal:localStorage.getItem(keys.journal),
}),u10SummonKeys);
for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
  for(const fault of ['partial','committed'] as const){
    for(const termination of ['close','renderer-crash'] as const){
    test(`interrupted ${fault} summon recovers after ${termination} at ${viewport.width}px`,async({page,context})=>{
      test.setTimeout(120_000);
      const initial=JSON.stringify({...INITIAL_GACHA_STATE,tickets:1});
      await page.setViewportSize(viewport);
      await page.emulateMedia({reducedMotion:'reduce'});
      await page.addInitScript(({keys,initial})=>{
        if(localStorage.getItem(keys.gacha)===null)localStorage.setItem(keys.gacha,initial);
      },{keys:u10SummonKeys,initial});
      await page.goto('/characters/#summon-screen');
      await expect(page.getByTestId('collection-tickets')).toHaveText('1');
      await expect(page.getByTestId('collection-summon')).toBeEnabled();
      const before=await u10SummonRaw(page);
      expect(before).toEqual({gacha:initial,collection:null,journal:null});
      await page.evaluate(({keys,fault})=>{
        const set=Storage.prototype.setItem,remove=Storage.prototype.removeItem;
        Storage.prototype.setItem=function(key:string,value:string){
          if(this===localStorage&&fault==='partial'&&key===keys.gacha&&
            localStorage.getItem(keys.journal)!==null)throw new DOMException('Interrupted second write','QuotaExceededError');
          return set.call(this,key,value);
        };
        Storage.prototype.removeItem=function(key:string){
          if(this===localStorage&&localStorage.getItem(keys.journal)!==null&&
            ((fault==='partial'&&key===keys.collection)||(fault==='committed'&&key===keys.journal)))
            throw new DOMException('Interrupted settlement cleanup','QuotaExceededError');
          return remove.call(this,key);
        };
      },{keys:u10SummonKeys,fault});
      await page.getByTestId('collection-summon').click();
      await expect.poll(async()=> (await u10SummonRaw(page)).journal).not.toBeNull();
      // Observe the end of the real transaction, not merely the first journal write.
      await expect.poll(()=>page.evaluate(async name=>{
        const q=await navigator.locks.query();
        return [...(q.held??[]),...(q.pending??[])].filter(entry=>entry.name===name).length;
      },WORKSHOP_SAVE_LOCK),{timeout:15_000}).toBe(0);
      const interrupted=await u10SummonRaw(page);
      const journal=JSON.parse(interrupted.journal!);
      expect(journal.version).toBe(1);
      expect(journal.before).toEqual({gacha:before.gacha,collection:before.collection});
      expect(JSON.parse(journal.after.gacha)).toMatchObject({tickets:0,totalSummons:1});
      expect(JSON.parse(journal.after.collection).draws).toEqual([JSON.parse(journal.after.gacha).history[0].characterId]);
      expect(interrupted.collection).toBe(journal.after.collection);
      expect(interrupted.gacha).toBe(fault==='partial'?before.gacha:journal.after.gacha);
      if(termination==='renderer-crash'){
        // Fault injection created the journal state; now actually crash the
        // Chromium renderer (not the entire browser or OS). Do not treat a
        // rejected CDP command alone as evidence of a crash.
        const cdp=await context.newCDPSession(page);
        const crashed=page.waitForEvent('crash',{timeout:15_000});
        void cdp.send('Page.crash').catch(()=>{/* crash closes the target */});
        await crashed;
      }
      if(!page.isClosed())await page.close();
      const fresh=await context.newPage(),peer=await context.newPage();
      try{
        for(const tab of [fresh,peer]){
          await tab.setViewportSize(viewport);
          await tab.emulateMedia({reducedMotion:'reduce'});
        }
        await Promise.all([fresh,peer].map(tab=>tab.goto('/characters/#summon-screen')));
        const expected={...(fault==='partial'?journal.before:journal.after),journal:null};
        await expect.poll(()=>u10SummonRaw(fresh),{timeout:20_000}).toEqual(expected);
        for(const tab of [fresh,peer])await expect(tab.getByTestId('collection-tickets')).toHaveText(fault==='partial'?'1':'0');
        if(fault==='partial'){
          // A deliberately new click may consume the restored ticket once.
          await fresh.getByTestId('collection-summon').click();
          await expect(fresh.getByTestId('collection-reveal')).toBeVisible({timeout:25_000});
          const settled=await u10SummonRaw(fresh);
          expect(JSON.parse(settled.gacha!)).toMatchObject({tickets:0,totalSummons:1});
          expect(JSON.parse(settled.collection!).draws).toEqual([JSON.parse(settled.gacha!).history[0].characterId]);
          expect(settled.journal).toBeNull();
          await fresh.getByTestId('collection-reveal-close').click();
        }else{
          // Recovery finalizes the exact committed draw, not a fresh roll.
          expect(await u10SummonRaw(peer)).toEqual(expected);
        }
        const final=await u10SummonRaw(fresh);
        await peer.close();
        await fresh.reload();
        await expect(fresh.getByTestId('collection-tickets')).toHaveText('0');
        expect(await u10SummonRaw(fresh)).toEqual(final);
      }finally{
        if(!peer.isClosed())await peer.close();
        await fresh.close();
      }
    });
    }
  }
}

for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
  test(`I06 missing historical collection refuses settlement at ${viewport.width}px`,async({page,context})=>{
    await page.setViewportSize(viewport);
    await page.goto('/characters/#summon-screen');
    await expect(page.getByTestId('gothic-summon-stage')).toBeVisible();
    const raw=JSON.stringify({...INITIAL_GACHA_STATE,tickets:2,totalSummons:1,ownedIds:['brook-tide'],moonstones:7});
    await page.evaluate(({keys,raw})=>localStorage.setItem(keys.gacha,raw),{keys:u10SummonKeys,raw});
    await page.reload();
    const peer=await context.newPage();
    try{
      await peer.setViewportSize(viewport);
      await peer.goto('/characters/#summon-screen');
      for(const tab of [page,peer]){
        await expect(tab.getByTestId('collection-tickets')).toHaveText('2');
        await expect(tab.getByTestId('collection-summon')).toBeDisabled();
        await expect(tab.getByTestId('collection-summon-ten')).toBeDisabled();
        await expect(tab.getByText(/角色收藏存档已损坏或不可用/)).toBeVisible();
        await expect(tab.getByTestId('collection-reveal')).toHaveCount(0);
        expect(await u10SummonRaw(tab)).toEqual({gacha:raw,collection:null,journal:null});
      }
      await page.reload();
      expect(await u10SummonRaw(page)).toEqual({gacha:raw,collection:null,journal:null});
    }finally{await peer.close();}
  });
}

for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
  test(`I08 two real ten-pulls settle one batch and show the same collection at ${viewport.width}px`,async({page,context})=>{
    test.setTimeout(120_000);
    await page.setViewportSize(viewport);
    const initial=JSON.stringify({...INITIAL_GACHA_STATE,tickets:10,pityCountdown:1});
    await page.addInitScript(({keys,initial})=>{
      if(localStorage.getItem(keys.gacha)===null)localStorage.setItem(keys.gacha,initial);
      localStorage.setItem('monster-apartment:gothic-motion-reduced','1');
    },{keys:u10SummonKeys,initial});
    await page.goto('/characters/#summon-screen');
    const peer=await context.newPage();
    try{
      await peer.setViewportSize(viewport);
      await peer.goto('/characters/#summon-screen');
      for(const tab of [page,peer]){
        await expect(tab.getByTestId('collection-tickets')).toHaveText('10');
        await expect(tab.getByTestId('collection-summon-ten')).toBeEnabled();
      }
      await page.evaluate(lock=>new Promise<void>((ready,reject)=>{
        void navigator.locks.request(lock,()=>new Promise<void>(release=>{
          window.addEventListener('i08-release-summon-lock',()=>release(),{once:true});
          ready();
        })).catch(reject);
      }),WORKSHOP_SAVE_LOCK);
      try{
        await Promise.all([page,peer].map(tab=>tab.getByTestId('collection-summon-ten').click()));
        await expect.poll(()=>page.evaluate(async lock=>
          (await navigator.locks.query()).pending?.filter(entry=>entry.name===lock).length??0,WORKSHOP_SAVE_LOCK)).toBeGreaterThanOrEqual(2);
        expect(await u10SummonRaw(page)).toEqual({gacha:initial,collection:null,journal:null});
      }finally{await page.evaluate(()=>window.dispatchEvent(new Event('i08-release-summon-lock')));}
      await expect.poll(async()=>Number(await page.getByTestId('collection-reveal').isVisible())+
        Number(await peer.getByTestId('collection-reveal').isVisible()),{timeout:25000}).toBe(1);
      const winner=await page.getByTestId('collection-reveal').isVisible()?page:peer;
      const loser=winner===page?peer:page;
      await expect(loser.getByText(/契约信物与血晶不足/)).toBeVisible();
      await expect(winner.getByTestId('collection-reveal-award')).toHaveCount(10);
      const settled=await u10SummonRaw(winner);
      const gacha=JSON.parse(settled.gacha!),collection=JSON.parse(settled.collection!);
      expect(gacha).toMatchObject({tickets:0,totalSummons:10});
      expect(gacha.history).toHaveLength(10);
      expect(gacha.history[0].rarity).toMatch(/^SSR/);
      expect(collection.draws).toEqual(gacha.history.map((r:{characterId:string})=>r.characterId));
      const seen=new Set<string>();
      let shards=0;
      let duplicateIndex=-1;
      for(let i=0;i<10;i++){
        const id=collection.draws[i];
        const tier=CHARACTER_CARDS.find(c=>c.key===id)!.tier;
        const duplicate=seen.has(id),award=1+(duplicate?tier:0);
        if(duplicate&&duplicateIndex<0)duplicateIndex=i;
        const displayed=winner.getByTestId('collection-reveal-award').nth(i);
        await expect(displayed).toContainText(duplicate?'重复契约':'首次收录');
        await expect(displayed).toContainText('+'+award);
        seen.add(id);shards+=award;
      }
      expect(collection.shards).toBe(shards);
      expect(settled.journal).toBeNull();
      // Thumbnail award nodes are intentionally visually hidden. Check the
      // real feature card and its reward pixels inside the viewport as well.
      expect(duplicateIndex).toBeGreaterThan(0);
      for(const index of [0,duplicateIndex]){
        await winner.getByTestId('summon-result-thumb').nth(index).click();
        const feature=winner.getByTestId('collection-focus-card');
        const award=feature.getByTestId('collection-focus-award');
        const shardLabel=award.locator('.contract-card__shards');
        const id=collection.draws[index];
        const tier=CHARACTER_CARDS.find(c=>c.key===id)!.tier;
        const amount=index===0?1:1+tier;
        await expect(feature).toHaveAttribute('data-card-id',id);
        await expect(award).toContainText(index===0?'首次收录':'重复契约');
        await expect(shardLabel).toContainText('+'+amount+' 锻造碎片');
        await expect(shardLabel).toBeVisible();
        await expect.poll(async()=>{
          return feature.evaluate(card=>{
            const focus=card.closest('.summon-result__focus')!;
            const bounds=focus.getBoundingClientRect();
            const rect=card.getBoundingClientRect();
            const reward=card.querySelector('.contract-card__award')!.getBoundingClientRect();
            const label=card.querySelector('.contract-card__shards')!.getBoundingClientRect();
            const inside=(a:DOMRect,b:{left:number;right:number;top:number;bottom:number})=>
              a.width>0&&a.height>0&&a.left>=b.left-1&&a.right<=b.right+1&&a.top>=b.top-1&&a.bottom<=b.bottom+1;
            return inside(rect,bounds)&&inside(rect,{left:0,top:0,right:innerWidth,bottom:innerHeight})&&
              inside(reward,rect)&&inside(label,reward);
          });
        },{message:'I08 feature card and full shard reward must fit inside the visible focus and viewport'}).toBe(true);
      }
      expect(await u10SummonRaw(winner)).toEqual(settled);
      await winner.screenshot({path:`test-results/i08-ten-result-${viewport.width}.png`,animations:'disabled'});
      await winner.getByTestId('collection-reveal-view-collection').click();
      const archive=winner.getByRole('dialog',{name:'角色契约图鉴与装备锻造'});
      await expect(archive).toBeVisible();
      await expect(archive.getByTestId('collection-shards')).toHaveText(String(shards));
      await winner.screenshot({path:`test-results/i08-ten-archive-${viewport.width}.png`,animations:'disabled'});
      expect(await u10SummonRaw(winner)).toEqual(settled);
      expect(await u10SummonRaw(loser)).toEqual(settled);
      await page.reload();
      await expect(page.getByTestId('collection-tickets')).toHaveText('0');
      expect(await u10SummonRaw(page)).toEqual(settled);
    }finally{await peer.close();}
  });
  test(`I08 unavailable history is not an empty history at ${viewport.width}px`,async({page})=>{
    await page.setViewportSize(viewport);
    await page.goto('/characters/#summon-screen');
    await page.evaluate(key=>localStorage.setItem(key,'{bad-history-original'),u10SummonKeys.gacha);
    await page.reload();
    await expect(page.getByTestId('collection-summon')).toBeDisabled();
    await page.getByRole('button',{name:'召唤记录'}).click();
    await expect(page.getByText('召唤历史暂不可用，请检查存档或刷新核对。')).toBeVisible();
    await expect(page.getByText('暂无符合条件的召唤记录')).toHaveCount(0);
    expect(await u10SummonRaw(page)).toEqual({gacha:'{bad-history-original',collection:null,journal:null});
  });
}
