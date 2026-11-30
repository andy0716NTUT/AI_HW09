import { loader, ROOT_URL } from '../core/data-loader.js';
import { storage } from '../core/storage.js';
import { dailyItems, localDate } from '../utils/content.js';
import { el, link, pageUrl, audioButton, emptyState } from '../components/ui.js';

export function weekChart(state, large = false) {
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = new Date();
    date.setDate(date.getDate() - 6 + i);
    return { label: ['日', '一', '二', '三', '四', '五', '六'][date.getDay()], day: localDate(date), count: state.activity[localDate(date)] || 0 };
  });
  const maximum = Math.max(1, ...days.map(day => day.count));
  return el('div', { class: large ? 'activity-chart' : '' }, large && el('h2', {}, '最近七日 · 學習足跡'),
    el('div', { class: 'week-bars', role: 'img', 'aria-label': days.map(day => `${day.day}：${day.count} 次活動`).join('；') },
      days.map(day => {
        const fill = el('div', { class: 'bar-fill' });
        fill.style.height = `${Math.max(3, day.count / maximum * 78)}%`;
        return el('div', { class: 'day-bar', title: `${day.day}：${day.count} 次` }, el('span', {}, day.count), fill, el('span', {}, day.label));
      })), !Object.keys(state.activity).length && el('p', { class: 'note' }, '還沒有學習紀錄。從今天留下第一個足跡吧。'));
}

export function statsStrip(state) {
  const correct = state.history.reduce((sum, item) => sum + item.correct, 0);
  const total = state.history.reduce((sum, item) => sum + item.total, 0);
  const stats = [['已學習單字', state.learned.vocabulary.length, '個'], ['已學習假名', state.learned.kana.length, '個'],
    ['完成測驗', state.history.length, '次'], ['累積正確率', total ? Math.round(correct / total * 100) : '—', total ? '%' : '尚無測驗']];
  return el('section', { class: 'stats-strip', 'aria-label': '學習進度摘要' }, stats.map(([label, value, unit]) =>
    el('div', { class: 'stat' }, el('p', { class: 'stat-label' }, label), el('div', { class: 'stat-value' }, value, el('small', {}, unit)))));
}

export async function render(main) {
  const entries = await loader.manifest();
  const vocabEntries = entries.filter(entry => entry.type === 'vocabulary');
  const dayIndex = Math.floor(Date.now() / 86400000) % vocabEntries.length;
  const today = dailyItems(await loader.dataset(vocabEntries[dayIndex]));
  const state = storage.state;
  const lastPage = state.lastPage && state.lastPage !== 'home' ? state.lastPage : 'kana';
  const modules = [
    ['kana', 'あ', 'KANA', '五十音', '從第一個あ開始，認識日語的聲音。', '平假名・片假名・延伸音'],
    ['vocabulary', '言', 'VOCABULARY', '主題單字', '把生活裡的事物，換成日語。', '搜尋・收藏・例句'],
    ['grammar', '文', 'GRAMMAR', '基礎文法', '理解句子的規則，說出自己的話。', '句型・解說・隨堂練習'],
    ['conversation', '話', 'CONVERSATION', '情境會話', '練習每一段日常裡的小小對話。', '日常・旅行・職場'],
    ['flashcards', '覚', 'FLASHCARDS', '單字卡', '翻一張卡，讓記憶再深一點。', '翻面・隨機・間隔複習'],
    ['quiz', '試', 'PRACTICE', '隨堂測驗', '用幾道小題目，確認今天的收穫。', '多種題型・即時解答']
  ];
  const mistakes = Object.values(state.mistakes).sort((a, b) => b.lastWrong.localeCompare(a.lastWrong)).slice(0, 3);
  main.replaceChildren(
    el('div', { class: 'home-greeting' }, el('p', { class: 'eyebrow' }, 'YOUR DAILY JAPANESE'),
      el('p', {}, new Date().toLocaleDateString('zh-TW', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' }))),
    el('section', { class: 'hero' }, el('div', { class: 'hero-copy' }, el('p', { class: 'eyebrow' }, '一日一歩，日語日常。'),
      el('h1', {}, '每天一點，', el('br'), '讓日語成為', el('span', {}, '日常。')),
      el('p', {}, '從五十音到第一段對話，照自己的步調，', el('br'), '慢慢走進日語的世界。'),
      el('div', { class: 'hero-actions' }, link(state.lastPage ? '繼續上次學習' : '開始五十音', lastPage), link('來個 5 題小測驗', 'quiz', { class: 'button button-secondary', href: pageUrl('quiz', '?count=5') }))),
      el('img', { class: 'hero-art', src: new URL('assets/images/mountain-garden.svg', ROOT_URL).href, alt: '', width: '600', height: '380' }),
      el('span', { class: 'hero-caption', lang: 'ja' }, '小さな一歩を、毎日。')),
    statsStrip(state),
    el('div', { class: 'section-heading' }, el('h2', {}, '找到今天的學習步調'), el('span', { class: 'note' }, '從基礎開始，自在探索')),
    el('section', { class: 'grid', 'aria-label': '學習模組' }, modules.map(([id, symbol, kicker, title, description, bottom]) =>
      el('a', { class: 'module-card', href: pageUrl(id) }, el('span', { class: 'module-kicker' }, kicker), el('span', { class: 'module-symbol', lang: 'ja' }, symbol),
        el('h3', {}, title), el('p', {}, description), el('span', { class: 'module-bottom' }, bottom)))),
    el('div', { class: 'two-column' }, el('div', {},
      el('div', { class: 'section-heading' }, el('h2', {}, '今日五個單字'), el('a', { href: pageUrl('vocabulary') }, '探索所有單字')),
      el('section', { class: 'word-list', 'aria-label': '今日單字' }, today.map(item => el('div', { class: 'word-row' },
        el('span', { class: 'ja-word', lang: 'ja' }, item.word), el('span', { class: 'reading', lang: 'ja' }, item.kana), el('span', { class: 'word-meaning' }, item.meaning), audioButton(item.word)))),
      el('div', { class: 'section-heading' }, el('h2', {}, '把不熟悉的，再練一次'), el('a', { href: pageUrl('review') }, '錯題複習')),
      mistakes.length ? el('div', { class: 'side-note' }, mistakes.map(record => el('p', {}, record.question.prompt)), link('開始複習', 'review')) :
        emptyState('還沒有錯題，從一次小測驗開始', '完成測驗後，答錯的題目會整理在這裡，陪你慢慢練熟。', link('開始測驗', 'quiz'))),
      el('aside', { class: 'stack' }, el('div', { class: 'section-heading' }, el('h2', {}, '學習手帳')),
        el('section', { class: 'side-note' }, weekChart(state), el('a', { href: pageUrl('progress') }, '查看完整學習紀錄')),
        el('section', { class: 'side-note' }, el('div', { class: 'big-kanji', lang: 'ja' }, '一歩'), el('h2', {}, '不用一次學會全部。'),
          el('p', {}, '今天多認識一個字，也是在前進。這裡沒有排行榜，只有自己的步調。'),
          el('p', { class: 'note' }, '教材程度為編輯推估，非官方 JLPT 分類。無須登入，學習紀錄只保存在你的瀏覽器。')))));
}
