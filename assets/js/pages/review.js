import { storage } from '../core/storage.js';
import { isDue } from '../core/scheduler.js';
import { el, button, link, pageHeading, emptyState, badge, pageUrl, optionLanguage } from '../components/ui.js';

export async function render(main) {
  const onlyDue = el('input', { type: 'checkbox', checked: true });
  const results = el('div', { class: 'stack' });
  const count = el('p', { class: 'result-count', role: 'status' });
  function draw() {
    const state = storage.state;
    const records = Object.values(state.mistakes).sort((a, b) => a.nextReview.localeCompare(b.nextReview));
    const visible = records.filter(record => !onlyDue.checked || isDue(record));
    const unfamiliar = Object.values(state.familiar).filter(record => record.stage === 0).length;
    count.textContent = `${records.filter(record => isDue(record)).length} 題待複習 · 共 ${records.length} 筆錯題歷史 · ${unfamiliar} 張不熟悉卡片`;
    results.replaceChildren(...visible.map(record => {
      const question = record.question;
      let answered = false;
      const feedback = el('div', { 'aria-live': 'polite' });
      const options = question.options.map(option => button(option, () => {
        if (answered) return;
        answered = true;
        const correct = option === question.answer;
        storage.recordReview(question, correct);
        options.forEach(node => { node.disabled = true; });
        const updated = storage.state.mistakes[question.key];
        feedback.replaceChildren(el('div', { class: `feedback${correct ? '' : ' incorrect'}` }, el('strong', {}, correct ? '✓ 複習成功' : `✕ 正確答案：${question.answer}`),
          el('p', {}, question.explanation), el('p', {}, correct ? `下一次複習：${new Date(updated.nextReview).toLocaleDateString('zh-TW')}。歷史紀錄已保留。` : '已加入下一輪複習。')), button('更新複習清單', draw, { class: 'button button-secondary' }));
      }, { class: 'button button-secondary', lang: optionLanguage(option, question.type) }));
      return el('article', { class: 'review-item' }, el('div', { class: 'review-meta' }, badge(isDue(record) ? '現在可複習' : '尚未到期'),
        el('span', {}, `答錯 ${record.wrongCount} 次 · 答對 ${record.correctCount} 次 · 熟悉度 ${record.stage}/4`)),
      el('h2', {}, question.prompt), el('p', { class: 'note' }, `最近答錯：${new Date(record.lastWrong).toLocaleString('zh-TW')} · 最近複習：${new Date(record.lastReview).toLocaleString('zh-TW')}`),
      el('div', { class: 'practice-options' }, options), feedback);
    }));
    if (!visible.length) results.append(emptyState(records.length ? '今天的複習，先到這裡。' : '每一道錯題，都是下一次的進步。',
      records.length ? '目前沒有到期錯題。取消勾選「只看到期題目」可查看全部歷史。' : '完成一次測驗後，錯題會自動收進這裡。', link('來個小測驗', 'quiz')));
  }
  onlyDue.addEventListener('change', draw);
  main.replaceChildren(pageHeading('MAKE IT FAMILIAR', '再看一次，就更熟悉一點。', '答對後依熟悉度排入 1、3、7、14 天複習；答錯立即重練，保留每次學習的歷史。'),
    el('div', { class: 'filters' }, el('label', { class: 'check-label' }, onlyDue, '只看到期題目'),
      link('複習不熟悉卡片', 'flashcards', { class: 'button button-secondary', href: pageUrl('flashcards', '?unfamiliar=1') }),
      link('複習到期卡片', 'flashcards', { class: 'button button-secondary', href: pageUrl('flashcards', '?due=1') })), count, results);
  draw();
}
