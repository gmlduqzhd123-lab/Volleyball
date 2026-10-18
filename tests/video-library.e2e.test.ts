import { test, expect, chromium, webkit, devices, type Page } from '@playwright/test';
import { APP_URL } from './urls';

const base = (process.env.AUDIT_BASE_URL ?? APP_URL).replace(/\/?$/, '/');
const libraryKey = 'volleyball-video-library-v1';
const quizKey = 'volleyball-quiz-result';
const quizRecord = JSON.stringify({ ruleSet: 'nine-player-v1', score: 7, total: 10 });
type Entry = { id: string; title: string; href: string };

async function entries(page: Page): Promise<Entry[]> {
  return page.locator('.video-card').evaluateAll(cards => cards.map(card => {
    const href = card.getAttribute('href')!;
    return {
      id: decodeURIComponent(href.split('/').at(-1)!),
      href,
      title: card.querySelector('h3')!.textContent!.trim(),
    };
  }));
}
function shell(page: Page, entry: Entry) {
  return page.locator('.video-card-shell').filter({
    has: page.locator(`.video-card[href="${entry.href}"]`),
  });
}
function collection(page: Page, name: 'all' | 'favorites' | 'practice') {
  return page.locator('.collection-tabs').getByRole('button', {
    name: name === 'all' ? /^전체 영상\s*\d+$/ : name === 'favorites' ? /^즐겨찾기\s*\d+$/ : /^내 연습 목록\s*\d+$/,
    exact: true,
  });
}
async function saved(page: Page) {
  return page.evaluate(key => JSON.parse(localStorage.getItem(key)!), libraryKey);
}

