import { chromium, expect, test, webkit, type Locator } from '@playwright/test';
import type { Skill, Video } from '../src/lib';
import { APP_URL } from './urls';

const base = process.env.AUDIT_BASE_URL ?? APP_URL;
const screens = [
  { engine: chromium, width: 1440, height: 900, touch: false },
  { engine: chromium, width: 390, height: 844, touch: true },
  { engine: webkit, width: 320, height: 568, touch: true },
];

// Labels and colors can vary even when every card accidentally uses the same pose.
function pathsOf(drawing: Locator) {
  return drawing.locator('path').evaluateAll(paths => paths.map(path => path.getAttribute('d')).join('|'));
}

for (const { engine, width, height, touch } of screens) {
  test(`six skill illustrations and related videos on ${engine.name()} at ${width}×${height}`, async () => {
    test.setTimeout(150_000);
    const browser = await engine.launch();
    try {
      const page = await browser.newPage({ viewport: { width, height }, isMobile: touch, hasTouch: touch });
      async function activate(link: Locator) {
        if (!touch) {
          await link.click();
          return;
        }
        await link.scrollIntoViewIfNeeded();
        // Let WebKit commit the scroll to its touch hit-testing viewport first.
        await page.evaluate(() => new Promise<void>(resolve => {
          requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
        }));
        await link.tap();
      }
      const [lessonsResponse, videosResponse] = await Promise.all([
        page.request.get(new URL('data/skills.json', base).href),
        page.request.get(new URL('data/videos.json', base).href),
      ]);
      expect(lessonsResponse.ok()).toBe(true);
      expect(videosResponse.ok()).toBe(true);
      const lessons: Skill[] = await lessonsResponse.json();
      const videos: Video[] = await videosResponse.json();
      expect(lessons).toHaveLength(6);
      const drawings = new Set<string>();
      await page.goto(`${base}#/skills`, { waitUntil: 'domcontentloaded' });

      for (const skill of lessons) {
        const skillLink = page.locator('.skill-card').filter({ has: page.getByRole('heading', { name: skill.name, exact: true }) });
        const preview = skillLink.getByRole('img', { name: new RegExp(skill.name) });
        await expect(preview).toBeVisible();
        await expect(preview).toHaveAccessibleDescription(/\S+/);
        const geometry = await pathsOf(preview);
        expect(geometry).not.toBe('');
        drawings.add(geometry);
        await activate(skillLink.getByRole('heading', { name: skill.name, exact: true }));
        await expect(page).toHaveURL(new URL(`#/skill/${skill.id}`, base).href);
        const figure = page.locator('.skill-motion');
        const diagram = figure.getByRole('img', { name: new RegExp(skill.name) });
        await diagram.scrollIntoViewIfNeeded();
        await expect(diagram).toBeInViewport({ ratio: 1 });
        await expect(diagram).toHaveAccessibleDescription(/\S+/);
        await expect(figure.locator('figcaption')).toHaveText(/\S+/);
        expect(await pathsOf(diagram)).toBe(geometry);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

        const current = skill.videoIds[0];
        const source = page.locator(`.video-card[href="#/video/${current}"]`);
        const sourceHeading = source.getByRole('heading');
        const sourceTitle = await sourceHeading.innerText();
        await activate(sourceHeading);
        await expect(page.getByRole('heading', { name: '함께 볼 영상', exact: true })).toBeVisible();
        const cards = page.getByRole('region', { name: '함께 볼 영상' }).locator('.video-card');
        await expect(cards).toHaveCount(3);
        const hrefs = await cards.evaluateAll(links => links.map(link => link.getAttribute('href')!));
        const eligible = videos.filter(video => video.id !== current &&
          (skill.videoIds.includes(video.id) || video.skillTags?.includes(skill.name)))
          .map(video => `#/video/${video.id}`);
        expect(new Set(hrefs).size).toBe(3);
        for (const href of hrefs) expect(eligible).toContain(href);
        await activate(cards.first().getByRole('heading'));
        await expect(page).toHaveURL(new URL(hrefs[0], base).href);
        await expect(page.locator('.player-launch')).toBeVisible();
        await expect(page.locator('iframe')).toHaveCount(0);
        await page.goBack();
        await expect(page).toHaveURL(new URL(`#/video/${current}`, base).href);
        await expect(page.getByRole('heading', { name: sourceTitle, level: 1, exact: true })).toBeVisible();
        await page.goBack();
        await expect(page).toHaveURL(new URL(`#/skill/${skill.id}`, base).href);
        await expect(page.getByRole('heading', { name: skill.name, level: 1, exact: true })).toBeVisible();
        await activate(page.getByRole('link', { name: '기술 교실', exact: true }));
        await expect(page.getByRole('heading', { name: '배구 기술 교실', exact: true })).toBeVisible();
      }
      expect(drawings.size).toBe(lessons.length);
    } finally {
      await browser.close();
    }
  });
}
