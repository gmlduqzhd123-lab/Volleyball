import { chromium, expect, test, webkit, type Locator, type Page } from "@playwright/test";
import type { Quiz, Rule } from "../src/lib";
import { APP_URL } from "./urls";

const base = process.env.AUDIT_BASE_URL ?? APP_URL;
const resultKey = "volleyball-quiz-result";
const retryWrongLabel = /^틀린 문제만 다시 풀기/;
const relatedRuleLabel = /관련 9인제 규칙/;

async function loadQuiz(page: Page) {
  const [quizzes, rules] = await Promise.all(
    ["quizzes", "rules"].map(file => page.request.get(new URL(`data/${file}.json`, base).href)),
  );
  expect(quizzes.ok()).toBe(true);
  expect(rules.ok()).toBe(true);
  const questions: Quiz[] = await quizzes.json();
  const regulations: Rule[] = await rules.json();
  expect(questions).toHaveLength(10);
  await page.goto(new URL("#/quiz", base).href, { waitUntil: "domcontentloaded" });
  return { questions, regulations };
}

async function activate(page: Page, target: Locator, touch: boolean) {
  if (!touch) {
    await target.click();
    return;
  }
  await target.scrollIntoViewIfNeeded();
  // Let the touch hit-testing viewport catch up after scrolling on WebKit.
  await page.evaluate(() => new Promise<void>(resolve => {
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
  }));
  await target.tap();
}

async function answer(page: Page, question: Quiz, correct: boolean, touch: boolean) {
  await expect(page.locator(".quiz-card h2")).toHaveText(question.question);
  const index = correct ? question.correctIndex : (question.correctIndex + 1) % question.choices.length;
  const choice = page.locator(".quiz-choices button").nth(index);
  await activate(page, choice, touch);
  await expect(choice).toHaveAttribute("aria-pressed", "true");
  await activate(page, page.getByRole("button", { name: "정답 확인", exact: true }), touch);
  const explanation = page.locator(".answer-explanation");
  await expect(explanation).toContainText(question.explanation);
  await expect(explanation).toHaveClass(new RegExp(correct ? "\\bcorrect\\b" : "\\bincorrect\\b"));
  return explanation;
}

async function advance(page: Page, last: boolean, touch: boolean) {
  await activate(page, page.getByRole("button", { name: last ? "결과 보기" : "다음 문제", exact: true }), touch);
}

async function checkRuleLink(page: Page, link: Locator, rule: Rule, touch: boolean, returnWithButton = false) {
  const ruleHash = `#/beginner/rule/${rule.id}`;
  await expect(link).toHaveAttribute("href", ruleHash);
  await activate(page, link, touch);
  await expect(page).toHaveURL(new URL(ruleHash, base).href);
  await expect(page.getByRole("button", { name: "규칙 배우기", exact: true })).toHaveAttribute("aria-pressed", "true");
  const heading = page.getByRole("heading", { name: rule.name, exact: true });
  await expect(heading).toBeInViewport();
  await expect(heading).toBeFocused();
  await expect(page.locator(".rule-card").filter({ has: heading })).toContainText(rule.summary);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  if (returnWithButton)
    await activate(page, page.getByRole("button", { name: "퀴즈로 돌아가기", exact: true }), touch);
  else
    await page.goBack();
  await expect(page).toHaveURL(new URL("#/quiz", base).href);
  await expect(link).toBeFocused();
  await expect(link).toBeInViewport();
}

for (const { engine, width, height, touch } of [
  { engine: chromium, width: 1440, height: 900, touch: false },
  { engine: chromium, width: 390, height: 844, touch: true },
  { engine: webkit, width: 320, height: 568, touch: true },
]) {
  test(`quiz rules and incorrect-only retries on ${engine.name()} at ${width}×${height}`, async () => {
    test.setTimeout(150_000);
    const browser = await engine.launch();
    try {
      const page = await browser.newPage({ viewport: { width, height }, hasTouch: touch, isMobile: touch });
      const { questions, regulations } = await loadQuiz(page);
      const missedIds = ["q2", "q8"];
      const missed = questions.filter(question => missedIds.includes(question.id));
      expect(missed).toHaveLength(2);
      for (const [index, question] of questions.entries()) {
        const correct = !missedIds.includes(question.id);
        const explanation = await answer(page, question, correct, touch);
        if (question.id === "q2") {
          const court = regulations.find(rule => rule.id === "court")!;
          await checkRuleLink(page, explanation.getByRole("link", { name: relatedRuleLabel }), court, touch);
          await expect(page.locator(".quiz-card h2")).toHaveText(question.question);
          await expect(explanation).toContainText(question.explanation);
          await expect(page.locator(".quiz-progress")).toContainText("2 / 10");
        }
        await advance(page, index === questions.length - 1, touch);
      }

      const result = page.locator(".quiz-result");
      await expect(result.locator(".score")).toContainText(/8\s*\/\s*10/);
      const stored = await page.evaluate(key => localStorage.getItem(key), resultKey);
      expect(JSON.parse(stored ?? "null")).toMatchObject({ ruleSet: "nine-player-v1", score: 8, total: 10 });
      const scoreRule = regulations.find(rule => rule.id === "score")!;
      const scoreLink = result.getByRole("link", { name: relatedRuleLabel })
        .and(result.locator('a[href="#/beginner/rule/score"]'));
      await checkRuleLink(page, scoreLink, scoreRule, touch, true);
      await expect(result.locator(".score")).toContainText(/8\s*\/\s*10/);

      const retryWrong = page.getByRole("button", { name: retryWrongLabel });
      await activate(page, retryWrong, touch);
      const progress = page.locator(".quiz-progress");
      await expect(progress).toContainText("1 / 2");
      await expect(progress).toContainText("오답 복습");
      await answer(page, missed[0], false, touch);
      await advance(page, false, touch);
      await expect(progress).toContainText("2 / 2");
      await answer(page, missed[1], true, touch);
      await advance(page, true, touch);
      await expect(result.locator(".score")).toContainText(/1\s*\/\s*2/);
      await expect(result.getByRole("heading", { name: "오답 복습을 마쳤어요!", exact: true })).toBeVisible();

      await activate(page, retryWrong, touch);
      await expect(progress).toContainText("1 / 1");
      await answer(page, missed[0], true, touch);
      await advance(page, true, touch);
      await expect(result.locator(".score")).toContainText(/1\s*\/\s*1/);
      await expect(retryWrong).toHaveCount(0);
      expect(await page.evaluate(key => localStorage.getItem(key), resultKey)).toBe(stored);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

      await activate(page, result.getByRole("button", { name: "다시 풀기", exact: true }), touch);
      await expect(progress).toContainText("1 / 10");
      await expect(page.locator(".quiz-card h2")).toHaveText(questions[0].question);
      await expect(page.locator(".quiz-card")).toContainText("지난 기록 8 / 10점");
    } finally {
      await browser.close();
    }
  });
}

test("an all-correct quiz has a full score and no incorrect-only retry", async ({ page }) => {
  const { questions } = await loadQuiz(page);
  for (const [index, question] of questions.entries()) {
    await answer(page, question, true, false);
    await advance(page, index === questions.length - 1, false);
  }
  const result = page.locator(".quiz-result");
  await expect(result.locator(".score")).toContainText(/10\s*\/\s*10/);
  await expect(result.getByRole("button", { name: retryWrongLabel })).toHaveCount(0);
  await expect(result.getByRole("link", { name: relatedRuleLabel })).toHaveCount(0);
  await expect(result.getByRole("button", { name: "다시 풀기", exact: true })).toBeVisible();
});
