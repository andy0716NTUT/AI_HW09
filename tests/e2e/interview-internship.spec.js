import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const category = 'interview-internship';
const go = (page, name) => page.goto(`pages/${name}.html`);

test('interview words and grammar are searchable and filter to N4', async ({ page }) => {
  await go(page, 'vocabulary');
  await page.getByLabel('主題分類').selectOption(category);
  await page.getByLabel('學習程度（推估）').selectOption('N4');
  await expect(page.locator('.vocabulary-card')).toHaveCount(20);
  for (const query of ['履歴書', '履歷表', 'りれきしょ', 'RIREKISHO']) {
    await page.getByRole('searchbox').fill(query);
    await expect(page.locator('.vocabulary-card')).toHaveCount(1);
    await expect(page.locator('.vocabulary-card')).toContainText('履歴書');
  }
  await page.getByRole('searchbox').fill('');
  await page.getByLabel('學習程度（推估）').selectOption('N5');
  await expect(page.locator('.vocabulary-card')).toHaveCount(0);
  await expect(page.getByText('試試其他關鍵字、分類或程度。')).toBeVisible();

  await go(page, 'grammar');
  await page.getByLabel('文法單元').selectOption(category);
  await page.getByLabel('程度（推估）').selectOption('N4');
  const lessons = page.locator('#grammar-results > details');
  await expect(lessons).toHaveCount(5);
  for (const lesson of await lessons.all()) await expect(lesson.locator('.example-block')).toHaveCount(2);
  await lessons.first().getByRole('button', { name: '作った', exact: true }).click();
  await expect(lessons.first()).toContainText('答對了');
  await expect(lessons.first().locator('.practice-options button:enabled')).toHaveCount(0);
  await page.getByLabel('程度（推估）').selectOption('N5');
  await expect(lessons).toHaveCount(0);
});

test('all three interview dialogues support display controls, related links and TTS fallback', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(window, 'speechSynthesis', { value: undefined, configurable: true }));
  await go(page, 'conversation');
  await page.getByLabel('會話主題').selectOption(category);
  await page.getByLabel('程度（推估）').selectOption('N4');
  const lessons = page.locator('#conversation-results > details');
  await expect(lessons).toHaveCount(3);
  for (const [index, lesson] of (await lessons.all()).entries()) await expect(lesson.locator('.dialogue-line')).toHaveCount([8, 6, 8][index]);
  await lessons.first().getByRole('button', { name: /^播放整段會話/ }).click();
  await expect(page.locator('#announcer')).toContainText('不支援語音');
  await expect(lessons.first()).toContainText('林と申します');
  await page.getByLabel('羅馬拼音', { exact: true }).uncheck();
  await page.getByLabel('中文翻譯', { exact: true }).uncheck();
  await expect(lessons.locator('.romaji')).toHaveCount(0);
  await expect(lessons.first()).not.toContainText('首先，請做自我介紹。');
  await lessons.first().getByRole('link', { name: /^〜たことがあります/ }).click();
  await expect(page).toHaveURL(/grammar\.html#n4-interview-grammar-001$/);
  await expect(page.locator('#n4-interview-grammar-001')).toHaveAttribute('open', '');
  await go(page, 'conversation');
  await page.getByLabel('會話主題').selectOption(category);
  await lessons.first().getByRole('link', { name: /^応募する/ }).click();
  await expect(page.locator('.vocabulary-card')).toHaveCount(1);
  await expect(page.locator('.vocabulary-card')).toContainText('応募する');
});

