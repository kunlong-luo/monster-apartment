import {expect,test} from '@playwright/test';

test('PC HUD keeps a compact corner apartment shortcut plus seven-place atlas',async({page})=>{
  await page.setViewportSize({width:1440,height:900});
  await page.goto('/');
  const dock=page.getByRole('navigation',{name:'主要游戏功能'});
  await expect(dock.getByRole('link')).toHaveCount(1);
  await expect(dock.locator('.gothic-dock__quick svg')).toHaveCount(1);
  const box=await dock.boundingBox();
  expect(box).not.toBeNull();
  expect(box!.width).toBeLessThan(250);
  expect(box!.x).toBeGreaterThan(950);
  expect(box!.y+box!.height).toBeLessThan(110);
  const atlasButton=dock.getByRole('button',{name:'全部地点'});
  await expect(atlasButton).toBeVisible();
  const buttonStyle=await atlasButton.evaluate(element=>getComputedStyle(element).backgroundImage);
  expect(buttonStyle).toContain('linear-gradient');
  await atlasButton.click();
  await expect(page.getByRole('navigation',{name:'全部地点导航'}).getByRole('link')).toHaveCount(7);
  await page.keyboard.press('Escape');
  await expect(atlasButton).toBeFocused();
  await expect(page.getByRole('button',{name:'切换动态特效'}).locator('svg')).toBeVisible();
  await page.addStyleTag({content:'nextjs-portal{display:none!important}'});
  const rail=page.locator('.gothic-lobby__mission-rail');
  await expect(rail.locator('a')).toHaveCount(2);
  const roster=page.getByTestId('gothic-design-roster');
  await expect(roster).toBeVisible();
  await expect(roster.locator('a')).toHaveCount(4);
  const right=page.getByTestId('gothic-design-right');
  await expect(right).toBeVisible();
  await expect(right.locator('a')).toHaveCount(2);
  // Real, independently staged sources must replace the previously repeated
  // lobby painting on both location cards, not merely recolor the same art.
  const workshopPainting=page.getByTestId('gothic-postcard-workshop-art');
  const streetPainting=page.getByTestId('gothic-postcard-town-art');
  await expect.poll(()=>workshopPainting.evaluate(el=>(el as HTMLImageElement).naturalWidth))
    .toBeGreaterThanOrEqual(960);
  await expect.poll(()=>streetPainting.evaluate(el=>(el as HTMLImageElement).naturalWidth))
    .toBeGreaterThanOrEqual(960);
  const posterSources=await Promise.all([
    workshopPainting.getAttribute('src'),streetPainting.getAttribute('src')
  ]);
  expect(posterSources[0]).toContain('postcards/gothic-workshop.webp');
  expect(posterSources[1]).toContain('postcards/moonlit-street.webp');
  expect(posterSources[0]).not.toBe(posterSources[1]);
  await expect(page.getByTestId('gothic-reference-workshop')).toHaveAttribute('href',/workshop/);
  await expect(page.getByTestId('gothic-reference-town')).toHaveAttribute('href',/town/);
  // Reference 01: people left, true summon banner right, illustrated destinations below.
  await expect(page.getByTestId('gothic-lobby-message-board')).toHaveCount(0);
  await expect(page.getByTestId('gothic-right-summon')).toHaveCount(0);
  const memories=page.getByTestId('gothic-right-memories');
  await expect(memories).toBeVisible();
  const memoriesBounds=await memories.boundingBox();
  expect(memoriesBounds).not.toBeNull();
  expect(memoriesBounds!.height).toBeGreaterThanOrEqual(44);
  expect(memoriesBounds!.height).toBeLessThanOrEqual(66);
  // Only two painted location postcards remain; story recap uses an
  // understated semantic button instead of duplicating Moonveil's bust.
  await expect(right.locator('img')).toHaveCount(2);
  const inbox=page.getByRole('button',{name:'委托消息'});
  await expect(inbox).toBeVisible();
  await expect(inbox).toContainText('待交付');
  const mainCard=await page.getByTestId('gothic-main-quest').boundingBox();
  const summonCard=await page.getByTestId('gothic-eclipse-feature').boundingBox();
  const atlasBounds=await dock.boundingBox();
  expect(mainCard).not.toBeNull();expect(summonCard).not.toBeNull();
  expect(mainCard!.x).toBeLessThan(1440*.2);
  expect(summonCard!.x).toBeGreaterThan(1440*.7);
  expect(summonCard!.width).toBeGreaterThan(285);
  expect(summonCard!.y).toBeLessThan(mainCard!.y);
  const people=await roster.boundingBox();
  const postcards=await right.boundingBox();
  expect(people).not.toBeNull();expect(postcards).not.toBeNull();
  expect(people!.x+people!.width).toBeLessThan(1440*.25);
  expect(postcards!.x).toBeGreaterThan(1440*.7);
  expect(people!.y+people!.height).toBeLessThan(900-25);
  expect(atlasBounds!.y+atlasBounds!.height).toBeLessThan(110);
  expect(postcards!.y).toBeGreaterThan(summonCard!.y+summonCard!.height);
  expect(postcards!.y+postcards!.height).toBeLessThan(900-25);
  expect(atlasBounds!.x).toBeGreaterThan(950);
  // Keep the center unobstructed, and guard against the old wide HUD layout.
  const freeCenter=(people!.x+people!.width+postcards!.x)/2;
  expect(freeCenter).toBeGreaterThan(1440*.35);
  expect(freeCenter).toBeLessThan(1440*.67);
  const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
  expect(overflow).toBeLessThanOrEqual(2);
  // The center must be occupied by the scene rather than another overlay panel.
  const message=await page.getByTestId('gothic-character-talk').boundingBox();
  expect(message).not.toBeNull();
  expect(message!.x).toBeGreaterThan(people!.x+people!.width);
  expect(message!.x+message!.width).toBeLessThan(postcards!.x+15);
  const palette=await page.getByTestId('gothic-lobby').evaluate(el=>{
    const c=getComputedStyle(el);
    const card=getComputedStyle(el.querySelector<HTMLElement>('.gothic-lobby__mission-card--quest')!);
    return {brass:c.getPropertyValue('--craft-brass').trim(),
      ivory:c.getPropertyValue('--craft-ivory').trim(),
      panel:card.backgroundImage,shadow:card.boxShadow};
  });
  expect(palette.brass).toBe('#a68d70');
  expect(palette.ivory).toBe('#f1e5d6');
  expect(palette.panel).toContain('linear-gradient');
  expect(palette.shadow).not.toBe('none');
  const painting=page.getByTestId('gothic-lobby-painting-image');
  await expect.poll(()=>painting.evaluate(img=>(img as HTMLImageElement).naturalWidth)).toBeGreaterThan(1200);
  await page.addStyleTag({content:'nextjs-portal{display:none!important}'});
  await page.screenshot({path:'test-results/desktop-lobby-v377.png',animations:'disabled'});
  // The canonical Characters destination intentionally opens the gallery.
  // A hash selects the summon stage without creating an eighth route.
  await atlasButton.click();
  await page.getByRole('navigation',{name:'全部地点导航'})
    .getByRole('link',{name:'角色图鉴'}).click();
  await expect(page.getByTestId('moonwork-world')).toBeVisible();
  await page.goto('/characters/#summon-screen');
  await expect(page.getByTestId('gothic-summon-stage')).toBeVisible({timeout:20000});
  const summonPalette=await page.locator('.summon-cinematic').evaluate(el=>
    getComputedStyle(el).getPropertyValue('--craft-brass').trim());
  expect(summonPalette).toBe('#a68d70');
  await expect(page.getByRole('navigation',{name:'月影契约世界导航'})).toHaveCount(0);
  await expect(page.getByTestId('scene-navigation-toggle')).toBeVisible();
  await page.getByTestId('scene-navigation-toggle').click();
  await expect(page.getByRole('navigation',{name:'游戏七个正式地点'}).getByRole('link')).toHaveCount(7);
  await page.keyboard.press('Escape');
  // A new save has no historical blood crystals: display only the real ticket cost.
  await expect(page.getByTestId('collection-tickets')).toHaveText('3');
  await expect(page.getByTestId('collection-summon').locator('svg')).toHaveCount(1);
  await expect(page.getByTestId('collection-summon-ten').locator('svg')).toHaveCount(1);
  await expect(page.getByTestId('collection-summon').locator('.summon-cinematic-cost')).toHaveText('× 1');
  await expect(page.getByTestId('collection-summon-ten').locator('.summon-cinematic-cost')).toHaveText('× 10');
  await page.addStyleTag({content:'nextjs-portal{display:none!important}'});
  await page.screenshot({path:'test-results/desktop-summon-v377.png',animations:'disabled'});
});