test('save buttons keep the player closed, maintain independent collections and preserve the quiz record', async ({ page }) => {
  await page.goto(`${base}#/videos`);
  await expect(page.locator('.video-card')).toHaveCount(84);
  await page.evaluate(({ key, value }) => localStorage.setItem(key, value), { key: quizKey, value: quizRecord });
  const [first, second] = await entries(page);
  await shell(page, first).getByRole('button', { name: `즐겨찾기에 추가: ${first.title}`, exact: true }).click();
  await shell(page, first).getByRole('button', { name: `연습 목록에 담기: ${first.title}`, exact: true }).click();
  await shell(page, second).getByRole('button', { name: `즐겨찾기에 추가: ${second.title}`, exact: true }).click();
  await expect(page).toHaveURL(/#\/videos$/);
  await expect(page.locator('iframe')).toHaveCount(0);
  await expect(page.locator('.video-card')).toHaveCount(84);
  await expect(shell(page, first).getByRole('button', { name: `즐겨찾기에서 해제: ${first.title}`, exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(shell(page, first).getByRole('button', { name: `연습 목록에서 빼기: ${first.title}`, exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(collection(page, 'favorites')).toHaveText(/즐겨찾기\s*2/);
  await expect(collection(page, 'practice')).toHaveText(/내 연습 목록\s*1/);

  // Repeated removal/addition must restore one ID rather than append duplicates.
  for (let i = 0; i < 2; i++) {
    await shell(page, first).getByRole('button', { name: `즐겨찾기에서 해제: ${first.title}`, exact: true }).click();
    await shell(page, first).getByRole('button', { name: `즐겨찾기에 추가: ${first.title}`, exact: true }).click();
  }
  await expect.poll(async () => (await saved(page)).favorites.length).toBe(2);
  const record = await saved(page);
  expect(record.version).toBe(1);
  expect(new Set(record.favorites)).toEqual(new Set([first.id, second.id]));
  expect(record.practice).toEqual([first.id]);
  await collection(page, 'practice').click();
  await expect(page.locator('.video-card')).toHaveCount(1);
  await shell(page, first).getByRole('button', { name: `즐겨찾기에서 해제: ${first.title}`, exact: true }).click();
  await expect(page.locator('.video-card')).toHaveCount(1);
  await expect(collection(page, 'favorites')).toHaveText(/즐겨찾기\s*1/);
  await expect(collection(page, 'practice')).toHaveText(/내 연습 목록\s*1/);
  await collection(page, 'all').click();
  await expect(page.locator('.video-card')).toHaveCount(84);
  expect(await page.evaluate(key => localStorage.getItem(key), quizKey)).toBe(quizRecord);
});

test('practice ordering and both saved collections survive a full reload', async ({ page }) => {
  await page.goto(`${base}#/videos`);
  await expect(page.locator('.video-card')).toHaveCount(84);
  const selected = (await entries(page)).slice(0, 3);
  for (const entry of selected) {
    await shell(page, entry).getByRole('button', { name: `연습 목록에 담기: ${entry.title}`, exact: true }).click();
  }
  await shell(page, selected[1]).getByRole('button', { name: `즐겨찾기에 추가: ${selected[1].title}`, exact: true }).click();
  await collection(page, 'practice').click();
  expect((await entries(page)).map(entry => entry.id)).toEqual(selected.map(entry => entry.id));
  await expect(shell(page, selected[0]).getByRole('button', { name: `위로 이동: ${selected[0].title}`, exact: true })).toBeDisabled();
  await expect(shell(page, selected[2]).getByRole('button', { name: `아래로 이동: ${selected[2].title}`, exact: true })).toBeDisabled();
  await shell(page, selected[2]).getByRole('button', { name: `위로 이동: ${selected[2].title}`, exact: true }).click();
  await shell(page, selected[0]).getByRole('button', { name: `아래로 이동: ${selected[0].title}`, exact: true }).click();
  const expected = [selected[2].id, selected[0].id, selected[1].id];
  expect((await entries(page)).map(entry => entry.id)).toEqual(expected);
  await expect(page.locator('.practice-order')).toHaveCount(3);
  await expect(page.locator('.practice-order')).toContainText(['1', '2', '3']);
  await expect.poll(async () => (await saved(page)).practice).toEqual(expected);
  await page.reload();
  await collection(page, 'practice').click();
  await expect(page.locator('.video-card')).toHaveCount(3);
  expect((await entries(page)).map(entry => entry.id)).toEqual(expected);
  await collection(page, 'favorites').click();
  await expect(page.locator('.video-card')).toHaveCount(1);
  expect((await entries(page))[0].id).toBe(selected[1].id);
  await collection(page, 'all').click();
  await expect(page.locator('.video-card')).toHaveCount(84);
});

test('collection switches clear filters while detail actions and both return paths retain the chosen scope and filters', async ({ page }) => {
  await page.goto(`${base}#/videos`);
  await page.getByRole('button', { name: '기초 영상', exact: true }).click();
  await page.getByRole('textbox', { name: '영상 제목 검색' }).fill('스파이크');
  await page.getByLabel('포지션 (9인제)', { exact: true }).selectOption('defense');
  await expect(page.locator('.video-card')).toHaveCount(3);
  const selected = (await entries(page)).slice(0, 2);
  for (const entry of selected) await shell(page, entry).getByRole('button', { name: `즐겨찾기에 추가: ${entry.title}`, exact: true }).click();
  await collection(page, 'favorites').click();
  await expect(collection(page, 'favorites')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('textbox', { name: '영상 제목 검색' })).toHaveValue('');
  await expect(page.getByLabel('포지션 (9인제)', { exact: true })).toHaveValue('all');
  await expect(page.getByRole('button', { name: '전체', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.video-card')).toHaveCount(2);
  await page.getByRole('button', { name: '기초 영상', exact: true }).click();
  await page.getByRole('textbox', { name: '영상 제목 검색' }).fill('스파이크');
  await page.getByLabel('포지션 (9인제)', { exact: true }).selectOption('defense');

  for (const returnMode of ['browser', 'link']) {
    await shell(page, selected[0]).locator('.video-card').click();
    const actions = page.locator('.detail-save-actions');
    await expect(actions.getByRole('button', { name: `즐겨찾기에서 해제: ${selected[0].title}`, exact: true })).toHaveAttribute('aria-pressed', 'true');
    await actions.getByRole('button', { name: `즐겨찾기에서 해제: ${selected[0].title}`, exact: true }).click();
    await actions.getByRole('button', { name: `즐겨찾기에 추가: ${selected[0].title}`, exact: true }).click();
    if (returnMode === 'browser') {
      await actions.getByRole('button', { name: `연습 목록에 담기: ${selected[0].title}`, exact: true }).click();
      await page.goBack();
    } else {
      await actions.getByRole('button', { name: `연습 목록에서 빼기: ${selected[0].title}`, exact: true }).click();
      await page.getByRole('link', { name: '영상 목록', exact: true }).click();
    }
    await expect(collection(page, 'favorites')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('textbox', { name: '영상 제목 검색' })).toHaveValue('스파이크');
    await expect(page.getByLabel('포지션 (9인제)', { exact: true })).toHaveValue('defense');
    await expect(page.getByRole('button', { name: '기초 영상', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.video-card')).toHaveCount(2);
    await expect(page.locator('iframe')).toHaveCount(0);
  }
  expect((await saved(page)).practice).toEqual([]);
});

test('blocked or corrupt collection storage keeps original data and quiz records while allowing in-memory use', async ({ browser }) => {
  for (const mode of ['blocked', 'corrupt'] as const) {
    const context = await browser.newContext();
    try {
      const raw = mode === 'corrupt' ? '{"version":1,"favorites":[' : JSON.stringify({ version: 1, favorites: [], practice: [] });
      await context.addInitScript(({ key, raw, quizKey, quizRecord, mode }) => {
        const read = Storage.prototype.getItem;
        const write = Storage.prototype.setItem;
        write.call(localStorage, key, raw);
        write.call(localStorage, quizKey, quizRecord);
        (window as any).__readOriginalVideoLibrary = () => read.call(localStorage, key);
        if (mode === 'blocked') {
          Storage.prototype.getItem = function (name: string) {
            if (name === key) throw new DOMException('Storage access blocked', 'SecurityError');
            return read.call(this, name);
          };
          Storage.prototype.setItem = function (name: string, value: string) {
            if (name === key) throw new DOMException('Storage access blocked', 'SecurityError');
            return write.call(this, name, value);
          };
        }
      }, { key: libraryKey, raw, quizKey, quizRecord, mode });
      const page = await context.newPage();
      const errors: string[] = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(`${base}#/videos`);
      await expect(page.locator('.video-card')).toHaveCount(84);
      const first = (await entries(page))[0];
      await shell(page, first).getByRole('button', { name: `즐겨찾기에 추가: ${first.title}`, exact: true }).click();
      await shell(page, first).getByRole('button', { name: `연습 목록에 담기: ${first.title}`, exact: true }).click();
      await expect(page.locator('[role="status"], [role="alert"]').filter({ hasText: /저장|이번|메모리/ }).first()).toBeVisible();
      await collection(page, 'favorites').click();
      await expect(page.locator('.video-card')).toHaveCount(1);
      await collection(page, 'practice').click();
      await expect(page.locator('.video-card')).toHaveCount(1);
      expect(await page.evaluate(() => (window as any).__readOriginalVideoLibrary())).toBe(raw);
      expect(await page.evaluate(key => localStorage.getItem(key), quizKey)).toBe(quizRecord);
      expect(errors).toEqual([]);
    } finally { await context.close(); }
  }
});

test('unavailable saved videos do not block the visible practice order', async ({ page }) => {
  const videos = await (await page.request.get(`${base}data/videos.json`)).json();
  const ids = [videos[0].id, videos[1].id];
  await page.addInitScript(({ key, ids }) => localStorage.setItem(key,
    JSON.stringify({ version: 1, favorites: [], practice: [ids[0], 'unavailable-video', ids[1]] })), { key: libraryKey, ids });
  await page.goto(`${base}#/videos`);
  await collection(page, 'practice').click();
  await expect(page.locator('.video-card')).toHaveCount(2);
  const first = (await entries(page))[0];
  await shell(page, first).getByRole('button', { name: `아래로 이동: ${first.title}`, exact: true }).click();
  expect((await entries(page)).map(entry => entry.id)).toEqual([ids[1], ids[0]]);
  expect((await saved(page)).practice).toEqual([ids[1], 'unavailable-video', ids[0]]);
});

test('skill reference cards expose the storage warning as well as the save controls', async ({page}) => {
  await page.addInitScript(key => {
    const read = Storage.prototype.getItem;
    Storage.prototype.getItem = function(name) {
      if (name === key) throw new DOMException('Storage blocked', 'SecurityError');
      return read.call(this, name);
    };
  }, libraryKey);
  await page.goto(`${base}#/skill/underhand-pass`);
  await expect(page.locator('.video-card').first()).toBeVisible();
  await page.locator('.video-card-shell').first().getByRole('button', {name: /^즐겨찾기에 추가:/}).click();
  await expect(page.locator('.library-notice')).toHaveCount(1);
  await expect(page.locator('.library-notice')).toContainText('이 탭에서만');
});

test('320px Chromium and WebKit touch controls save, reorder and return from details without horizontal overflow', async () => {
  test.setTimeout(120000);
  for (const engine of [chromium, webkit]) {
    const browser = await engine.launch();
    try {
      const context = await browser.newContext({ ...devices[engine === webkit ? 'iPhone 13' : 'Pixel 7'], viewport: { width: 320, height: 568 } });
      const page = await context.newPage();
      const errors: string[] = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(`${base}#/videos`);
      await expect(page.locator('.video-card')).toHaveCount(84);
      const [first, second] = await entries(page);
      await shell(page, first).getByRole('button', { name: `즐겨찾기에 추가: ${first.title}`, exact: true }).tap();
      for (const entry of [first, second]) await shell(page, entry).getByRole('button', { name: `연습 목록에 담기: ${entry.title}`, exact: true }).tap();
      await expect(page).toHaveURL(/#\/videos$/);
      await expect(page.locator('iframe')).toHaveCount(0);
      await collection(page, 'practice').tap();
      await expect(page.locator('.video-card')).toHaveCount(2);
      await shell(page, second).getByRole('button', { name: `위로 이동: ${second.title}`, exact: true }).tap();
      expect((await entries(page)).map(entry => entry.id)).toEqual([second.id, first.id]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
      await shell(page, second).locator('.video-card').tap();
      await page.locator('.detail-save-actions').getByRole('button', { name: `연습 목록에서 빼기: ${second.title}`, exact: true }).tap();
      await expect(page.locator('iframe')).toHaveCount(0);
      await page.getByRole('link', { name: '영상 목록', exact: true }).tap();
      await expect(collection(page, 'practice')).toHaveAttribute('aria-pressed', 'true');
      await expect(page.locator('.video-card')).toHaveCount(1);
      expect((await entries(page))[0].id).toBe(first.id);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
      expect(errors).toEqual([]);
      await context.close();
    } finally { await browser.close(); }
  }
});