test('interview deck exposes twenty cards with keyboard flipping and persisted ratings', async ({ page }) => {
  await go(page, 'flashcards');
  await page.getByLabel('隨機順序').uncheck();
  await page.getByLabel('教材分類').selectOption(category);
  await page.getByRole('button', { name: '載入這組卡片' }).click();
  await expect(page.locator('.quiz-meta')).toContainText('第 1 / 20 張');
  await expect(page.locator('.flashcard')).toHaveAttribute('data-material-id', 'n4-interview-word-001');
  await page.locator('.flashcard').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.flashcard')).toHaveClass(/is-flipped/);
  await expect(page.locator('.flashcard-word')).toHaveText('面試');
  await page.getByRole('button', { name: '尚不熟悉', exact: true }).click();
  await expect(page.getByRole('button', { name: '尚不熟悉', exact: true })).toBeDisabled();
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('nihongo-hub:v1')));
  expect(stored.familiar['n4-interview-word-001'].stage).toBe(0);
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('.flashcard')).toHaveAttribute('data-material-id', 'n4-interview-word-002');
});

test('interview mixed quiz serves vocabulary, grammar and conversation and saves real score', async ({ page }) => {
  await page.addInitScript(() => {
    let seed = 7;
    Math.random = () => {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  });
  const authored = {};
  for (const kind of ['vocabulary', 'grammar', 'conversation']) {
    const response = await page.request.get(`data/${kind}/interview-internship.json`);
    authored[kind] = (await response.json()).items;
  }
  const expected = new Map(authored.vocabulary.map(item => [`「${item.word}」的中文意思是？`, { answer: item.meaning, type: 'ja-zh' }]));
  for (const kind of ['grammar', 'conversation']) {
    for (const item of authored[kind]) {
      for (const question of item.questions) expected.set(question.prompt, { answer: question.answer, type: kind });
    }
  }
  await go(page, 'quiz');
  await page.getByLabel('測驗類型').selectOption('mixed');
  await page.getByLabel('教材分類').selectOption(category);
  await page.getByLabel('程度（推估）').selectOption('N4');
  await page.getByLabel('題目數量').selectOption('20');
  await page.getByRole('button', { name: '開始測驗', exact: true }).click();
  const seen = new Set();
  const types = new Set();
  for (let index = 0; index < 20; index++) {
    const prompt = await page.locator('.quiz-prompt').textContent();
    expect(expected.has(prompt), prompt).toBe(true);
    expect(seen.has(prompt), prompt).toBe(false);
    seen.add(prompt);
    const question = expected.get(prompt);
    types.add(question.type);
    await page.locator('.quiz-options').getByRole('button', { name: question.answer, exact: true }).click();
    await expect(page.locator('.quiz-options button:enabled')).toHaveCount(0);
    await page.getByRole('button', { name: index === 19 ? '查看測驗結果' : '下一題', exact: true }).click();
  }
  expect([...types].sort()).toEqual(['conversation', 'grammar', 'ja-zh']);
  await expect(page.getByTestId('quiz-score')).toHaveText('20 / 20');
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('nihongo-hub:v1')));
  expect(stored.history).toHaveLength(1);
  expect(stored.history[0]).toMatchObject({ type: 'mixed', correct: 20, total: 20 });
});

test('long interview lessons fit mobile and desktop in light and dark with no axe violations', async ({ page }) => {
  for (const width of [360, 390, 768, 1280, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    for (const name of ['vocabulary', 'grammar', 'conversation']) {
      await go(page, name);
      const label = { vocabulary: '主題分類', grammar: '文法單元', conversation: '會話主題' }[name];
      await page.getByLabel(label).selectOption(category);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${name} ${width}`).toBe(true);
    }
  }
  for (const name of ['vocabulary', 'grammar', 'conversation']) {
    await go(page, name);
    await page.getByLabel({ vocabulary: '主題分類', grammar: '文法單元', conversation: '會話主題' }[name]).selectOption(category);
    for (const theme of ['light', 'dark']) {
      if (await page.locator('html').getAttribute('data-theme') !== theme) {
        await page.getByRole('button', { name: theme === 'dark' ? '切換深色模式' : '切換淺色模式' }).click();
      }
      // Contrast sampling must use the settled theme rather than an intermediate transition color.
      await page.waitForFunction(() => document.getAnimations().every(animation => animation.playState !== 'running'));
      const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
      expect(result.violations, `${name} ${theme}`).toEqual([]);
    }
  }
});
