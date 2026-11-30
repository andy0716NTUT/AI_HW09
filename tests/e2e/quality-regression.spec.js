import { test, expect } from '@playwright/test';

test('closed mobile navigation is skipped by keyboard and returns focus on Escape', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: '跳至主要內容' })).toBeFocused();
  await page.keyboard.press('Tab');
  const menu = page.getByRole('button', { name: '開啟導覽', exact: true });
  await expect(menu).toBeFocused();
  await menu.press('Enter');
  await expect(page.locator('.brand')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.locator('nav a').first()).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: '開啟導覽', exact: true })).toBeFocused();
  await expect(page.locator('nav')).not.toBeVisible();
});

test('all four card directions have real front/back content with keyboard flip', async ({ page }) => {
  await page.goto('pages/flashcards.html');
  await page.getByLabel('隨機順序').uncheck();
  const directions = [['ja-zh', 'こんにちは', '你好'], ['zh-ja', '你好', 'こんにちは'], ['kana-romaji', 'あ', 'a'], ['romaji-kana', 'a', 'あ']];
  for (const [direction, front, back] of directions) {
    await page.getByLabel('卡片方向').selectOption(direction);
    if (direction === 'ja-zh' || direction === 'zh-ja') await page.getByLabel('教材分類').selectOption('greetings');
    await page.getByRole('button', { name: '載入這組卡片', exact: true }).click();
    await expect(page.locator('.flashcard-word')).toHaveText(front);
    await page.locator('.flashcard').focus();
    await page.keyboard.press('Space');
    await expect(page.locator('.flashcard-word')).toHaveText(back);
  }
});

test('English-only speech voices never pretend to play Japanese', async ({ page }) => {
  await page.addInitScript(() => {
    const events = new EventTarget();
    window.__spoken = [];
    Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: {
      getVoices: () => [{ lang: 'en-US', name: 'English' }], cancel() {}, speak: utterance => window.__spoken.push(utterance.text),
      addEventListener: events.addEventListener.bind(events), removeEventListener: events.removeEventListener.bind(events)
    } });
  });
  await page.goto('pages/kana.html');
  await page.locator('.kana-cell').first().click();
  await expect(page.locator('#announcer')).toContainText('尚未提供日語語音');
  expect(await page.evaluate(() => window.__spoken)).toEqual([]);
});

test('delayed Japanese voices load, obey slow mode and cancel previous requests', async ({ page }) => {
  await page.addInitScript(() => {
    const events = new EventTarget();
    let ready = false;
    let scheduled = false;
    window.__audioStats = { spoken: [], cancelCount: 0 };
    Object.defineProperty(window, 'SpeechSynthesisUtterance', { configurable: true, value: class { constructor(text) { this.text = text; } } });
    Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: {
      getVoices() {
        if (!scheduled) { scheduled = true; setTimeout(() => { ready = true; events.dispatchEvent(new Event('voiceschanged')); }, 30); }
        return ready ? [{ lang: 'ja-JP', name: 'Test Japanese' }] : [];
      },
      cancel: () => window.__audioStats.cancelCount++,
      speak: utterance => window.__audioStats.spoken.push({ text: utterance.text, lang: utterance.lang, rate: utterance.rate, voice: utterance.voice.lang }),
      addEventListener: events.addEventListener.bind(events), removeEventListener: events.removeEventListener.bind(events)
    } });
  });
  await page.goto('pages/kana.html');
  await page.locator('.kana-cell').first().click();
  await expect.poll(async () => page.evaluate(() => window.__audioStats.spoken.length)).toBe(1);
  await page.getByLabel('慢速發音', { exact: true }).check();
  await page.locator('.kana-cell').nth(1).click();
  await expect.poll(async () => page.evaluate(() => window.__audioStats.spoken.length)).toBe(2);
  const stats = await page.evaluate(() => window.__audioStats);
  expect(stats.spoken[0]).toMatchObject({ text: 'あ', lang: 'ja-JP', rate: 0.9, voice: 'ja-JP' });
  expect(stats.spoken[1]).toMatchObject({ text: 'い', lang: 'ja-JP', rate: 0.65, voice: 'ja-JP' });
  expect(stats.cancelCount).toBeGreaterThanOrEqual(2);
});

test('all learning pages remain within a 390px viewport at 200% text size', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const name of ['', 'kana', 'vocabulary', 'grammar', 'conversation', 'flashcards', 'quiz', 'review', 'progress']) {
    await page.goto(name ? `pages/${name}.html` : './');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name || 'home').toBe(true);
  }
});

test('scheduled familiar cards are reachable from the review page', async ({ page }) => {
  await page.addInitScript(() => {
    const now = new Date(Date.now() - 3600000).toISOString();
    localStorage.setItem('nihongo-hub:v1', JSON.stringify({ schemaVersion: 1, learned: { kana: [], vocabulary: [], grammar: [], conversation: [] },
      favorites: [], familiar: { 'n5-food-002': { stage: 2, nextReview: now, lastReview: now } }, history: [], mistakes: {}, activity: {},
      preferences: { theme: 'light', romaji: true, meaning: true, slow: false }, lastPage: null }));
  });
  await page.goto('pages/review.html');
  await page.getByRole('link', { name: '複習到期卡片', exact: true }).click();
  await expect(page.getByLabel('只複習到期')).toBeChecked();
  await expect(page.locator('.flashcard-word')).toHaveText('お茶');
  await expect(page.locator('.quiz-meta')).toContainText('第 1 / 1 張');
});
