import { storage } from '../core/storage.js';
import { ROOT_URL } from '../core/data-loader.js';
import { speak } from '../core/audio.js';

export function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (key.startsWith('on') && typeof value === 'function') node.addEventListener(key.slice(2).toLowerCase(), value);
    else if (key === 'class') node.className = value;
    else if (['checked', 'disabled', 'hidden', 'value', 'selected'].includes(key)) node[key] = value;
    else if (value !== undefined && value !== null) node.setAttribute(key, value);
  }
  for (const child of children.flat(Infinity)) {
    if (child !== null && child !== undefined && child !== false) node.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return node;
}

const ICON_PATHS = {
  home: 'M3 10 12 3l9 7v11h-6v-7H9v7H3Z',
  kana: 'M4 6h16M12 3v3M7 6c0 6 4 10 10 13M17 6c-1 6-5 11-12 14M16 15h6',
  vocabulary: 'M4 4h7c2 0 3 1 3 3v14c-1-2-2-3-4-3H4ZM20 4h-3M20 4v14h-3',
  grammar: 'M5 3h14v18H5ZM8 7h8M8 11h8M8 15h5',
  conversation: 'M3 4h18v12H9l-5 5v-5H3ZM7 8h10M7 12h6',
  flashcards: 'M7 3h14v15H7ZM3 7v14h14',
  quiz: 'M9 3h6v4H9ZM6 5H4v16h16V5h-2M8 12l2 2 5-5M8 18h8',
  review: 'M4 8a9 9 0 1 1-1 8M4 3v6h6M12 7v5l3 2',
  progress: 'M4 20V10M11 20V4M18 20v-7M2 21h20',
  sound: 'M3 9h4l5-5v16l-5-5H3ZM16 8c3 2 3 6 0 8M19 4c6 5 6 11 0 16',
  moon: 'M21 13a9 9 0 0 1-10-10 9 9 0 1 0 10 10Z',
  sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1 1M18 18l1 1M5 19l1-1M18 6l1-1',
  menu: 'M4 6h16M4 12h16M4 18h16',
  star: 'm12 3 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z',
  check: 'm5 12 4 4L19 6',
  search: 'M10 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14m5 12 6 6',
  leaf: 'M20 3C5 2 1 11 7 17s15-1 13-14ZM5 21 16 10'
};

export function icon(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  for (const [key, value] of Object.entries({ viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.5',
    'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true', class: 'icon' })) svg.setAttribute(key, value);
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', ICON_PATHS[name] || ICON_PATHS.leaf);
  svg.append(path);
  return svg;
}

export const pageUrl = (page, params = '') => new URL(page === 'home' ? 'index.html' : `pages/${page}.html${params}`, ROOT_URL).href;
export const ja = (text, className = '') => el('span', { lang: 'ja', class: className }, text);
export function optionLanguage(value, type) {
  if (type === 'zh-ja') return 'ja';
  if (type === 'ja-zh' || type === 'conversation') return 'zh-Hant';
  if (/[\u3040-\u30ff]/u.test(value)) return 'ja';
  return /[A-Za-zōūāīē]/u.test(value) ? 'en' : 'zh-Hant';
}
export const badge = text => el('span', { class: 'badge' }, text);
export const button = (label, onClick, attrs = {}) => el('button', { type: 'button', class: 'button', onClick, ...attrs }, label);
export const link = (label, page, attrs = {}) => el('a', { class: 'button', href: pageUrl(page), ...attrs }, label);

let noticeTimer;
export function notify(message) {
  const region = document.getElementById('announcer');
  if (!region) return;
  clearTimeout(noticeTimer);
  region.textContent = message;
  region.classList.add('visible');
  noticeTimer = setTimeout(() => region.classList.remove('visible'), 7000);
}

export function audioButton(text, label = '播放發音') {
  return button([icon('sound'), el('span', {}, label)], () => speak(text, { slow: storage.state.preferences.slow, onError: notify }),
    { class: 'button button-quiet audio-button', 'aria-label': `${label}：${text}` });
}

export function learnedButton(type, id) {
  const node = button('', () => { storage.toggleLearned(type, id); update(); });
  function update() {
    const learned = storage.state.learned[type].includes(id);
    node.replaceChildren(icon('check'), document.createTextNode(learned ? '已學習' : '標記已學習'));
    node.className = `button button-quiet${learned ? ' is-selected' : ''}`;
    node.setAttribute('aria-pressed', String(learned));
  }
  update();
  return node;
}

export function favoriteButton(id) {
  const node = button('', () => { storage.toggleFavorite(id); update(); });
  function update() {
    const favorite = storage.state.favorites.includes(id);
    node.replaceChildren(icon('star'), document.createTextNode(favorite ? '已收藏' : '收藏'));
    node.className = `button button-quiet${favorite ? ' is-selected' : ''}`;
    node.setAttribute('aria-pressed', String(favorite));
  }
  update();
  return node;
}

export function preferenceControls(onChange = () => {}, { meaning = true } = {}) {
  const prefs = storage.state.preferences;
  const make = (key, label) => el('label', { class: 'check-label' }, el('input', { type: 'checkbox', checked: prefs[key],
    onChange: event => { storage.setPreference(key, event.target.checked); onChange(); } }), label);
  return el('div', { class: 'display-controls' }, make('romaji', '羅馬拼音'), meaning && make('meaning', '中文翻譯'), make('slow', '慢速發音'));
}

export function selectControl(label, choices, attrs = {}) {
  const select = el('select', attrs, choices.map(([value, text]) => el('option', { value }, text)));
  return { node: el('label', { class: 'field' }, el('span', {}, label), select), select };
}

export function pageHeading(eyebrow, title, description, action) {
  return el('div', { class: 'page-heading' }, el('div', {}, el('p', { class: 'eyebrow' }, eyebrow), el('h1', {}, title), el('p', { class: 'muted' }, description)), action);
}

export function emptyState(title, description, action) {
  return el('section', { class: 'empty-state' }, icon('leaf'), el('h2', {}, title), el('p', {}, description), action);
}

export function exampleBlock(example) {
  const prefs = storage.state.preferences;
  return el('div', { class: 'example-block' }, el('p', { lang: 'ja', class: 'example-ja' }, example.ja),
    el('p', { lang: 'ja', class: 'reading' }, example.kana), prefs.romaji && el('p', { class: 'romaji' }, example.romaji),
    prefs.meaning && el('p', {}, example.zh), audioButton(example.ja, '播放例句'));
}

export function materialCard(item, { compact = false } = {}) {
  const prefs = storage.state.preferences;
  return el('article', { class: `vocabulary-card${compact ? ' compact' : ''}`, 'data-material-id': item.id },
    el('div', { class: 'card-topline' }, badge(item.level), el('span', { class: 'part-of-speech' },
      ({ noun: '名詞', verb: '動詞', 'i-adjective': 'い形容詞', 'na-adjective': 'な形容詞', expression: '表達', question: '疑問詞', pronoun: '代名詞', number: '數詞', adverb: '副詞' })[item.partOfSpeech])),
    el('h3', { lang: 'ja', class: 'word' }, item.word), el('p', { lang: 'ja', class: 'reading' }, item.kana),
    prefs.romaji && el('p', { class: 'romaji' }, item.romaji), prefs.meaning && el('p', { class: 'meaning' }, item.meaning),
    !compact && exampleBlock(item.example), !compact && item.notes && el('p', { class: 'note' }, item.notes),
    el('div', { class: 'card-actions' }, audioButton(item.word), !compact && favoriteButton(item.id), learnedButton('vocabulary', item.id)));
}