test('narrow 1100px desktop keeps heroine dialogue between resident and postcard rails',async({page})=>{
  await page.setViewportSize({width:1100,height:720});
  await page.goto('/');
  const roster=page.getByTestId('gothic-design-roster');
  const postcards=page.getByTestId('gothic-design-right');
  const dialogue=page.getByTestId('gothic-character-talk');
  const dock=page.getByRole('navigation',{name:'主要游戏功能'});
  await expect(roster).toBeVisible();
  await expect(postcards).toBeVisible();
  await expect(dialogue).toBeVisible();
  const [people,features,talk,atlas]=await Promise.all([
    roster.boundingBox(),postcards.boundingBox(),dialogue.boundingBox(),dock.boundingBox()
  ]);
  expect(people&&features&&talk&&atlas).toBeTruthy();
  expect(talk!.x).toBeGreaterThan(people!.x+people!.width);
  expect(talk!.x+talk!.width).toBeLessThanOrEqual(features!.x-8);
  expect(features!.y+features!.height).toBeLessThan(720-12);
  expect(atlas!.y+atlas!.height).toBeLessThan(110);
  expect(atlas!.x).toBeGreaterThan(750);
  const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
  expect(overflow).toBeLessThanOrEqual(2);
  await page.screenshot({path:'test-results/desktop-lobby-1100x720.png',animations:'disabled'});
});

