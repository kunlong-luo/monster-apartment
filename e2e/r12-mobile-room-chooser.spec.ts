import {expect,test} from '@playwright/test';
import {mkdirSync} from 'node:fs';

test('mobile apartment keeps room entrances available without covering the character',async({page})=>{
  test.setTimeout(75_000);
  await page.setViewportSize({width:390,height:844});
  await page.goto('/apartment/',{waitUntil:'domcontentloaded'});
  const toggle=page.getByTestId('ga-room-menu-toggle');
  const panel=page.getByTestId('ga-room-menu-panel');
  await expect(toggle).toBeVisible();
  await expect(toggle).toHaveAttribute('aria-expanded','false');
  await expect(toggle).toContainText('人物房间 · 4 间');
  await expect(page.getByTestId('ga-room-0')).toBeHidden();
  await expect(page.getByTestId('ga-room-3')).toBeHidden();
  await expect(page.getByTestId('ga-day')).toHaveText('1');

  mkdirSync('visual-evidence/apartment',{recursive:true});
  await page.screenshot({path:'visual-evidence/apartment/mobile-room-chooser-closed-390.png',animations:'disabled'});

  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded','true');
  await expect(panel).toBeVisible();
  for(let i=0;i<4;i++){
    const door=page.getByTestId('ga-room-'+i);
    await expect(door).toBeVisible();
    // A visible DOM box alone does not prove the story panel is not
    // painting above it. Check the actual pointer hit target.
    await expect.poll(()=>door.evaluate(el=>{
      const r=el.getBoundingClientRect();
      const target=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
      return target!==null&&el.contains(target);
    })).toBe(true);
  }

  const bounds=await panel.boundingBox();
  expect(bounds).not.toBeNull();
  expect(bounds!.x).toBeGreaterThanOrEqual(0);
  expect(bounds!.x+bounds!.width).toBeLessThanOrEqual(390.5);
  expect(bounds!.y+bounds!.height).toBeLessThanOrEqual(844.5);
  await page.screenshot({path:'visual-evidence/apartment/mobile-room-chooser-open-390.png',animations:'disabled'});

  await page.getByTestId('ga-room-2').focus();
  await page.keyboard.press('Escape');
  await expect(toggle).toHaveAttribute('aria-expanded','false');
  await expect(toggle).toBeFocused();
  await toggle.click();
  await page.getByTestId('ga-room-0').click();
  await expect(page.getByTestId('yuesha-private-room')).toBeVisible();
  await page.getByRole('button',{name:'关闭月纱对话'}).click();
  await expect(toggle).toHaveAttribute('aria-expanded','false');

  // Desktop is still the same always-visible four-character rail with no extra toggle.
  await page.setViewportSize({width:1440,height:900});
  await expect(toggle).toBeHidden();
  for(let i=0;i<4;i++)await expect(page.getByTestId('ga-room-'+i)).toBeVisible();
  await page.screenshot({path:'visual-evidence/apartment/desktop-room-chooser-1440.png',animations:'disabled'});
});
