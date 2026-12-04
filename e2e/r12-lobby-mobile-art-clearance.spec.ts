import {expect,test} from '@playwright/test';
import {mkdirSync} from 'node:fs';

test('mobile lobby prioritizes heroine painting without losing summon or seven routes',async({page})=>{
  test.setTimeout(90000);
  await page.setViewportSize({width:390,height:844});
  await page.goto('/',{waitUntil:'domcontentloaded'});
  const feature=page.getByTestId('gothic-eclipse-feature');
  const mainQuest=page.getByTestId('gothic-main-quest');
  const dock=page.getByRole('navigation',{name:'主要游戏功能'});
  await expect(feature).toBeVisible();
  await expect(mainQuest).toBeVisible();
  await expect(feature).toContainText('神话 · 月蚀');
  await expect(feature).toHaveAttribute('href',/characters/);
  // Only the corner atlas remains; no 4-button overlay over the heroine.
  await expect(dock.getByRole('link')).toHaveCount(0);
  const worldToggle=dock.getByRole('button',{name:'全部地点'});
  await expect(worldToggle).toBeVisible();
  await worldToggle.click();
  await expect(page.getByRole('navigation',{name:'全部地点导航'}).getByRole('link')).toHaveCount(7);
  await worldToggle.click();
  const featureBox=await feature.boundingBox();
  const questBox=await mainQuest.boundingBox();
  const dockBox=await dock.boundingBox();
  expect(featureBox).not.toBeNull();
  expect(questBox).not.toBeNull();
  expect(dockBox).not.toBeNull();
  // The independent vertical painting now places the face in the central
  // viewing band. Both real links belong below it, not at a fixed top offset.
  expect(featureBox!.height).toBeLessThanOrEqual(76);
  expect(featureBox!.height).toBeGreaterThanOrEqual(44);
  expect(questBox!.height).toBeGreaterThanOrEqual(44);
  expect(questBox!.y+questBox!.height).toBeLessThanOrEqual(featureBox!.y+2);
  expect(dockBox!.width).toBeLessThanOrEqual(60);
  expect(dockBox!.x).toBeGreaterThanOrEqual(290);
  expect(dockBox!.x+dockBox!.width).toBeLessThanOrEqual(390);
  expect(dockBox!.y).toBeLessThan(110);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);

  mkdirSync('visual-evidence/lobby',{recursive:true});
  for(const height of [844,550]){
    await page.setViewportSize({width:390,height});
    const art=page.getByTestId('gothic-lobby-painting-image');
    await expect.poll(()=>art.evaluate((img:HTMLImageElement)=>img.complete&&img.naturalWidth>0)).toBe(true);
    await expect.poll(()=>art.evaluate((img:HTMLImageElement)=>img.currentSrc)).toContain('lobby-hero-v4-mobile');
    const actions=page.locator('.gothic-lobby__character-actions');
    const rail=page.locator('.gothic-lobby__mission-rail');
    const [q,f,b,r]=await Promise.all([mainQuest.boundingBox(),feature.boundingBox(),actions.boundingBox(),rail.boundingBox()]);
    expect(q&&f&&b&&r).toBeTruthy();
    // Conservative screen-space clearance for the current approved composition;
    // this is not automatic face recognition or approval of replacement art.
    expect(q!.y).toBeGreaterThanOrEqual(height*.58-1);
    expect(b!.y).toBeGreaterThanOrEqual(height*.58-1);
    expect(f!.y+f!.height).toBeLessThanOrEqual(height-24);
    expect(b!.y+b!.height).toBeLessThanOrEqual(height-24);
    expect(q!.y+q!.height).toBeLessThanOrEqual(f!.y+2);
    expect(r!.x+r!.width).toBeLessThan(b!.x-6);
    expect(Math.abs(f!.y+f!.height-b!.y-b!.height)).toBeLessThanOrEqual(2);
    const usable=await rail.evaluate(el=>({scroll:el.scrollHeight,client:el.clientHeight}));
    expect(usable.scroll).toBeLessThanOrEqual(usable.client+2);
    const hotspot=page.getByRole('button',{name:'与月纱互动',exact:true});
    await expect(hotspot).toHaveCSS('position','absolute');
    const sample=await hotspot.evaluate(el=>{
      const x=innerWidth*.5,y=innerHeight*.42;
      const hit=document.elementFromPoint(x,y),rect=el.getBoundingClientRect();
      return {ready:hit!==null&&el.contains(hit),x,y,
        position:getComputedStyle(el).position,
        rect:{left:rect.left,top:rect.top,width:rect.width,height:rect.height},
        hit:hit?{tag:hit.tagName,className:hit.getAttribute('class'),testId:hit.closest('[data-testid]')?.getAttribute('data-testid')}:null};
    });
    expect(sample,'Portrait center must hit the real story hotspot').toMatchObject({ready:true});
    await page.mouse.click(sample.x,sample.y);
    const dialogue=page.getByRole('dialog',{name:'与月纱交谈'});
    await expect(dialogue).toBeVisible();
    await dialogue.getByRole('button',{name:'关闭面板'}).click();
    await expect(dialogue).toHaveCount(0);
    for(const target of [mainQuest,feature,page.getByTestId('gothic-character-talk-mobile'),page.getByTestId('gothic-character-room')])
      await target.click({trial:true});
    expect(await page.evaluate(()=>document.documentElement.scrollHeight-innerHeight)).toBeLessThanOrEqual(2);
    await page.screenshot({path:height===844?'visual-evidence/lobby/mobile-art-clearance-390.png':'visual-evidence/lobby/mobile-art-clearance-390x550.png',animations:'disabled',fullPage:false,style:'nextjs-portal{display:none!important}'});
  }
  await page.setViewportSize({width:390,height:844});
  await feature.click();
  await expect(page).toHaveURL(/\/characters\/?#summon-screen$/);
  await expect(page.getByTestId('gothic-summon-stage')).toBeVisible();

  // R13.1-H deliberately shortened the PC feature; protect its content,
  // accessible action and the newly freed space rather than the old height.
  await page.setViewportSize({width:1440,height:900});
  await page.goto('/',{waitUntil:'domcontentloaded'});
  await expect(feature).toBeVisible();
  const desktopFeature=await feature.boundingBox();
  const desktopDock=await dock.boundingBox();
  expect(desktopFeature!.height).toBeGreaterThanOrEqual(160);
  expect(desktopFeature!.height).toBeLessThanOrEqual(180);
  await expect(feature.getByTestId('lobby-summon-guide-title')).toBeVisible();
  await expect(feature.getByTestId('lobby-summon-guide-detail')).toBeVisible();
  const content=await feature.evaluate(el=>({
    scrollHeight:el.scrollHeight,clientHeight:el.clientHeight,
    scrollWidth:el.scrollWidth,clientWidth:el.clientWidth,
  }));
  expect(content.scrollHeight).toBeLessThanOrEqual(content.clientHeight+2);
  expect(content.scrollWidth).toBeLessThanOrEqual(content.clientWidth+2);
  await feature.click({trial:true});
  expect(desktopDock!.width).toBeLessThanOrEqual(250);
  expect(desktopDock!.x).toBeGreaterThanOrEqual(950);
  expect(desktopDock!.y).toBeLessThan(105);
  await page.screenshot({path:'visual-evidence/lobby/desktop-art-clearance-1440.png',animations:'disabled',fullPage:false});
});