test('mobile lobby shows exactly two storyline entries with a working small inbox',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/');
  await expect(page.getByTestId('gothic-lobby')).toBeVisible();
  await expect(page.locator('.gothic-lobby__mission-rail>a')).toHaveCount(2);
  const inbox=page.getByRole('button',{name:'委托消息'});
  await expect(inbox).toBeVisible();
  await inbox.click();
  const dialog=page.getByRole('dialog',{name:'委托消息'});
  await expect(dialog).toBeVisible();
  await page.getByRole('button',{name:'关闭面板'}).click();
  await expect(dialog).toHaveCount(0);
  const dock=page.getByRole('navigation',{name:'主要游戏功能'});
  await expect(dock.getByRole('link')).toHaveCount(0);
  await expect(dock.getByRole('button',{name:'全部地点'})).toBeVisible();
  const issues=await page.evaluate(()=>({
    x:document.documentElement.scrollWidth-window.innerWidth,
    y:document.documentElement.scrollHeight-window.innerHeight,
  }));
  expect(issues.x).toBeLessThanOrEqual(2);expect(issues.y).toBeLessThanOrEqual(2);
  const rail=await page.locator('.gothic-lobby__mission-rail').boundingBox();
  const atlas=await dock.boundingBox();
  expect(atlas).not.toBeNull();
  expect(atlas!.width).toBeLessThanOrEqual(60);
  expect(atlas!.y).toBeLessThan(110);
  expect(rail!.y+rail!.height).toBeLessThan(844-25);
  await expect(page.getByTestId('gothic-design-roster')).toBeHidden();
  await expect(page.getByTestId('gothic-design-right')).toBeHidden();
  const actions=await page.locator('.gothic-lobby__character-actions').boundingBox();
  expect(actions).not.toBeNull();
  // Mobile heroine's face sits around the 30–52% band: keep action HUD below it.
  expect(actions!.y).toBeGreaterThan(844*.55);
  expect(actions!.y+actions!.height).toBeLessThan(844-25);
  expect(rail!.x+rail!.width).toBeLessThan(actions!.x-6);
  expect(actions!.width).toBeLessThan(85);
  await page.addStyleTag({content:'nextjs-portal{display:none!important}'});
  await page.screenshot({path:'test-results/mobile-lobby-v377.png',animations:'disabled'});
});

