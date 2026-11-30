import { loader } from '../core/data-loader.js';
import { storage } from '../core/storage.js';
import { shuffle } from '../core/quiz-engine.js';
import { isDue } from '../core/scheduler.js';
import { el, button, pageHeading, selectControl, audioButton, emptyState, badge } from '../components/ui.js';

export async function render(main) {
  const [vocabulary, kana, manifest] = await Promise.all([loader.load('vocabulary'), loader.load('kana'), loader.manifest()]);
  const direction = selectControl('卡片方向', [['ja-zh', '日文 → 中文'], ['zh-ja', '中文 → 日文'], ['kana-romaji', '假名 → 羅馬拼音'], ['romaji-kana', '羅馬拼音 → 假名']]);
  const category = selectControl('教材分類', [['', '全部主題']]);
  const random = el('input', { type: 'checkbox', checked: true });
  const unfamiliar = el('input', { type: 'checkbox', checked: new URLSearchParams(location.search).get('unfamiliar') === '1' });
  const due = el('input', { type: 'checkbox', checked: new URLSearchParams(location.search).get('due') === '1' });
  const slow = el('input', { type: 'checkbox', checked: storage.state.preferences.slow,
    onChange: event => storage.setPreference('slow', event.target.checked) });
  const stage = el('div', { class: 'quiz-container', id: 'flashcard-stage' });
  let deck = [];
  let index = 0;
  let flipped = false;
  let rated = new Map();
  let cardDirection = direction.select.value;
  let materialType = 'vocabulary';
  function updateCategories() {
    const type = ['ja-zh', 'zh-ja'].includes(direction.select.value) ? 'vocabulary' : 'kana';
    category.select.replaceChildren(el('option', { value: '' }, '全部主題'), ...manifest.filter(e => e.type === type).map(e => el('option', { value: e.category }, e.title)));
  }
  function start() {
    cardDirection = direction.select.value;
    materialType = ['ja-zh', 'zh-ja'].includes(cardDirection) ? 'vocabulary' : 'kana';
    const state = storage.state;
    const mistakes = new Set(Object.values(state.mistakes).filter(record => record.stage === 0).map(record => record.question.materialId));
    deck = (materialType === 'vocabulary' ? vocabulary : kana).filter(item =>
      (!category.select.value || item.category === category.select.value) &&
      (!unfamiliar.checked || state.familiar[item.id]?.stage === 0 || mistakes.has(item.id)) &&
      (!due.checked || (state.familiar[item.id] && isDue(state.familiar[item.id]))));
    if (random.checked) deck = shuffle(deck);
    index = 0;
    flipped = false;
    rated = new Map();
    draw();
  }
  function move(offset) {
    if (!deck.length || rated.size === deck.length) return;
    index = (index + offset + deck.length) % deck.length;
    flipped = false;
    draw();
  }
  function draw() {
    if (!deck.length) { stage.replaceChildren(emptyState('這組卡片目前是空的', '請調整分類，或先在一般卡片中標記「尚不熟悉」。')); return; }
    if (rated.size === deck.length) {
      const known = [...rated.values()].filter(Boolean).length;
      stage.replaceChildren(el('section', { class: 'quiz-panel quiz-result' }, el('p', { class: 'eyebrow' }, 'ONE STEP FORWARD'),
        el('h2', {}, '這一組，練習完成。'), el('div', { class: 'score-display' }, known, el('small', {}, ` / ${deck.length} 已熟悉`)),
        el('p', {}, `${deck.length - known} 張尚不熟悉，已排入複習；熟悉卡片會依 1、3、7、14 天安排。`),
        el('div', { class: 'flashcard-controls' }, button('重新開始', start), button('只複習不熟悉', () => { unfamiliar.checked = true; start(); }, { class: 'button button-secondary' }))));
      return;
    }
    const item = deck[index];
    const sides = {
      'ja-zh': [item.word, item.meaning], 'zh-ja': [item.meaning, item.word],
      'kana-romaji': [item.symbol, item.romaji], 'romaji-kana': [item.romaji, item.symbol]
    }[cardDirection];
    const card = button([el('span', { class: 'flashcard-label' }, flipped ? '答案面' : '想一想，再翻面'),
      el('span', { class: 'flashcard-word', lang: 'ja' }, sides[Number(flipped)]),
      flipped && materialType === 'vocabulary' && el('span', { class: 'reading', lang: 'ja' }, item.kana),
      el('span', { class: 'flashcard-hint' }, '點一下，或按 Enter / 空白鍵翻面')], () => { flipped = !flipped; draw(); stage.querySelector('.flashcard')?.focus(); },
    { class: `flashcard${flipped ? ' is-flipped' : ''}`, 'aria-label': `翻面單字卡：${sides[Number(flipped)]}`, 'aria-pressed': String(flipped), 'data-material-id': item.id });
    const rate = known => {
      if (rated.has(item.id) || deck[index]?.id !== item.id) return;
      rated.set(item.id, known);
      storage.rateCard(item.id, known, materialType);
      draw();
    };
    stage.replaceChildren(el('div', { class: 'quiz-meta' }, el('span', {}, `第 ${index + 1} / ${deck.length} 張`), el('span', {}, `已練習 ${rated.size} 張`)),
      el('progress', { max: deck.length, value: rated.size, 'aria-label': '卡片學習進度' }), el('div', { class: 'flashcard-navigation' },
        button('上一張', () => move(-1), { class: 'button button-secondary' }), badge(item.level), button('下一張', () => move(1), { class: 'button button-secondary' })), card,
      el('div', { class: 'flashcard-controls' }, audioButton(item.word || item.symbol), button('重新開始', start, { class: 'button button-secondary' })),
      el('div', { class: 'flashcard-controls' }, button('尚不熟悉', () => rate(false), { class: 'button button-secondary', disabled: rated.has(item.id) }),
        button('已熟悉', () => rate(true), { disabled: rated.has(item.id) })),
      el('p', { class: 'note', role: 'status' }, rated.has(item.id) ? `這張已記錄為「${rated.get(item.id) ? '已熟悉' : '尚不熟悉'}」。請前往下一張。` : '先回想、再翻面。左右方向鍵可以換卡。'));
  }
  direction.select.addEventListener('change', updateCategories);
  document.addEventListener('keydown', event => {
    if (['INPUT', 'SELECT', 'TEXTAREA'].includes(event.target.tagName)) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      move(event.key === 'ArrowLeft' ? -1 : 1);
    }
  });
  main.replaceChildren(pageHeading('A LITTLE PRACTICE, EVERY DAY', '翻一張卡，記住一點。', '給自己一點思考的時間，再看看答案。熟悉度使用簡化間隔排程，並非 SM-2 或 FSRS。'),
    el('div', { class: 'filters' }, direction.node, category.node, el('label', { class: 'check-label' }, random, '隨機順序'),
      el('label', { class: 'check-label' }, unfamiliar, '只複習不熟悉'),
      el('label', { class: 'check-label' }, due, '只複習到期'), el('label', { class: 'check-label' }, slow, '慢速發音'), button('載入這組卡片', start)), stage);
  updateCategories();
  start();
}
