import { chromium, expect, test, webkit } from '@playwright/test';
import { APP_URL } from './urls';

const base = process.env.AUDIT_BASE_URL ?? APP_URL;
const screens = [
  { engine: chromium, width: 1440, height: 900, touch: false },
  { engine: chromium, width: 390, height: 844, touch: true },
  { engine: webkit, width: 320, height: 568, touch: true },
] as const;

for (const { engine, width, height, touch } of screens) {
  test(`video discovery and list return on ${engine.name()} at ${width}×${height}`, async () => {
    const browser = await engine.launch();
    try {
      const page = await browser.newPage({ viewport: { width, height }, hasTouch: touch, isMobile: touch });
      await page.goto(`${base}#/videos`);
      const cards = page.locator('.video-card');
      await expect(cards.first()).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      if (touch) {
        expect(await page.evaluate(() => scrollY)).toBe(0);
        await expect(cards.first().getByRole('heading')).toBeInViewport({ ratio: 1 });
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      }

      const select = page.getByRole('combobox', { name: '포지션 (9인제)' });
      const search = page.getByRole('textbox', { name: /검색/ });
      const roles = await select.evaluate(el => Array.from((el as HTMLSelectElement).options)
        .filter(option => option.value !== 'all')
        .map(option => ({ id: option.value, label: option.text.trim() })));
      expect(roles).toHaveLength(5);
      for (const role of roles) {
        await select.selectOption(role.id);
        const expected = await cards.evaluateAll(items => items.map(item => item.getAttribute('href')));
        expect(expected.length).toBeGreaterThan(0);
        await select.selectOption('all');
        await search.fill(role.label);
        await expect.poll(() => cards.evaluateAll(items => items.map(item => item.getAttribute('href')))).toEqual(expected);
        await search.fill('');
      }

      await search.fill('센터');
      const card = cards.nth(12);
      const heading = card.getByRole('heading');
      const href = await card.getAttribute('href');
      const headingY = () => heading.evaluate(el => el.getBoundingClientRect().top);
      for (const via of ['link', 'history'] as const) {
        await heading.evaluate(el => el.scrollIntoView({ block: 'center' }));
        const before = await headingY();
        if (touch) await heading.tap();
        else {
          await card.evaluate(el => (el as HTMLElement).focus({ preventScroll: true }));
          await page.keyboard.press('Enter');
        }
        await expect(page).toHaveURL(new URL(href!, base).href);
        await expect(page.locator('.player-launch')).toBeVisible();
        if (via === 'history') await page.goBack();
        else {
          const back = page.getByRole('link', { name: '영상 목록', exact: true });
          if (touch) await back.tap();
          else await back.click();
        }
        await expect(search).toHaveValue('센터');
        await expect(card).toHaveAttribute('href', href!);
        await expect(card).toBeFocused();
        await expect.poll(async () => Math.abs((await headingY()) - before)).toBeLessThanOrEqual(3);
      }
    } finally {
      await browser.close();
    }
  });
}