test('desktop reference has functional story recap and contract tile',async({page})=>{
  await page.setViewportSize({width:1440,height:900});
  await page.goto('/');
  await expect(page.getByTestId('gothic-main-quest')).toContainText('晶核');
  await expect(page.getByTestId('gothic-eclipse-feature')).toBeVisible();
  await page.getByTestId('gothic-right-memories').click();
  const dialog=page.getByRole('dialog',{name:'剧情回顾'});
  await expect(dialog).toBeVisible();
  await expect(page.getByTestId('gothic-memories-content')).toContainText('累计完成');
  // The recap now has a true scene painting, not only a text dashboard.
  await expect.poll(()=>page.getByTestId('gothic-memories-content').locator('img').evaluate(img=>
    (img as HTMLImageElement).naturalWidth)).toBeGreaterThan(1000);
  await page.getByRole('button',{name:'关闭面板'}).click();
  await page.getByTestId('gothic-character-talk').click();
  await expect(page.getByTestId('gothic-story-dialogue')).toBeVisible();
  await expect.poll(()=>page.getByTestId('gothic-story-dialogue').locator('img').evaluate(img=>
    (img as HTMLImageElement).naturalWidth)).toBeGreaterThan(800);
  await page.getByRole('button',{name:'关闭面板'}).click();
  await page.getByTestId('gothic-eclipse-feature').click();
  await expect(page).toHaveURL(/\/characters\/?#summon-screen$/);
  await expect(page.getByTestId('gothic-summon-stage')).toBeVisible();
});


test('all seven canonical game pages inherit the same design palette and selected nav material',async({page})=>{
  test.setTimeout(140000);
  await page.setViewportSize({width:1440,height:900});
  const pages=[
    {path:'/',name:'lobby'},
    {path:'/apartment/',name:'apartment'},
    {path:'/workshop/',name:'workshop'},
    {path:'/town/',name:'town'},
    {path:'/orders/',name:'orders'},
    {path:'/characters/',name:'characters'},
    {path:'/warehouse/',name:'warehouse'},
  ] as const;
  for(const entry of pages){
    await page.goto(entry.path);
    await expect.poll(()=>page.evaluate(()=>{
      const c=getComputedStyle(document.documentElement);
      return c.getPropertyValue('--craft-brass').trim();
    }),{timeout:15000}).toBe('#a68d70');
    const palette=await page.evaluate(()=>{
      const c=getComputedStyle(document.documentElement);
      const probe=document.createElement('span');
      probe.style.color='var(--moon-ui-text)';
      document.body.append(probe);
      const legacyColor=getComputedStyle(probe).color;
      probe.remove();
      return {
        metal:c.getPropertyValue('--craft-champagne').trim(),
        panel:c.getPropertyValue('--craft-panel').trim(),
        legacy:c.getPropertyValue('--moon-ui-text').trim(),
        legacyColor
      };
    });
    expect(palette.metal).toBe('#d9c2a1');
    expect(palette.panel).toBe('#1b161d');
    expect(['var(--craft-ivory)','#f1e5d6']).toContain(palette.legacy);
    expect(palette.legacyColor).toBe('rgb(241, 229, 214)');
    // Images and canvas must be genuinely ready; gradients alone are not art.
    if(entry.name==='characters'){
      // The approved A05 gallery has five contract cards, not the removed
      // three-column workshop-worker roster. Check actual decoded artwork.
      const art=page.locator('.cg-cards .cg-card__image');
      await expect(art).toHaveCount(5);
      await expect.poll(()=>art.evaluateAll(imgs=>
        imgs.length===5&&imgs.every(img=>(img as HTMLImageElement).complete&&
          (img as HTMLImageElement).naturalWidth>0)
      ),{timeout:20000}).toBe(true);
      await expect.poll(()=>page.locator('.cg-detail__hero-img').evaluate(img=>
        (img as HTMLImageElement).complete&&(img as HTMLImageElement).naturalWidth>0
      )).toBe(true);
    }
    if(entry.name==='town'){
      await expect.poll(()=>page.getByTestId('town-guide-painting').evaluate(img=>
        (img as HTMLImageElement).complete&&(img as HTMLImageElement).naturalWidth>0
      )).toBe(true);
    }
    if(entry.name==='workshop'){
      await expect(page.locator('#root.lab.gothic-workshop'))
        .toHaveAttribute('data-runtime-ready','true',{timeout:30000});
      await expect(page.locator('#stage canvas')).toBeVisible();
    }
    // Only design tokens and initial media readiness are checked, not 7 exhaustive E2Es.
    await page.addStyleTag({content:'nextjs-portal{display:none!important}'});
    await page.screenshot({path:'test-results/desktop-design-'+entry.name+'-v377.png',animations:'disabled'});
  }
});

test('private rooms allow full-width scenic inspection and return to saved story controls',async({page})=>{
  await page.setViewportSize({width:1440,height:900});
  await page.goto('/apartment/?visit=yuesha');
  const room=page.getByTestId('yuesha-private-room');
  await expect(room).toBeVisible({timeout:20000});
  await expect(room).toHaveAttribute('data-room-view','story');
  const scene=page.getByTestId('yuesha-room-stage');
  const before=await scene.boundingBox();
  expect(before).not.toBeNull();
  // Source is 16:9; desktop viewport must preserve composition and coordinates.
  expect(Math.abs(before!.width/before!.height-16/9)).toBeLessThan(.045);
  const toggle=page.getByTestId('room-scenic-toggle');
  await expect(toggle).toBeVisible();
  await toggle.click();
  await expect(room).toHaveAttribute('data-room-view','scenic');
  await expect(page.getByTestId('room-story-rail')).toBeHidden();
  await expect(page.locator('[data-hotspot-layout="object-id"]')).toBeHidden();
  await expect(page.getByTestId('room-focus-layer')).toBeHidden();
  await expect(page.getByTestId('room-scene-backdrop')).toBeVisible();
  const after=await scene.boundingBox();
  expect(after).not.toBeNull();
  expect(after!.width).toBeGreaterThan(before!.width*1.2);
  expect(Math.abs(after!.width/after!.height-16/9)).toBeLessThan(.045);
  await toggle.click();
  await expect(room).toHaveAttribute('data-room-view','story');
  await expect(page.getByTestId('room-story-rail')).toBeVisible();
  await expect(page.locator('[data-hotspot-layout="object-id"]')).toBeVisible();
  await expect(page.getByTestId('yuesha-dialogue')).toBeVisible();
});

test('mobile room retains investigation and offers the existing scenic-mode button',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/apartment/?visit=yuesha');
  const room=page.getByTestId('yuesha-private-room');
  await expect(room).toBeVisible({timeout:20000});
  await expect(room).toHaveAttribute('data-room-view','story');
  await expect(page.getByTestId('room-scenic-toggle')).toBeVisible();
  await expect(page.locator('[data-hotspot-layout="object-id"]')).toBeVisible();
  await expect(page.getByTestId('room-story-rail')).toBeVisible();
});

