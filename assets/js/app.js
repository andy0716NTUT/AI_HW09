import { el, icon, pageUrl, button, notify } from './components/ui.js';
import { applyTheme, toggleTheme } from './core/theme.js';
import { storage } from './core/storage.js';
import { stopAudio } from './core/audio.js';

export const PAGES = [
  ['home', '學習首頁', 'HOME'], ['kana', '五十音', 'KANA'], ['vocabulary', '單字', 'WORDS'],
  ['grammar', '文法', 'GRAMMAR'], ['conversation', '情境會話', 'CONVERSATION'],
  ['flashcards', '單字卡', 'FLASHCARDS'], ['quiz', '測驗', 'QUIZ'], ['review', '錯題複習', 'REVIEW'], ['progress', '學習紀錄', 'PROGRESS']
];
const current = document.body.dataset.page || 'home';
const meta = PAGES.find(([id]) => id === current) || PAGES[0];
applyTheme();
document.title = `${meta[1]} · 日本語。`;
const navigation = el('nav', { 'aria-label': '主要導覽' }, PAGES.map(([id, label, english], index) => el('a', {
  href: pageUrl(id), class: `nav-link${index === 5 ? ' nav-separator' : ''}`, ...(id === current ? { 'aria-current': 'page' } : {})
}, icon(id), el('span', {}, label), el('span', { class: 'nav-english' }, english))));
const sidebar = el('aside', { class: 'sidebar', id: 'navigation' },
  el('a', { href: pageUrl('home'), class: 'brand', 'aria-label': '日本語。首頁' }, el('span', { lang: 'ja', class: 'brand-ja' }, '日本語', el('span', {}, '。')), el('span', { class: 'brand-en' }, 'NIHONGO LEARNING HUB')),
  el('p', { class: 'nav-caption' }, '每天一點，慢慢前進'), navigation,
  el('div', { class: 'sidebar-bottom' }, el('div', { class: 'small-seal', lang: 'ja' }, '学'), el('p', {}, '日語，從生活開始。'),
    el('span', { class: 'muted' }, '為每一個小小的進步。')));
const menu = button(icon('menu'), () => setMenu(!document.body.classList.contains('nav-open')), {
  class: 'button icon-button menu-toggle', 'aria-label': '開啟導覽', 'aria-controls': 'navigation', 'aria-expanded': 'false'
});
function setMenu(open) {
  document.body.classList.toggle('nav-open', open);
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? '關閉導覽' : '開啟導覽');
  if (open) sidebar.querySelector('a')?.focus();
  else menu.focus();
}
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && document.body.classList.contains('nav-open')) setMenu(false);
});
const themeButton = button(icon(document.documentElement.dataset.theme === 'dark' ? 'sun' : 'moon'), () => {
  const dark = toggleTheme();
  themeButton.replaceChildren(icon(dark ? 'sun' : 'moon'));
  themeButton.setAttribute('aria-label', dark ? '切換淺色模式' : '切換深色模式');
}, { class: 'button icon-button', 'aria-label': document.documentElement.dataset.theme === 'dark' ? '切換淺色模式' : '切換深色模式' });
const main = el('main', { id: 'main-content', tabindex: '-1' }, el('p', { class: 'loading', role: 'status' }, '正在整理今天的教材…'));
document.getElementById('shell').replaceChildren(sidebar,
  button('', () => setMenu(false), { class: 'menu-backdrop', 'aria-label': '關閉導覽遮罩', tabindex: '-1' }),
  el('div', { class: 'workspace' }, el('header', { class: 'topbar' },
    el('div', { class: 'breadcrumb' }, menu, el('span', {}, '學習空間'), el('span', { class: 'breadcrumb-divider' }, '/'), el('span', {}, meta[1])),
    el('div', { class: 'topbar-right' }, el('span', { class: 'level-label' }, '初學者 · N5 起步'), themeButton)), main,
    el('footer', { class: 'footer' }, el('span', { lang: 'ja' }, '日本語。', el('span', { class: 'muted' }, ' 每天，和日語更靠近一點。')),
      el('a', { href: 'https://github.com/andy0716NTUT/AI_HW09', target: '_blank', rel: 'noopener noreferrer' }, 'GitHub · 原始碼'))));
if (current !== 'home') storage.setLastPage(current);
if (storage.warning) notify(storage.warning);
const renderers = {
  home: () => import('./pages/home.js'), kana: () => import('./pages/kana.js'), vocabulary: () => import('./pages/vocabulary.js'),
  grammar: () => import('./pages/grammar.js'), conversation: () => import('./pages/conversation.js'),
  flashcards: () => import('./pages/flashcards.js'), quiz: () => import('./pages/quiz.js'),
  review: () => import('./pages/review.js'), progress: () => import('./pages/progress.js')
};
async function render() {
  try { await (await renderers[current]()).render(main); }
  catch (error) {
    main.replaceChildren(el('section', { class: 'empty-state', role: 'alert' }, el('h1', {}, '教材暫時無法載入'),
      el('p', {}, error.message || '請確認連線後再試一次。'), button('重新載入教材', render)));
  }
}
render();
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
  if (storage.state.preferences.theme === 'system') {
    const dark = applyTheme();
    themeButton.replaceChildren(icon(dark ? 'sun' : 'moon'));
    themeButton.setAttribute('aria-label', dark ? '切換淺色模式' : '切換深色模式');
  }
});
window.addEventListener('pagehide', stopAudio);
