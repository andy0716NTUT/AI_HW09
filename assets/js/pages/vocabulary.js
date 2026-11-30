import { loader } from '../core/data-loader.js';
import { storage } from '../core/storage.js';
import { filterContent } from '../utils/content.js';
import { el, button, link, pageHeading, selectControl, preferenceControls, materialCard, emptyState } from '../components/ui.js';

export async function render(main) {
  const [items, manifest] = await Promise.all([loader.load('vocabulary'), loader.manifest()]);
  const entries = manifest.filter(entry => entry.type === 'vocabulary');
  const search = el('input', { type: 'search', placeholder: '日文、中文、假名或 romaji', value: new URLSearchParams(location.search).get('q') || '', 'aria-label': '搜尋單字' });
  const category = selectControl('主題分類', [['', '全部主題'], ...entries.map(entry => [entry.category, entry.title])]);
  const level = selectControl('學習程度（推估）', [['', '全部程度'], ...['N5', 'N4', 'N3', 'N2', 'N1'].map(value => [value, value])]);
  const onlyFavorite = el('input', { type: 'checkbox' });
  let limit = 24;
  const count = el('p', { class: 'result-count', role: 'status' });
  const results = el('div', { class: 'grid', id: 'vocabulary-results' });
  const more = button('顯示更多單字', () => { limit += 24; draw(); }, { class: 'button button-secondary' });
  function draw() {
    const filtered = filterContent(items, { query: search.value, category: category.select.value, level: level.select.value })
      .filter(item => !onlyFavorite.checked || storage.state.favorites.includes(item.id));
    count.textContent = `共 ${filtered.length} 個單字 · 顯示 ${Math.min(limit, filtered.length)} 個`;
    results.replaceChildren(...filtered.slice(0, limit).map(item => materialCard(item)));
    if (!filtered.length) results.append(emptyState('這裡還沒有找到單字', '試試其他關鍵字、分類或程度。'));
    more.hidden = filtered.length <= limit;
  }
  for (const input of [search, category.select, level.select, onlyFavorite]) input.addEventListener(input === search ? 'input' : 'change', () => { limit = 24; draw(); });
  main.replaceChildren(pageHeading('WORDS FOR EVERYDAY LIFE', '一個字，一個新世界。', '用主題把單字串起來，連同例句一起記住。', link('單字測驗', 'quiz')),
    el('div', { class: 'filters' }, el('label', { class: 'field search-field' }, el('span', {}, '搜尋單字'), search), category.node, level.node,
      el('label', { class: 'check-label' }, onlyFavorite, '只看收藏')),
    preferenceControls(draw), count, results, el('div', { class: 'flashcard-controls' }, more));
  draw();
}