test('review-only room image compares a real 1920x1080 source without changing production art',async({page})=>{
  await page.setViewportSize({width:1440,height:900});
  await page.goto('/apartment/?visit=yuesha&roomArtReview=1');
  await expect(page.getByTestId('yuesha-private-room')).toBeVisible({timeout:20000});
  await expect(page.getByTestId('room-scene-backdrop')).toHaveAttribute('data-art-quality','concept');
  await page.getByTestId('room-art-review-toggle').click();
  await page.getByTestId('room-art-staged-candidate').click();
  await expect(page.getByTestId('room-scene-backdrop')).toHaveAttribute('data-local-preview','true');
  // Unapproved backgrounds must NEVER expose old gameplay hotspots or mutate
  // observation saves using physically incorrect object locations.
  await expect(page.locator('[data-hotspot-layout="object-id"]')).toHaveCount(0);
  await page.getByTestId('room-art-anchor-toggle').click();
  await expect(page.getByTestId('room-art-anchor-editor')).toBeVisible();
  await expect(page.getByTestId('room-art-anchor-export')).toBeDisabled();
  await page.getByTestId('room-art-anchor-canvas').click({position:{x:180,y:180}});
  await expect(page.getByTestId('room-art-anchor-marker-seal')).toBeVisible();
  await expect(page.getByTestId('room-art-anchor-progress')).toContainText('1/3');
  await page.getByTestId('room-art-anchor-toggle').click();
  await expect.poll(()=>page.getByTestId('room-background-frame').locator('img').evaluate(img=>
    (img as HTMLImageElement).naturalWidth)).toBeGreaterThanOrEqual(1920);
  await page.getByTestId('room-art-local-reset').click();
  await expect(page.getByTestId('room-scene-backdrop')).toHaveAttribute('data-local-preview','false');
  await expect(page.locator('[data-hotspot-layout="object-id"]')).toBeVisible();
});

test('PC salon review can compose three separately uploaded transparent props without touching saved investigation',async({page})=>{
  test.setTimeout(60000);
  await page.setViewportSize({width:1440,height:900});
  await page.goto('/apartment/?visit=yuesha&roomArtReview=1');
  await expect(page.getByTestId('yuesha-private-room')).toBeVisible({timeout:20000});
  await page.getByTestId('room-art-review-toggle').click();
  await page.getByTestId('room-art-staged-candidate').click();
  await expect(page.getByTestId('room-art-composite-export')).toBeDisabled();
  await expect(page.locator('[data-hotspot-layout="object-id"]')).toHaveCount(0);
  const data=await page.evaluate(()=>{
    const canvas=document.createElement('canvas');
    canvas.width=256;canvas.height=256;
    const ctx=canvas.getContext('2d')!;
    ctx.fillStyle='#b28c65';ctx.beginPath();ctx.ellipse(128,128,67,85,0,0,Math.PI*2);ctx.fill();
    return canvas.toDataURL('image/png').split(',')[1];
  });
  const buffer=Buffer.from(data,'base64');
  for(const id of ['seal','tea','ledger']){
    await page.getByTestId('room-art-prop-file-'+id).setInputFiles({
      name:id+'.png',mimeType:'image/png',buffer
    });
  }
  await page.getByTestId('room-art-anchor-toggle').click();
  const box=await page.getByTestId('room-art-anchor-canvas').boundingBox();
  expect(box).not.toBeNull();
  for(const [x,y] of [[.40,.45],[.60,.45],[.50,.73]]){
    await page.getByTestId('room-art-anchor-canvas').click({
      position:{x:Math.round(box!.width*x),y:Math.round(box!.height*y)}
    });
  }
  await expect(page.getByTestId('room-art-prop-preview')).toBeVisible();
  for(const id of ['seal','tea','ledger'])
    await expect(page.getByTestId('room-art-prop-'+id)).toBeVisible();
  await expect(page.getByTestId('room-art-composite-export')).toBeEnabled();
  await page.getByTestId('room-art-composite-export').click();
  await expect(page.getByTestId('room-art-composite-download')).toBeVisible({timeout:20000});
  await expect(page.getByTestId('room-art-composite-status')).toContainText('已生成');
  const [download]=await Promise.all([
    page.waitForEvent('download'),
    page.getByTestId('room-art-composite-download').click(),
  ]);
  expect(download.suggestedFilename()).toBe('yuesha-room-composite.UNAPPROVED.webp');
  await page.getByTestId('room-art-local-reset').click();
  await expect(page.getByTestId('room-art-prop-preview')).toHaveCount(0);
  await expect(page.locator('[data-hotspot-layout="object-id"]')).toBeVisible();
});

