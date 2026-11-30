import { loader } from '../core/data-loader.js';
import { filterContent } from '../utils/content.js';
import { el, badge, link, pageHeading, selectControl, preferenceControls, exampleBlock, learnedButton, emptyState } from '../components/ui.js';
import { practice } from '../components/practice.js';

export async function render(main) {
  const [items, manifest] = await Promise.all([loader.load('grammar'), loader.manifest()]);
  const category = selectControl('文法單元', [['', '全部單元'], ...manifest.filter(e => e.type === 'grammar').map(e => [e.category, e.title])]);
  const level = selectControl('程度（推估）', [['', '全部程度'], ...['N5', 'N4', 'N3', 'N2', 'N1'].map(v => [v, v])]);
  const results = el('div', { class: 'stack', id: 'grammar-results' });
  const count = el('p', { class: 'result-count', role: 'status' });
  function draw() {
    const filtered = filterContent(items, { category: category.select.value, level: level.select.value });
    count.textContent = `共 ${filtered.length} 個文法重點 · 點開單元開始閱讀`;
    results.replaceChildren(...filtered.map((item, index) => {
      const details = el('details', { class: 'lesson-card', id: item.id },
        el('summary', {}, el('h2', {}, el('span', { lang: 'ja' }, item.title), badge(item.level)), el('p', { class: 'muted' }, item.meaning)),
        el('div', { class: 'formula', lang: 'ja' }, item.structure), el('p', {}, item.explanation),
        el('div', { class: 'lesson-examples' }, item.examples.map(exampleBlock)), el('h3', {}, '容易混淆的地方'),
        el('ul', { class: 'note' }, item.commonMistakes.map(text => el('li', {}, text))), item.notes && el('p', { class: 'note' }, item.notes),
        learnedButton('grammar', item.id), item.questions.map(q => practice(q, item.id, 'grammar')));
      details.open = index === 0 || location.hash === `#${item.id}`;
      return details;
    }));
    if (!filtered.length) results.append(emptyState('這個程度還沒有文法單元', '切換到其他程度，或查看全部單元。'));
  }
  category.select.addEventListener('change', draw);
  level.select.addEventListener('change', draw);
  main.replaceChildren(pageHeading('BUILD YOUR FIRST SENTENCE', '讓單字，連成一句話。', '讀懂結構、看懂例句，再用一道練習確認理解。', link('文法測驗', 'quiz', { href: new URL('quiz.html?type=grammar', location.href).href })),
    el('div', { class: 'filters' }, category.node, level.node), preferenceControls(draw), count, results);
  draw();
}
