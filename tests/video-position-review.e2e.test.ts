import { expect, test } from '@playwright/test';
import { APP_URL } from './urls';
const base = process.env.AUDIT_BASE_URL ?? APP_URL;

test('reviewed roles filter saved collections without losing the personal practice order', async ({page}) => {
  const practice = ['spike-02','underhand-02','overhand-01'];
  await page.addInitScript(ids => localStorage.setItem('volleyball-video-library-v1',JSON.stringify({version:1,favorites:ids,practice:ids})),practice);
  for (const width of [1440,390]) {
    await page.setViewportSize({width,height:900});
    await page.goto(`${base}#/videos`);
    for (const name of [/^즐겨찾기\s*3$/, /^내 연습 목록\s*3$/]) {
      await page.locator('.collection-tabs').getByRole('button',{name}).click();
      const select = page.getByLabel('포지션 (9인제)',{exact:true});
      for (const [role,label,id] of [['setter','세터','overhand-01'],['left','레프트','spike-02'],['right','라이트','spike-02'],['center','센터','spike-02'],['defense','수비 담당','underhand-02']]) {
        await select.selectOption(role);
        await expect(page.locator('.video-card')).toHaveCount(1);
        await expect(page.locator('.video-card')).toHaveAttribute('href',`#/video/${id}`);
        await expect(page.locator('.video-card .tags')).toContainText(label);
        expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
      }
      await select.selectOption('all');
      await expect(page.locator('.video-card')).toHaveCount(3);
    }
    expect(await page.locator('.video-card').evaluateAll(cards=>cards.map(card=>card.getAttribute('href')))).toEqual(practice.map(id=>`#/video/${id}`));
    expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('volleyball-video-library-v1')!).practice)).toEqual(practice);
    await page.locator('.collection-tabs').getByRole('button',{name:/^전체 영상\s*84$/}).click();
    await expect(page.locator('.video-card')).toHaveCount(84);
    await expect(page.locator('iframe')).toHaveCount(0);
  }
});