test('approved lobby layout retains the same image-first silhouette at 1648×928',async({page})=>{
  await page.setViewportSize({width:1648,height:928});
  await page.goto('/');
  const art=page.getByTestId('gothic-lobby-painting-image');
  await expect.poll(()=>art.evaluate(el=>(el as HTMLImageElement).naturalWidth)).toBeGreaterThan(1200);
  await expect.poll(()=>page.getByTestId('gothic-design-roster').locator('img').evaluateAll(
    images=>images.length===4&&images.every(img=>(img as HTMLImageElement).naturalWidth>0)
  )).toBe(true);
  const rail=await page.getByTestId('gothic-design-roster').boundingBox();
  const banner=await page.getByTestId('gothic-eclipse-feature').boundingBox();
  const right=await page.getByTestId('gothic-design-right').boundingBox();
  await expect.poll(()=>page.getByTestId('gothic-postcard-workshop-art')
    .evaluate(img=>(img as HTMLImageElement).naturalWidth)).toBeGreaterThanOrEqual(960);
  await expect.poll(()=>page.getByTestId('gothic-postcard-town-art')
    .evaluate(img=>(img as HTMLImageElement).naturalWidth)).toBeGreaterThanOrEqual(960);
  const dock=await page.getByRole('navigation',{name:'主要游戏功能'}).boundingBox();
  expect(rail&&banner&&right&&dock).toBeTruthy();
  expect(rail!.x+rail!.width).toBeLessThan(1648*.23);
  expect(banner!.x).toBeGreaterThan(1648*.73);
  expect(right!.y).toBeGreaterThan(banner!.y+banner!.height);
  expect(right!.y+right!.height).toBeLessThan(928-24);
  expect(dock!.y+dock!.height).toBeLessThan(110);
  expect(dock!.x).toBeGreaterThan(1200);
  expect(dock!.width).toBeLessThan(250);
  await page.addStyleTag({content:'nextjs-portal{display:none!important}'});
  await page.screenshot({path:'test-results/desktop-lobby-reference-1648.png',animations:'disabled'});
});

test('workshop and town use independent native 2K location artwork, not lobby painting',async({page})=>{
  test.setTimeout(75000);
  await page.setViewportSize({width:1440,height:900});
  await page.goto('/town/');
  await expect(page.getByTestId('moonwork-world')).toBeVisible({timeout:20000});
  const town=page.getByTestId('moonwork-background');
  await expect(town).toHaveCSS('background-image',/town-moonlit-gate\.[^)]*\.webp/);
  const townUrl=await town.evaluate(el=>{
    const image=getComputedStyle(el).backgroundImage;
    return image.match(/url\(["']?([^"')]+)["']?\)/)?.[1]??'';
  });
  // Next.js content-hashes imported image URLs in /_next/static/media/.
  expect(townUrl).toContain('town-moonlit-gate.');
  expect(townUrl).not.toContain('lobby-hero');
  const townWidth=await page.evaluate(async src=>{
    const image=new Image();image.src=src;await image.decode();return image.naturalWidth;
  },townUrl);
  expect(townWidth).toBe(1920);
  await expect(page.getByTestId('moonlit-market')).toBeVisible();
  await expect(page.getByTestId('scene-navigation-toggle')).toBeVisible();
  await expect(page.getByRole('navigation',{name:'月光工坊世界'})).toHaveCount(0);
  await page.goto('/workshop/');
  await expect(page.getByTestId('next-workshop-shell')).toBeVisible({timeout:20000});
  const root=page.locator('#root');
  await expect(root).toHaveCSS('background-image',/workshop-gothic-hall\.[^)]*\.webp/);
  await expect(root).toHaveAttribute('data-runtime-ready','true',{timeout:30000});
  await expect(page.locator('[data-backdrop-source="world-hall-2k"]')).toBeAttached({timeout:15000});
  await expect(page.getByTestId('v2-world-nav')).toHaveCount(0);
  await expect(page.getByTestId('scene-navigation-toggle')).toBeVisible();
  await page.addStyleTag({content:'nextjs-portal{display:none!important}'});
  await page.screenshot({path:'test-results/desktop-workshop-2k-v389.png',animations:'disabled'});
  await page.goto('/town/');
  await expect(page.getByTestId('moonlit-town-scene')).toBeVisible({timeout:20000});
  // Never approve a cold-loading blank cover as the final town visual.
  for(const imageId of ['town-painting','town-guide-painting']){
    await expect.poll(()=>page.getByTestId(imageId).evaluate(
      el=>(el as HTMLImageElement).naturalWidth),{timeout:20000})
      .toBeGreaterThan(0);
  }
  await page.screenshot({path:'test-results/desktop-town-2k-v389.png',animations:'disabled'});
});

