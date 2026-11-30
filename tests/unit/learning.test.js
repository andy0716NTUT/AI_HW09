import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { DataLoader } from '../../assets/js/core/data-loader.js';
import { filterContent, dailyItems, seededRandom } from '../../assets/js/utils/content.js';
import { createQuestions, QuizSession, shuffle } from '../../assets/js/core/quiz-engine.js';
import { createStorage, emptyState, parseImport, validateState, STORAGE_KEY } from '../../assets/js/core/storage.js';
import { schedule, isDue } from '../../assets/js/core/scheduler.js';

const root = new URL('../../', import.meta.url);
const manifest = JSON.parse(await fs.readFile(new URL('data/manifest.json', root), 'utf8'));
const data = { kana: [], vocabulary: [], grammar: [], conversation: [] };
for (const entry of manifest.datasets) data[entry.type].push(...JSON.parse(await fs.readFile(new URL(entry.path, root), 'utf8')).items);
const memory = () => {
  const values = new Map();
  return { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key) };
};
const now = Date.UTC(2026, 10, 30, 2);
const question = { key: 'ja-zh:n5-food-001', materialId: 'n5-food-001', type: 'ja-zh', prompt: '水的意思？',
  options: ['水', '茶'], answer: '水', explanation: '水（みず）是水。' };

