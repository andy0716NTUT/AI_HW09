import { schedule } from './scheduler.js';
import { localDate } from '../utils/content.js';

export const STORAGE_KEY = 'nihongo-hub:v1';
export const MAX_IMPORT_BYTES = 2 * 1024 * 1024;
const MATERIAL_TYPES = ['kana', 'vocabulary', 'grammar', 'conversation'];
const PAGE_IDS = ['home', ...MATERIAL_TYPES, 'flashcards', 'quiz', 'review', 'progress'];
const QUIZ_TYPES = ['mixed', 'kana', 'ja-zh', 'zh-ja', 'kana-romaji', 'grammar'];
const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const shortString = value => typeof value === 'string' && value.length > 0 && value.length <= 2000;
const validDate = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(value) && Number.isFinite(Date.parse(value));
const integer = value => Number.isSafeInteger(value) && value >= 0 && value <= 10000000;
const idArray = value => Array.isArray(value) && value.length <= 20000 && value.every(v => typeof v === 'string' && /^[a-z0-9-]{1,100}$/.test(v)) && new Set(value).size === value.length;
const hasKeys = (value, keys) => isObject(value) && Object.keys(value).every(key => keys.includes(key)) && keys.every(key => Object.hasOwn(value, key));

export function emptyState() {
  return { schemaVersion: 1, learned: { kana: [], vocabulary: [], grammar: [], conversation: [] }, favorites: [], familiar: {},
    history: [], mistakes: {}, activity: {}, preferences: { theme: 'system', romaji: true, meaning: true, slow: false }, lastPage: null };
}

function safeTree(value, depth = 0) {
  if (depth > 12) return false;
  if (value && typeof value === 'object') return Object.entries(value).every(([key, child]) =>
    !['__proto__', 'prototype', 'constructor'].includes(key) && safeTree(child, depth + 1));
  return true;
}

export function validQuestion(question) {
  return hasKeys(question, ['key', 'materialId', 'type', 'prompt', 'answer', 'options', 'explanation']) &&
    ['key', 'materialId', 'type', 'prompt', 'answer', 'explanation'].every(key => shortString(question[key])) &&
    ['kana', 'ja-zh', 'zh-ja', 'kana-romaji', 'grammar', 'conversation'].includes(question.type) &&
    /^[a-z0-9-]{1,100}$/.test(question.materialId) && question.key.length <= 220 &&
    Array.isArray(question.options) && question.options.length >= 2 && question.options.length <= 6 &&
    question.options.every(shortString) && new Set(question.options).size === question.options.length && question.options.includes(question.answer);
}

function validSchedule(record) {
  return isObject(record) && Number.isInteger(record.stage) && record.stage >= 0 && record.stage <= 4 &&
    validDate(record.nextReview) && validDate(record.lastReview);
}

export function validateState(state) {
  if (!safeTree(state) || !hasKeys(state, Object.keys(emptyState())) || state.schemaVersion !== 1) return false;
  if (!hasKeys(state.learned, MATERIAL_TYPES) || !MATERIAL_TYPES.every(type => idArray(state.learned[type])) || !idArray(state.favorites)) return false;
  if (!hasKeys(state.preferences, ['theme', 'romaji', 'meaning', 'slow']) || !['light', 'dark', 'system'].includes(state.preferences.theme) ||
    !['romaji', 'meaning', 'slow'].every(key => typeof state.preferences[key] === 'boolean') ||
    !(state.lastPage === null || PAGE_IDS.includes(state.lastPage))) return false;
  if (!Array.isArray(state.history) || state.history.length > 1000 || !state.history.every(record =>
    hasKeys(record, ['id', 'date', 'type', 'correct', 'total']) && shortString(record.id) && QUIZ_TYPES.includes(record.type) && validDate(record.date) &&
    integer(record.correct) && integer(record.total) && record.total > 0 && record.correct <= record.total)) return false;
  if (!isObject(state.activity) || Object.keys(state.activity).length > 4000 || !Object.entries(state.activity).every(([day, n]) =>
    /^\d{4}-\d{2}-\d{2}$/.test(day) && integer(n))) return false;
  if (!isObject(state.familiar) || Object.keys(state.familiar).length > 20000 || !Object.entries(state.familiar).every(([id, record]) =>
    /^[a-z0-9-]{1,100}$/.test(id) && hasKeys(record, ['stage', 'nextReview', 'lastReview']) && validSchedule(record))) return false;
  if (!isObject(state.mistakes) || Object.keys(state.mistakes).length > 20000 || !Object.entries(state.mistakes).every(([key, record]) =>
    hasKeys(record, ['question', 'wrongCount', 'correctCount', 'lastWrong', 'stage', 'nextReview', 'lastReview']) &&
    key === record.question?.key && validQuestion(record.question) && integer(record.wrongCount) && record.wrongCount >= 1 &&
    integer(record.correctCount) && validDate(record.lastWrong) && validSchedule(record))) return false;
  return true;
}

