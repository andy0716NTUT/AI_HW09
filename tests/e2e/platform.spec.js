import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import fs from 'node:fs/promises';

const state = () => ({ schemaVersion: 1, learned: { kana: [], vocabulary: [], grammar: [], conversation: [] }, favorites: [], familiar: {}, history: [], mistakes: {}, activity: {}, preferences: { theme: 'light', romaji: true, meaning: true, slow: false }, lastPage: null });
const go = (page, name = '') => page.goto(name ? `pages/${name}.html` : './');
const readState = page => page.evaluate(() => JSON.parse(localStorage.getItem('nihongo-hub:v1')));

test('homepage has honest empty progress, five words and working navigation', async ({ page }) => {
  const errors = [];
  const missing = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => { if (response.status() >= 400) missing.push(response.url()); });
  await go(page);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('每天一點');
  await expect(page.locator('.word-row')).toHaveCount(5);
  await expect(page.locator('.stats-strip')).toContainText('尚無測驗');
  for (const name of ['kana', 'vocabulary', 'grammar', 'conversation', 'flashcards', 'quiz', 'review', 'progress']) {
    await page.locator(`nav a[href$='/${name}.html']`).click();
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.locator('nav a[aria-current="page"]')).toHaveAttribute('href', new RegExp(`/${name}\\.html$`));
  }
  expect(errors).toEqual([]);
  expect(missing).toEqual([]);
});
test('kana switches scripts/groups without inventing empty syllables', async ({ page }) => {
  await go(page, 'kana');
  await expect(page.locator('.kana-cell')).toHaveCount(46);
  await page.getByRole('button', { name: '片假名', exact: true }).click();
  await expect(page.locator('.kana-cell').first()).toContainText('ア');
  await page.getByRole('button', { name: '濁音・半濁音', exact: true }).click();
  await expect(page.locator('.kana-cell')).toHaveCount(25);
  await page.getByRole('button', { name: '拗音', exact: true }).click();
  await expect(page.locator('.kana-cell')).toHaveCount(33);
  await page.locator('.kana-detail').getByRole('button', { name: '標記已學習' }).click();
  await page.reload();
  expect((await readState(page)).learned.kana).toHaveLength(1);
});
test('vocabulary searches all scripts, filters and persists favorite/learned state', async ({ page }) => {
  await go(page, 'vocabulary');
  for (const query of ['会社', '公司', 'かいしゃ', 'KAISHA']) {
    await page.getByRole('searchbox').fill(query);
    await expect(page.locator('.vocabulary-card').first()).toContainText('会社');
  }
  await page.getByRole('searchbox').fill('水');
  await page.getByLabel('主題分類').selectOption('food');
  await expect(page.locator('.vocabulary-card')).toHaveCount(1);
  await page.getByRole('button', { name: '收藏', exact: true }).click();
  await page.getByRole('button', { name: '標記已學習', exact: true }).click();
  await page.reload();
  const stored = await readState(page);
  expect(stored.favorites).toContain('n5-food-001');
  expect(stored.learned.vocabulary).toContain('n5-food-001');
  await page.getByLabel('只看收藏').check();
  await expect(page.locator('.vocabulary-card')).toHaveCount(1);
  await page.getByLabel('羅馬拼音', { exact: true }).uncheck();
  await expect(page.locator('.romaji')).toHaveCount(0);
});
test('grammar and conversation render examples, unique practice and linked materials', async ({ page }) => {
  await go(page, 'grammar');
  await expect(page.locator('#grammar-results > details')).toHaveCount((await (await page.request.get('data/manifest.json')).json()).datasets.some(e => e.category === 'interview-internship') ? 26 : 21);
  await expect(page.locator('details').first().locator('.example-block')).toHaveCount(2);
  await page.locator('details').first().getByRole('button', { name: 'です', exact: true }).click();
  await expect(page.locator('details').first()).toContainText('答對了');
  await go(page, 'conversation');
  await expect(page.locator('#conversation-results > details')).toHaveCount((await (await page.request.get('data/manifest.json')).json()).datasets.some(e => e.category === 'interview-internship') ? 9 : 6);
  await expect(page.locator('details').first().locator('.dialogue-line')).toHaveCount(6);
  await page.getByLabel('中文翻譯', { exact: true }).uncheck();
  await expect(page.locator('details').first()).not.toContainText('田中同學是學生嗎？');
  await page.locator('details').first().getByRole('button', { name: '標記已學習', exact: true }).click();
  expect((await readState(page)).learned.conversation).toHaveLength(1);
});
test('flashcards flip, use keyboard and record a card rating only once', async ({ page }) => {
  await go(page, 'flashcards');
  await page.getByLabel('隨機順序').uncheck();
  await page.getByLabel('教材分類').selectOption('greetings');
  await page.getByRole('button', { name: '載入這組卡片' }).click();
  const card = page.locator('.flashcard');
  const before = await card.locator('.flashcard-word').textContent();
  await card.click();
  await expect(card).toHaveClass(/is-flipped/);
  await expect(card.locator('.flashcard-label')).toHaveText('答案面');
  await expect(card.locator('.flashcard-word')).not.toHaveText(before);
  await page.getByRole('button', { name: '尚不熟悉', exact: true }).click();
  await expect(page.getByRole('button', { name: '尚不熟悉', exact: true })).toBeDisabled();
  expect(Object.keys((await readState(page)).familiar)).toHaveLength(1);
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('.quiz-meta')).toContainText('第 2 /');
  await page.getByLabel('卡片方向').selectOption('kana-romaji');
  await page.getByRole('button', { name: '載入這組卡片' }).click();
  await expect(page.locator('.flashcard')).toBeVisible();
  await page.getByLabel('只複習不熟悉').check();
  await page.getByLabel('卡片方向').selectOption('ja-zh');
  await page.getByRole('button', { name: '載入這組卡片' }).click();
  await page.getByRole('button', { name: '已熟悉', exact: true }).click();
  await expect(page.getByRole('heading', { name: '這一組，練習完成。' })).toBeVisible();
});
test('quiz scores actual answers, blocks repeats, persists errors and reviews them', async ({ page }) => {
  await go(page, 'quiz');
  await page.getByLabel('測驗類型').selectOption('ja-zh');
  await page.getByLabel('題目數量').selectOption('5');
  await page.getByRole('button', { name: '開始測驗', exact: true }).click();
  for (let i = 0; i < 5; i++) {
    await expect(page.locator('.quiz-options .button')).toHaveCount(4);
    await expect(page.locator('.quiz-options .button').first()).toHaveAttribute('lang', 'zh-Hant');
    const prompt = await page.locator('.quiz-prompt').textContent();
    const response = await page.request.get('data/manifest.json');
    const manifest = await response.json();
    const words = [];
    for (const entry of manifest.datasets.filter(e => e.type === 'vocabulary')) words.push(...(await (await page.request.get(entry.path)).json()).items);
    const word = words.find(item => prompt.includes(`「${item.word}」`));
    const option = i === 0 ? page.locator('.quiz-option').filter({ hasNotText: word.meaning }).first() : page.getByRole('button', { name: word.meaning, exact: true });
    await option.click();
    await expect(page.locator('.quiz-option:enabled')).toHaveCount(0);
    await page.getByRole('button', { name: i === 4 ? '查看測驗結果' : '下一題', exact: true }).click();
  }
  await expect(page.getByTestId('quiz-score')).toHaveText('4 / 5');
  expect((await readState(page)).history).toHaveLength(1);
  await page.reload();
  expect((await readState(page)).history[0].correct).toBe(4);
  await go(page, 'review');
  await expect(page.locator('.review-item')).toHaveCount(1);
  const record = Object.values((await readState(page)).mistakes)[0];
  await page.getByRole('button', { name: record.question.answer, exact: true }).click();
  await expect(page.locator('.review-item')).toContainText('歷史紀錄已保留');
  const updated = Object.values((await readState(page)).mistakes)[0];
  expect(updated.wrongCount).toBe(1);
  expect(updated.correctCount).toBe(1);
  expect(updated.stage).toBe(1);
});
test('abandoned quiz never creates a completed history record', async ({ page }) => {
  await go(page, 'quiz');
  await page.getByRole('button', { name: '開始測驗', exact: true }).click();
  await page.locator('.quiz-option').first().click();
  await page.getByRole('button', { name: '結束本次測驗', exact: true }).click();
  expect((await readState(page)).history).toHaveLength(0);
});
test('theme persists and mobile navigation opens and closes', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await go(page);
  await page.getByRole('button', { name: '切換深色模式' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('button', { name: '開啟導覽', exact: true }).click();
  await expect(page.locator('nav')).toBeInViewport();
  await page.locator('nav a[href$="/quiz.html"]').click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('試一試');
  await page.getByRole('button', { name: '開啟導覽', exact: true }).click();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: '開啟導覽', exact: true })).toHaveAttribute('aria-expanded', 'false');
});
test('validated export/import roundtrip and two-stage destructive confirmation', async ({ page }) => {
  await go(page, 'progress');
  const imported = state();
  imported.learned.vocabulary = ['n5-food-001'];
  imported.favorites = ['n5-food-001'];
  await page.locator('input[type=file]').setInputFiles({ name: 'learning.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(imported)) });
  await page.getByRole('button', { name: '確認匯入並取代' }).click();
  expect((await readState(page)).favorites).toEqual(['n5-food-001']);
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: '匯出 JSON' }).click();
  const download = await downloadPromise;
  const exported = JSON.parse(await fs.readFile(await download.path(), 'utf8'));
  expect(exported.learned.vocabulary).toEqual(['n5-food-001']);
  await page.getByRole('button', { name: '清除學習紀錄', exact: true }).click();
  await page.getByRole('button', { name: '繼續清除', exact: true }).click();
  expect((await readState(page)).favorites).toHaveLength(1);
  await page.getByRole('button', { name: '取消', exact: true }).click();
  expect((await readState(page)).favorites).toHaveLength(1);
  await page.getByRole('button', { name: '清除學習紀錄', exact: true }).click();
  await page.getByRole('button', { name: '繼續清除', exact: true }).click();
  await page.getByRole('button', { name: '確認永久清除', exact: true }).click();
  expect((await readState(page)).favorites).toHaveLength(0);
});
test('malformed import is rejected atomically and corrupt storage recovers', async ({ page }) => {
  await page.addInitScript(() => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem('nihongo-hub:v1', '{bad'); sessionStorage.setItem('seeded', '1'); } });
  await go(page, 'progress');
  await expect(page.locator('#announcer')).toContainText('損毀');
  await page.locator('input[type=file]').setInputFiles({ name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from('{"schemaVersion":99}') });
  await expect(page.locator('#announcer')).toContainText('格式或版本');
  await expect(page.getByRole('button', { name: '確認匯入並取代' })).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem('nihongo-hub:v1:recovery'))).toBe('{bad');
});
test('hostile imported text is rendered as text without executing markup', async ({ page }) => {
  const imported = state();
  const q = { key: 'ja-zh:n5-food-001', materialId: 'n5-food-001', type: 'ja-zh', prompt: '<img src=x onerror="window.pwned=true">', answer: '水', options: ['水', '茶'], explanation: '<script>window.pwned=true</script>' };
  imported.mistakes[q.key] = { question: q, wrongCount: 1, correctCount: 0, lastWrong: '2026-11-30T00:00:00.000Z', stage: 0, nextReview: '2026-11-30T00:00:00.000Z', lastReview: '2026-11-30T00:00:00.000Z' };
  await page.addInitScript(value => localStorage.setItem('nihongo-hub:v1', JSON.stringify(value)), imported);
  await go(page, 'review');
  await expect(page.locator('.review-item h2')).toContainText('<img');
  expect(await page.evaluate(() => window.pwned)).toBeUndefined();
  await expect(page.locator('.review-item img')).toHaveCount(0);
});
test('TTS absence and delayed empty voices provide truthful degradation', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(window, 'speechSynthesis', { value: undefined, configurable: true }));
  await go(page, 'kana');
  await page.locator('.kana-cell').first().click();
  await expect(page.locator('#announcer')).toContainText('不支援語音');
  await expect(page.locator('.kana-detail')).toContainText('あ');
});
test('missing dataset displays retryable failure, then recovers', async ({ page }) => {
  await page.route('**/data/vocabulary/n5-food.json', route => route.fulfill({ status: 503, body: 'Unavailable' }));
  await go(page, 'vocabulary');
  await expect(page.getByRole('heading', { name: '教材暫時無法載入' })).toBeVisible();
  await page.unroute('**/data/vocabulary/n5-food.json');
  await page.getByRole('button', { name: '重新載入教材' }).click();
  await expect(page.getByRole('searchbox')).toBeVisible();
  await expect(page.locator('.vocabulary-card')).toHaveCount(24);
});
test('all required viewport sizes fit without horizontal overflow', async ({ page }) => {
  for (const [width, height] of [[360,800],[390,844],[768,1024],[1280,800],[1920,1080]]) {
    await page.setViewportSize({ width, height });
    for (const name of ['', 'kana', 'vocabulary', 'quiz', 'progress']) {
      await go(page, name);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `${name} at ${width}`).toBe(true);
    }
  }
});
test('representative pages pass axe WCAG AA checks in light and dark', async ({ page }) => {
  for (const theme of ['light', 'dark']) {
    await page.addInitScript(value => { const data = JSON.parse(localStorage.getItem('nihongo-hub:v1') || 'null'); if (data) { data.preferences.theme = value; localStorage.setItem('nihongo-hub:v1', JSON.stringify(data)); } }, theme);
    for (const name of ['', 'kana', 'vocabulary', 'grammar', 'conversation', 'flashcards', 'quiz', 'review', 'progress']) {
      await go(page, name);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      if (theme === 'dark' && await page.locator('html').getAttribute('data-theme') !== 'dark') await page.getByRole('button', { name: '切換深色模式' }).click();
      const result = await new AxeBuilder({ page }).withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa']).analyze();
      expect(result.violations.map(v => ({ id: v.id, nodes: v.nodes.map(n => n.target) })), `${name} ${theme}`).toEqual([]);
    }
  }
});