test('desktop workshop prioritizes Pixi scene and expands console without restarting production',async({page})=>{
  test.setTimeout(75000);
  await page.setViewportSize({width:1440,height:900});
  await page.goto('/workshop/');
  const shell=page.getByTestId('next-workshop-shell');
  const stage=page.getByTestId('v2-stage');
  const consolePanel=page.getByTestId('workshop-console');
  const toggle=page.getByTestId('workshop-stage-layout-toggle');
  await expect(shell).toHaveAttribute('data-console-layout','scene');
  await expect(page.locator('#root')).toHaveAttribute('data-runtime-ready','true',{timeout:30000});
  await expect(toggle).toBeVisible();
  await expect(page.getByTestId('v2-shift')).toBeVisible();
  const stageBefore=await stage.boundingBox(),consoleBefore=await consolePanel.boundingBox();
  expect(stageBefore&&consoleBefore).toBeTruthy();
  expect(stageBefore!.width).toBeGreaterThan(700);
  expect(stageBefore!.height).toBeGreaterThan(300);
  expect(stageBefore!.y+stageBefore!.height).toBeLessThanOrEqual(consoleBefore!.y+1);
  await toggle.click();
  await expect(shell).toHaveAttribute('data-console-layout','expanded');
  const consoleExpanded=await consolePanel.boundingBox(),stageExpanded=await stage.boundingBox();
  expect(consoleExpanded!.height-consoleBefore!.height).toBeGreaterThan(60);
  expect(stageBefore!.height-stageExpanded!.height).toBeGreaterThan(60);
  await expect(page.getByTestId('v2-shift')).toBeVisible();
  await toggle.click();
  await expect(shell).toHaveAttribute('data-console-layout','scene');
  const stageRestored=await stage.boundingBox();
  expect(Math.abs(stageRestored!.height-stageBefore!.height)).toBeLessThan(3);
  await page.addStyleTag({content:'nextjs-portal{display:none!important}'});
  await page.screenshot({path:'test-results/desktop-workshop-stage-priority-v390.png',animations:'disabled'});
});

test('R12.72 desktop lobby right rail shares a single event height and keeps all destinations clickable',async({page})=>{
  await page.goto('/');
  for(const [width,height] of [[1100,720],[1440,900],[1648,928]]){
    await page.setViewportSize({width,height});
    const event=page.getByTestId('gothic-eclipse-feature');
    const rail=page.getByTestId('gothic-design-right');
    const art=page.getByTestId('gothic-lobby-painting-image');
    await expect.poll(()=>art.evaluate((img:HTMLImageElement)=>img.complete&&img.naturalWidth>0)).toBe(true);
    await expect(event).toBeVisible();
    await expect(rail).toBeVisible();
    const [card,posters]=await Promise.all([event.boundingBox(),rail.boundingBox()]);
    expect(card&&posters).toBeTruthy();
    expect(posters!.y-card!.y-card!.height).toBeGreaterThanOrEqual(8);
    expect(Math.abs(posters!.x-card!.x)).toBeLessThanOrEqual(1);
    expect(Math.abs(posters!.width-card!.width)).toBeLessThanOrEqual(1);
    expect(posters!.y+posters!.height).toBeLessThan(height-12);
    for(const id of ['gothic-reference-workshop','gothic-reference-town','gothic-right-memories']){
      const target=page.getByTestId(id);
      await expect(target).toBeVisible();
      await target.click({trial:true});
    }
    await expect(event).toHaveAttribute('href',/characters/);
    await event.click({trial:true});
    await page.screenshot({path:'test-results/desktop-r12-72-lobby-rail-'+width+'x'+height+'.png',animations:'disabled'});
  }
});