export function parseImport(text) {
  if (typeof text !== 'string' || new TextEncoder().encode(text).length > MAX_IMPORT_BYTES) throw new Error('檔案不可超過 2 MiB。');
  let state;
  try { state = JSON.parse(text); } catch { throw new Error('無法讀取 JSON 檔案。'); }
  if (!validateState(state)) throw new Error('學習紀錄格式或版本不正確，原有資料未變更。');
  return state;
}

export function createStorage(adapter, clock = () => Date.now(), onWarning = () => {}) {
  let state = emptyState();
  let warning = '';
  const warn = message => { warning = message; onWarning(message); };
  try {
    const raw = adapter?.getItem(STORAGE_KEY);
    if (raw) {
      try { state = parseImport(raw); }
      catch {
        try { adapter.setItem(`${STORAGE_KEY}:recovery`, raw); } catch { /* Original value remains until next save. */ }
        warn('瀏覽器紀錄已損毀或版本不支援，已保留復原副本並以空白紀錄啟動。');
      }
    }
    if (!adapter) warn('此環境無法儲存紀錄，目前使用暫存模式；關閉頁面後紀錄會消失。');
  } catch { warn('瀏覽器儲存空間無法使用，目前使用暫存模式。'); }
  const persist = () => {
    try { adapter?.setItem(STORAGE_KEY, JSON.stringify(state)); }
    catch { warn('紀錄無法寫入瀏覽器，請匯出 JSON 備份。'); }
  };
  const activity = () => {
    const day = localDate(new Date(clock()));
    state.activity[day] = Math.min(10000000, (state.activity[day] || 0) + 1);
  };
  const answer = (question, correct) => {
    const prior = state.mistakes[question.key];
    if (!correct || prior) state.mistakes[question.key] = {
      question: structuredClone(question), wrongCount: (prior?.wrongCount || 0) + Number(!correct),
      correctCount: (prior?.correctCount || 0) + Number(correct),
      lastWrong: correct ? prior.lastWrong : new Date(clock()).toISOString(), ...schedule(prior, correct, clock())
    };
  };
  return {
    get state() { return structuredClone(state); },
    get warning() { return warning; },
    setPreference(key, value) {
      const next = structuredClone(state);
      next.preferences[key] = value;
      if (!validateState(next)) return false;
      state = next;
      persist();
      return true;
    },
    setLastPage(page) { if (PAGE_IDS.includes(page)) { state.lastPage = page; persist(); } },
    toggleLearned(type, id) {
      if (!MATERIAL_TYPES.includes(type) || !/^[a-z0-9-]{1,100}$/.test(id)) return false;
      const list = state.learned[type];
      const index = list.indexOf(id);
      if (index < 0) { list.push(id); activity(); } else list.splice(index, 1);
      persist();
      return index < 0;
    },
    toggleFavorite(id) {
      if (!/^[a-z0-9-]{1,100}$/.test(id)) return false;
      const index = state.favorites.indexOf(id);
      if (index < 0) state.favorites.push(id); else state.favorites.splice(index, 1);
      persist();
      return index < 0;
    },
    rateCard(id, known, type = 'vocabulary') {
      state.familiar[id] = schedule(state.familiar[id], known, clock());
      if (known && MATERIAL_TYPES.includes(type) && !state.learned[type].includes(id)) state.learned[type].push(id);
      activity();
      persist();
    },
    recordQuiz(session, type) {
      if (!QUIZ_TYPES.includes(type) || !session.complete || session.saved || !session.answers.every(result => validQuestion(result.question))) return false;
      for (const result of session.answers) answer(result.question, result.correct);
      state.history.push({ id: `quiz-${clock()}-${state.history.length}`, date: new Date(clock()).toISOString(), type,
        correct: session.score, total: session.questions.length });
      state.history = state.history.slice(-1000);
      session.saved = true;
      activity();
      persist();
      return true;
    },
    recordReview(question, correct) { if (!validQuestion(question)) return; answer(question, correct); activity(); persist(); },
    export() { return JSON.stringify(state, null, 2); },
    import(text) { state = parseImport(text); persist(); return true; },
    clear() {
      const preferences = state.preferences;
      state = emptyState();
      state.preferences = preferences;
      try { adapter?.removeItem(`${STORAGE_KEY}:recovery`); } catch { /* Storage warning already shown if necessary. */ }
      persist();
    }
  };
}

let adapter;
try { adapter = globalThis.localStorage; } catch { /* Degrade to in-memory storage. */ }
export const storage = createStorage(adapter);
