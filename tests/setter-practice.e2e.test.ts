import { chromium, expect, test, webkit, type Locator } from '@playwright/test';
import { APP_URL } from './urls';

const base = process.env.AUDIT_BASE_URL ?? APP_URL;
const screens = [
  { engine: chromium, width: 1440, height: 900, touch: false },
  { engine: chromium, width: 390, height: 844, touch: true },
  { engine: webkit, width: 320, height: 568, touch: true },
] as const;

test('a role lesson keeps its own list and remembers a video saved from its detail', async ({ page }) => {
  await page.goto(`${base}#/videos`);
  await page.getByRole('button', { name: '초등 배구', exact: true }).click();
  await page.goto(`${base}#/videos/position/setter`);
  const cards = page.locator('.video-card');
  await expect(cards.first()).toBeVisible();
  const [first, second] = await cards.evaluateAll(items => items.slice(0, 2).map(item => item.getAttribute('href')!));
  const shells = page.locator('.video-card-shell');
  await shells.first().getByRole('button', { name: /^연습 목록에 담기/ }).click();
  await cards.nth(1).click();
  await page.locator('.detail-save-actions').getByRole('button', { name: /^연습 목록에 담기/ }).click();
  await page.getByRole('link', { name: '영상 목록', exact: true }).click();
  await expect(page).toHaveURL(/#\/videos\/position\/setter$/);
  await expect(cards.nth(1)).toBeFocused();
  await expect(cards.first()).toHaveAttribute('href', first);
  await expect(page.getByRole('combobox', { name: '포지션 (9인제)' })).toHaveValue('setter');
  await page.locator('#main-nav').getByRole('link', { name: '배구 영상', exact: true }).click();
  await expect(page.getByRole('button', { name: '초등 배구', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await page.goto(`${base}#/home`);
  await page.reload();
  await expect(page.getByRole('link', { name: '내 연습 이어하기' })).toHaveAttribute('href', second);
});

for (const { engine, width, height, touch } of screens) {
  test(`setter lesson, practice list and return visit on ${engine.name()} at ${width}×${height}`, async () => {
    const activate = (target: Locator) => touch ? target.tap() : target.click();
    const browser = await engine.launch();
    try {
      const context = await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch });
      const lesson = await context.newPage();
      await lesson.goto(`${base}#/beginner`);
      await lesson.getByRole('textbox', { name: '용어 검색' }).fill('세터');
      await activate(lesson.getByRole('heading', { name: '세터', exact: true }));
      await expect(lesson).toHaveURL(/#\/positions\/setter$/);
      await expect(lesson.getByRole('button', { name: /^선수 5,/ })).toHaveAttribute('aria-pressed', 'true');
      const role = lesson.locator('#role-detail');
      await expect(role.locator('.selected-role-location')).toContainText('선수 5');
      await expect(role.getByRole('heading', { name: '세터', exact: true })).toBeInViewport();

      const data = await (await context.request.get(new URL('data/videos.json', base).href)).json();
      const expected: string[] = data
        .filter((video: {category: string; positionTags: string[]}) => video.category === 'skill' && video.positionTags.includes('setter'))
        .map((video: {id: string}) => `#/video/${encodeURIComponent(video.id)}`);
      expect(expected.length).toBeGreaterThanOrEqual(2);
      await activate(role.getByRole('link', { name: /세터 연습 영상/ }));
      await expect(lesson).toHaveURL(/#\/videos\/position\/setter$/);
      await expect(lesson.getByRole('combobox', { name: '포지션 (9인제)' })).toHaveValue('setter');
      await expect(lesson.getByRole('button', { name: '기초 영상', exact: true })).toHaveAttribute('aria-pressed', 'true');
      const cards = lesson.locator('.video-card');
      await expect(cards).toHaveCount(expected.length);
      const links = await cards.evaluateAll(items => items.map(item => item.getAttribute('href')!));
      expect([...links].sort()).toEqual(expected.sort());
      for (const index of [0, 1]) {
        const card = lesson.locator('.video-card-shell').nth(index);
        await activate(card.getByRole('button', { name: /^연습 목록에 담기/ }));
        await expect(card.getByRole('button', { name: /^연습 목록에서 빼기/ })).toHaveAttribute('aria-pressed', 'true');
      }
      await expect(lesson.locator('iframe')).toHaveCount(0);
      await lesson.close();

      const returning = await context.newPage();
      await returning.goto(`${base}#/home`);
      const resume = returning.getByRole('link', { name: /내 연습 이어하기/ });
      await expect(resume).toHaveAttribute('href', links[0]);
      await activate(resume);
      await expect(returning).toHaveURL(new URL(links[0], base).href);
      const next = returning.getByRole('link', { name: /다음 연습/ });
      await expect(next).toHaveAttribute('href', links[1]);
      await activate(next);
      await expect(returning).toHaveURL(new URL(links[1], base).href);
      await expect(returning.locator('.player-launch')).toBeVisible();
      await expect(returning.locator('iframe')).toHaveCount(0);
      await returning.close();

      const later = await context.newPage();
      await later.goto(`${base}#/home`);
      await expect(later.getByRole('link', { name: /내 연습 이어하기/ })).toHaveAttribute('href', links[1]);
      expect(await later.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    } finally {
      await browser.close();
    }
  });
}