test('loader resolves deployment prefix and caches concurrent requests', async () => {
  let calls = 0;
  const loader = new DataLoader('https://example.org/AI_HW09/', async url => {
    calls++;
    assert.equal(url.href, 'https://example.org/AI_HW09/data/manifest.json');
    return { ok: true, json: async () => manifest };
  });
  await Promise.all([loader.manifest(), loader.manifest()]);
  assert.equal(calls, 1);
});
test('loader retries failed fetch without retaining rejection', async () => {
  let calls = 0;
  const loader = new DataLoader('https://example.org/AI_HW09/', async () => ++calls === 1 ? { ok: false, status: 503 } : { ok: true, json: async () => manifest });
  await assert.rejects(loader.manifest(), /503/);
  assert.equal((await loader.manifest()).length, manifest.datasets.length);
  assert.equal(calls, 2);
});
test('loader rejects cross-origin paths and invalid dataset shape', async () => {
  const loader = new DataLoader('https://example.org/AI_HW09/', async () => ({ ok: true, json: async () => ({ id: 'wrong', items: [] }) }));
  await assert.rejects(loader.json('https://evil.org/data.json'), /範圍/);
  await assert.rejects(loader.dataset(manifest.datasets[0]), /不一致/);
});
test('loader reads every manifest-driven production dataset', async () => {
  const loader = new DataLoader('https://example.org/AI_HW09/', async url => ({ ok: true,
    json: async () => JSON.parse(await fs.readFile(new URL(url.pathname.replace('/AI_HW09/', ''), root), 'utf8')) }));
  for (const kind of Object.keys(data)) assert.equal((await loader.load(kind)).length, data[kind].length);
});
test('search supports Japanese, Chinese, kana and case-insensitive romaji', () => {
  for (const query of ['会社', '公司', 'かいしゃ', 'KAISHA']) assert(filterContent(data.vocabulary, { query }).some(item => item.word === '会社'));
  assert(filterContent(data.vocabulary, { query: 'ｺｰﾋｰ' }).some(item => item.word === 'コーヒー'));
});
test('category and level filters compose before quiz generation', () => {
  const values = filterContent(data.vocabulary, { category: 'food', level: 'N5', query: '水' });
  assert.deepEqual(values.map(item => item.word), ['水']);
  assert.equal(filterContent(data.vocabulary, { category: 'food', level: 'N3' }).length, 0);
  const questions = createQuestions(data, { type: 'ja-zh', category: 'food', count: 20, rng: seededRandom(20) });
  assert.equal(questions.length, 13);
  assert(questions.every(q => q.materialId.startsWith('n5-food-')));
});
test('daily words are deterministic and unique', () => {
  const first = dailyItems(data.vocabulary, '2026-11-30');
  assert.equal(first.length, 5);
  assert.equal(new Set(first.map(item => item.id)).size, 5);
  assert.deepEqual(first, dailyItems(data.vocabulary, '2026-11-30'));
  assert.notDeepEqual(first, dailyItems(data.vocabulary, '2026-12-01'));
});
test('seeded shuffle is reproducible, non-mutating and changes answer positions', () => {
  const values = [1, 2, 3, 4, 5, 6];
  const first = shuffle(values, seededRandom(5));
  assert.deepEqual(first, shuffle(values, seededRandom(5)));
  assert.deepEqual(values, [1, 2, 3, 4, 5, 6]);
  assert.notDeepEqual(first, values);
  const positions = createQuestions(data, { type: 'ja-zh', count: 20, rng: seededRandom(9) }).map(q => q.options.indexOf(q.answer));
  assert(new Set(positions).size > 1);
});
test('all six quiz modes produce unique valid questions with one answer', () => {
  for (const type of ['kana', 'ja-zh', 'zh-ja', 'kana-romaji', 'grammar', 'mixed']) {
    const questions = createQuestions(data, { type, count: 20, rng: seededRandom(41) });
    assert.equal(questions.length, 20, type);
    assert.equal(new Set(questions.map(q => q.key)).size, questions.length);
    for (const q of questions) {
      assert.equal(q.options.filter(option => option === q.answer).length, 1);
      assert.equal(q.options.length, new Set(q.options).size);
    }
  }
});
test('small pools reduce questions/options and skip impossible choice questions', () => {
  const small = { vocabulary: data.vocabulary.slice(0, 2) };
  const questions = createQuestions(small, { type: 'ja-zh', count: 20, rng: seededRandom(1) });
  assert.equal(questions.length, 2);
  assert.equal(questions[0].options.length, 2);
  assert.equal(createQuestions({ vocabulary: data.vocabulary.slice(0, 1) }, { type: 'ja-zh' }).length, 0);
  assert.equal(createQuestions(data, { type: 'mixed', level: 'N1' }).length, 0);
});
test('quiz rejects repeat/invalid submissions and computes score from answers', () => {
  const session = new QuizSession([question, { ...question, key: 'second' }]);
  assert.equal(session.next(), false);
  assert.equal(session.submit('不存在'), null);
  assert.equal(session.submit('水').correct, true);
  assert.equal(session.submit('茶'), null);
  assert.equal(session.score, 1);
  assert.equal(session.complete, false);
  assert(session.next());
  assert.equal(session.submit('茶').correct, false);
  assert(session.complete);
  assert.equal(session.score, 1);
  assert.equal(session.next(), false);
});
test('unfinished quiz is not saved and completed quiz is saved exactly once', () => {
  const store = createStorage(memory(), () => now);
  const session = new QuizSession([question]);
  assert.equal(store.recordQuiz(session, 'ja-zh'), false);
  session.submit('茶');
  assert.equal(store.recordQuiz(session, 'ja-zh'), true);
  assert.equal(store.recordQuiz(session, 'ja-zh'), false);
  assert.equal(store.state.history.length, 1);
  assert.equal(store.state.history[0].correct, 0);
  assert.equal(store.state.mistakes[question.key].wrongCount, 1);
});
test('review preserves wrong history and increases familiarity', () => {
  const store = createStorage(memory(), () => now);
  store.recordReview(question, false);
  store.recordReview(question, true);
  const record = store.state.mistakes[question.key];
  assert.equal(record.wrongCount, 1);
  assert.equal(record.correctCount, 1);
  assert.equal(record.stage, 1);
  assert.equal(record.nextReview, new Date(now + 86400000).toISOString());
  store.recordReview(question, false);
  assert.equal(store.state.mistakes[question.key].stage, 0);
  assert.equal(store.state.mistakes[question.key].wrongCount, 2);
});
test('storage round-trip preserves real learning, favorites and preferences', () => {
  const adapter = memory();
  const store = createStorage(adapter, () => now);
  store.toggleLearned('vocabulary', 'n5-food-001');
  store.toggleFavorite('n5-food-001');
  store.setPreference('theme', 'dark');
  store.setLastPage('vocabulary');
  const reloaded = createStorage(adapter, () => now);
  assert.deepEqual(reloaded.state, store.state);
  assert(validateState(parseImport(store.export())));
  const external = store.state;
  external.learned.vocabulary.push('pollution');
  assert.equal(store.state.learned.vocabulary.length, 1);
});
test('unknown version and corrupt storage are recovered with a backup', () => {
  for (const raw of ['{broken', JSON.stringify({ ...emptyState(), schemaVersion: 99 })]) {
    const adapter = memory();
    adapter.setItem(STORAGE_KEY, raw);
    const store = createStorage(adapter);
    assert.deepEqual(store.state, emptyState());
    assert.match(store.warning, /損毀|版本/);
    assert.equal(adapter.getItem(`${STORAGE_KEY}:recovery`), raw);
  }
});
test('blocked storage remains usable and emits a truthful warning', () => {
  const store = createStorage({ getItem() { throw new Error('blocked'); }, setItem() { throw new Error('quota'); } });
  store.toggleLearned('kana', 'kana-hiragana-basic-0-0');
  assert.equal(store.state.learned.kana.length, 1);
  assert.match(store.warning, /無法/);
});
test('imports reject excess size, unknown fields, invalid scores and prototype keys', () => {
  assert.throws(() => parseImport(' '.repeat(2097153)), /2 MiB/);
  assert.throws(() => parseImport('not JSON'), /JSON/);
  for (const state of [{ ...emptyState(), unknown: true }, { ...emptyState(), schemaVersion: 2 },
    { ...emptyState(), history: [{ id: 'bad-type', date: new Date(now).toISOString(), type: 'unknown', correct: 1, total: 1 }] },
    { ...emptyState(), history: [{ id: 'bad', date: new Date(now).toISOString(), type: 'mixed', correct: 2, total: 1 }] },
    { ...emptyState(), preferences: { theme: 'dark', romaji: 'yes', meaning: true, slow: false } }]) {
    assert.throws(() => parseImport(JSON.stringify(state)), /格式或版本/);
  }
  assert.throws(() => parseImport('{"__proto__":{"polluted":true}}'), /格式或版本/);
  assert.equal({}.polluted, undefined);
});
test('invalid import is atomic and does not mutate existing data', () => {
  const store = createStorage(memory(), () => now);
  store.toggleFavorite('n5-food-001');
  const before = store.export();
  assert.throws(() => store.import('{"schemaVersion":9}'));
  assert.equal(store.export(), before);
});
test('clear removes learning records and recovery data while preserving preferences', () => {
  const adapter = memory();
  adapter.setItem(`${STORAGE_KEY}:recovery`, 'old');
  const store = createStorage(adapter, () => now);
  store.setPreference('theme', 'dark');
  store.rateCard('n5-food-001', true);
  store.clear();
  assert.equal(store.state.learned.vocabulary.length, 0);
  assert.equal(store.state.preferences.theme, 'dark');
  assert.equal(adapter.getItem(`${STORAGE_KEY}:recovery`), null);
  assert(validateState(store.state));
});
test('scheduler follows reproducible 0/1/3/7/14 day intervals', () => {
  let record;
  for (const day of [1, 3, 7, 14, 14]) {
    record = schedule(record, true, now);
    assert.equal(Date.parse(record.nextReview) - now, day * 86400000);
  }
  record = schedule(record, false, now);
  assert.equal(record.stage, 0);
  assert(isDue(record, now));
  assert(!isDue(schedule({}, true, now), now));
});
test('content extension is discovered from manifest without renderer changes', () => {
  const extended = manifest.datasets.filter(entry => entry.category === 'interview-internship');
  assert.equal(extended.length, 3);
  const words = filterContent(data.vocabulary, { category: 'interview-internship' });
  assert.equal(words.length, 20);
  assert.equal(filterContent(data.grammar, { category: 'interview-internship' }).length, 5);
  assert.equal(filterContent(data.conversation, { category: 'interview-internship' }).length, 3);
  const questions = createQuestions(data, { type: 'mixed', category: 'interview-internship', count: 100, rng: seededRandom(7) });
  assert(questions.some(q => q.type === 'grammar'));
  assert(questions.some(q => q.type === 'conversation'));
  assert(questions.some(q => q.type === 'ja-zh'));
});

