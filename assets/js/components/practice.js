import { el, button, optionLanguage } from './ui.js';
import { storage } from '../core/storage.js';

export function practice(question, materialId, type) {
  const panel = el('div', { class: 'inline-practice' });
  const feedback = el('div', { 'aria-live': 'polite' });
  let answered = false;
  const choices = question.options.map(option => button(option, () => {
    if (answered) return;
    answered = true;
    const correct = option === question.answer;
    choices.forEach(node => { node.disabled = true; });
    storage.recordReview({ key: `${type}:${question.id}`, materialId, type, prompt: question.prompt,
      answer: question.answer, options: question.options, explanation: question.explanation }, correct);
    feedback.replaceChildren(el('div', { class: `feedback${correct ? '' : ' incorrect'}` },
      el('strong', {}, correct ? '✓ 答對了' : `✕ 正確答案：${question.answer}`), el('p', {}, question.explanation)));
  }, { class: 'button button-secondary', lang: optionLanguage(option, type) }));
  panel.append(el('h3', {}, '試著練習'), el('p', {}, question.prompt), el('div', { class: 'practice-options' }, choices), feedback);
  return panel;
}
