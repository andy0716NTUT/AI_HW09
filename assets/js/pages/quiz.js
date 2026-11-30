import { loader } from '../core/data-loader.js';
import { storage } from '../core/storage.js';
import { createQuestions, QuizSession } from '../core/quiz-engine.js';
import { el, button, link, pageHeading, selectControl, emptyState, optionLanguage } from '../components/ui.js';

export async function render(main) {
  const manifest = await loader.manifest();
  const params = new URLSearchParams(location.search);
  const types = [['mixed', '混合測驗'], ['kana', '五十音辨識'], ['ja-zh', '日文選中文'], ['zh-ja', '中文選日文'], ['kana-romaji', '假名選羅馬拼音'], ['grammar', '基礎文法']];
  const type = selectControl('測驗類型', types);
  const category = selectControl('教材分類', [['', '全部分類']]);
  const level = selectControl('程度（推估）', [['', '全部程度'], ...['N5', 'N4', 'N3', 'N2', 'N1'].map(v => [v, v])]);
  const count = selectControl('題目數量', [['5', '5 題'], ['10', '10 題'], ['20', '20 題']]);
  if (types.some(([value]) => value === params.get('type'))) type.select.value = params.get('type');
  count.select.value = ['5', '10', '20'].includes(params.get('count')) ? params.get('count') : '10';
  const configuration = el('div', { class: 'filters' }, type.node, category.node, level.node, count.node);
  const stage = el('div', { class: 'quiz-container', id: 'quiz-stage' });
  let session;
  let selectedType;
  let starting = false;
  function updateCategories() {
    const selected = type.select.value;
    const kinds = selected === 'mixed' ? ['kana', 'vocabulary', 'grammar', 'conversation'] : selected === 'kana' ? ['kana'] : selected === 'grammar' ? ['grammar'] : ['vocabulary'];
    category.select.replaceChildren(el('option', { value: '' }, '全部分類'), ...manifest.filter(e => kinds.includes(e.type)).map(e => el('option', { value: e.category }, `${e.title}（${e.level}）`)));
  }
  const start = button('開始測驗', async () => {
    if (starting) return;
    starting = true;
    start.disabled = true;
    stage.replaceChildren(el('p', { class: 'loading', role: 'status' }, '正在準備題目…'));
    try {
      selectedType = type.select.value;
      const kinds = selectedType === 'mixed' ? ['kana', 'vocabulary', 'grammar', 'conversation'] : selectedType === 'kana' ? ['kana'] : selectedType === 'grammar' ? ['grammar'] : ['vocabulary'];
      const data = Object.fromEntries(await Promise.all(kinds.map(async kind => [kind, await loader.load(kind)])));
      const questions = createQuestions(data, { type: selectedType, category: category.select.value, level: level.select.value, count: Number(count.select.value) });
      if (!questions.length) { stage.replaceChildren(emptyState('這個範圍還沒有足夠的題目', '請調整程度或分類；每題至少需要兩個不同選項。')); return; }
      session = new QuizSession(questions);
      configuration.hidden = true;
      start.hidden = true;
      draw();
    } catch (error) { stage.replaceChildren(el('div', { class: 'feedback incorrect', role: 'alert' }, error.message)); }
    finally { starting = false; start.disabled = false; }
  });
  function reset() {
    configuration.hidden = false;
    start.hidden = false;
    stage.replaceChildren();
    session = null;
    start.focus();
  }
  function result() {
    storage.recordQuiz(session, selectedType);
    stage.replaceChildren(el('section', { class: 'quiz-panel quiz-result' }, el('p', { class: 'eyebrow' }, 'PRACTICE COMPLETE'),
      el('h2', {}, '每一次練習，都算數。'), el('div', { class: 'score-display', 'data-testid': 'quiz-score' }, session.score, el('small', {}, ` / ${session.questions.length}`)),
      el('p', {}, `正確率 ${Math.round(session.score / session.questions.length * 100)}% · 本次結果已儲存在你的瀏覽器`),
      el('div', { class: 'hero-actions' }, button('再練習一次', reset), link('複習錯題', 'review', { class: 'button button-secondary' })),
      el('div', { class: 'result-list' }, el('h3', {}, '這次的練習'), session.answers.map(answer => el('p', {},
        `${answer.correct ? '✓ 正確' : '✕ 答錯'} · ${answer.question.prompt}`, el('br'), `你的答案：${answer.selected}　正確答案：${answer.question.answer}`)))));
    stage.querySelector('h2').setAttribute('tabindex', '-1');
    stage.querySelector('h2').focus();
  }
  function draw() {
    const question = session.current;
    const feedback = el('div', { 'aria-live': 'polite', 'aria-atomic': 'true' });
    const next = button(session.index === session.questions.length - 1 ? '查看測驗結果' : '下一題', () => {
      if (session.index === session.questions.length - 1 && session.complete) result();
      else if (session.next()) draw();
    }, { hidden: true });
    const options = question.options.map(option => button(option, () => {
      const answer = session.submit(option);
      if (!answer) return;
      for (const node of options) {
        node.disabled = true;
        if (node.textContent === question.answer) node.classList.add('correct');
        else if (node.textContent === option) node.classList.add('incorrect');
      }
      feedback.replaceChildren(el('div', { class: `feedback${answer.correct ? '' : ' incorrect'}` },
        el('strong', {}, answer.correct ? '✓ 答對了！' : `✕ 正確答案：${question.answer}`), el('p', {}, question.explanation)));
      next.hidden = false;
      next.focus();
    }, { class: 'button quiz-option', lang: optionLanguage(option, question.type) }));
    stage.replaceChildren(el('section', { class: 'quiz-panel' },
      el('div', { class: 'quiz-meta' }, el('span', {}, `第 ${session.index + 1} / ${session.questions.length} 題`), button('結束本次測驗', reset, { class: 'button button-quiet' })),
      el('progress', { max: session.questions.length, value: session.answers.length, 'aria-label': '測驗進度' }),
      el('h2', { class: 'quiz-prompt', tabindex: '-1' }, question.prompt),
      el('div', { class: 'quiz-options' }, options), feedback, el('div', { class: 'quiz-next' }, next)));
    stage.querySelector('h2').focus();
  }
  type.select.addEventListener('change', updateCategories);
  main.replaceChildren(pageHeading('SMALL QUIZZES, REAL PROGRESS', '試一試，今天學會了多少？', '每次 5、10 或 20 題。題庫不足時會自動減少；完成最後一題後查看結果，才會儲存本次紀錄。'), configuration,
    el('div', { class: 'flashcard-controls' }, start), stage);
  updateCategories();
}