test('R12.72 postcard failures retain the corresponding location art, not the lobby heroine',async({page})=>{
  await page.setViewportSize({width:1440,height:900});
  await page.route('**/art/postcards/*.webp*',route=>route.abort());
  await page.goto('/');
  for(const [id,source] of [['gothic-postcard-workshop-art','workshop-gothic-hall'],['gothic-postcard-town-art','town-moonlit-gate']]){
    const image=page.getByTestId(id);
    await expect(image).toHaveAttribute('data-image-load','fallback');
    await expect.poll(()=>image.evaluate((img:HTMLImageElement)=>img.currentSrc)).toContain(source);
    await expect.poll(()=>image.evaluate((img:HTMLImageElement)=>img.complete&&img.naturalWidth>0)).toBe(true);
  }
});

test('R13.1-H lobby rails leave vertical breathing space and top hints open inside the viewport',async({page})=>{
  for(const [width,height] of [[1440,900],[1648,928],[1100,720],[390,844]]){
    await page.setViewportSize({width,height});
    await page.goto('/');
    const inbox=page.getByTestId('gothic-commission-status');
    await expect(inbox).toBeVisible();
    await inbox.hover();
    const hint=await inbox.evaluate(el=>{
      const p=getComputedStyle(el,'::after'),r=el.getBoundingClientRect();
      return {content:p.content,top:parseFloat(p.top),bottom:p.bottom,
        font:parseFloat(p.fontSize),width:parseFloat(p.width),
        height:parseFloat(p.height),anchorBottom:r.bottom,
        absoluteBottom:r.top+parseFloat(p.top)+parseFloat(p.height),
        right:r.right,alignment:p.right,transform:p.transform};
    });
    expect(hint.content).toContain('查看本日委托');
    expect(hint.top).toBeGreaterThan(0);
    expect(hint.font).toBeGreaterThanOrEqual(13);
    expect(hint.absoluteBottom).toBeLessThan(height);
    expect(hint.right-hint.width).toBeGreaterThanOrEqual(0);
    expect(hint.transform).toBe('none');
    await page.screenshot({path:'test-results/desktop-lobby-tooltip-'+width+'x'+height+'.png',animations:'disabled'});
    await page.mouse.move(width/2,height-5);
    await page.keyboard.press('Tab');
    await inbox.focus();
    await expect.poll(()=>inbox.evaluate(el=>getComputedStyle(el,'::after').content)).toContain('查看本日委托');
    await inbox.evaluate(el=>(el as HTMLElement).blur());
    if(width>=1100){
      const roster=await page.getByTestId('gothic-design-roster').boundingBox();
      const quest=await page.getByTestId('gothic-main-quest').boundingBox();
      const event=await page.getByTestId('gothic-eclipse-feature').boundingBox();
      const rail=await page.getByTestId('gothic-design-right').boundingBox();
      expect(roster&&quest&&event&&rail).toBeTruthy();
      expect(quest!.y).toBeGreaterThanOrEqual(roster!.y+roster!.height);
      expect(event!.height).toBeLessThanOrEqual(180);
      expect(rail!.y-event!.y-event!.height).toBeGreaterThanOrEqual(12);
      // Player feedback (2026-12-04): center the complete left/right
      // stacks, not their individual cards or the top HUD. Preserve the
      // central painting and equal outer horizontal margins.
      const leftCenter=(roster!.y+quest!.y+quest!.height)/2;
      const rightCenter=(event!.y+rail!.y+rail!.height)/2;
      expect(Math.abs(leftCenter-height/2)).toBeLessThanOrEqual(40);
      expect(Math.abs(rightCenter-height/2)).toBeLessThanOrEqual(32);
      expect(Math.abs(leftCenter-rightCenter)).toBeLessThanOrEqual(40);
      expect(Math.abs(roster!.x-(width-rail!.x-rail!.width))).toBeLessThanOrEqual(2);
      expect(quest!.y+quest!.height).toBeLessThan(height-24);
      expect(rail!.y+rail!.height).toBeLessThan(height-24);
      const profile=await page.getByRole('button',{name:'打开玩家资料'}).boundingBox();
      expect(profile).not.toBeNull();
      expect(roster!.y).toBeGreaterThanOrEqual(profile!.y+profile!.height+4);
      for(const id of ['gothic-resident-yuesha','gothic-resident-brook','gothic-resident-fern','gothic-resident-cinder','gothic-main-quest','gothic-eclipse-feature','gothic-reference-workshop','gothic-reference-town','gothic-right-memories'])
        await page.getByTestId(id).click({trial:true});
      await page.screenshot({path:'test-results/desktop-lobby-centered-'+width+'x'+height+'.png',animations:'disabled',style:'nextjs-portal{display:none!important}'});
      await expect(page.getByTestId('gothic-eclipse-feature').locator('.gothic-lobby__contract-faces')).toBeHidden();
    }
  }
});