test('interview extension respects N4/category filters in every applicable quiz mode', () => {
  const category = 'interview-internship';
  for (const type of ['ja-zh', 'zh-ja', 'kana-romaji', 'grammar', 'mixed']) {
    const questions = createQuestions(data, { type, category, level: 'N4', count: 100, rng: seededRandom(17) });
    assert.equal(questions.length, type === 'mixed' ? 28 : type === 'grammar' ? 5 : 20, type);
    assert.equal(new Set(questions.map(q => q.key)).size, questions.length, type);
    for (const question of questions) {
      assert(question.materialId.startsWith('n4-interview-'), question.key);
      assert.equal(question.options.filter(option => option === question.answer).length, 1, question.key);
      assert.equal(new Set(question.options).size, question.options.length, question.key);
    }
    assert.equal(createQuestions(data, { type, category, level: 'N5' }).length, 0, type);
  }
  assert.equal(createQuestions(data, { type: 'kana', category, level: 'N4' }).length, 0);
});

test('mixed interview pool includes all eight authored grammar and conversation questions', () => {
  const category = 'interview-internship';
  const authored = [...data.grammar, ...data.conversation].filter(item => item.category === category)
    .flatMap(item => item.questions.map(question => question.id));
  const actual = createQuestions(data, { type: 'mixed', category, level: 'N4', count: 100, rng: seededRandom(5) })
    .filter(question => ['grammar', 'conversation'].includes(question.type))
    .map(question => question.key.split(':')[1]);
  assert.equal(authored.length, 8);
  assert.deepEqual(actual.sort(), authored.sort());
});
