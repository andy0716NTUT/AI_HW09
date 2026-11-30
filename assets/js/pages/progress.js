import { loader } from '../core/data-loader.js';
import { storage, MAX_IMPORT_BYTES } from '../core/storage.js';
import { isDue } from '../core/scheduler.js';
import { statsStrip, weekChart } from './home.js';
import { el, button, link, pageHeading, emptyState, notify } from '../components/ui.js';

export async function render(main) {
  const manifest = await loader.manifest();
  const datasets = await Promise.all(manifest.map(async entry => ({ entry, items: await loader.dataset(entry) })));
  const content = el('div');
  const confirmation = el('div');
  const file = el('input', { type: 'file', accept: '.json,application/json', class: 'visually-hidden', id: 'import-file', 'aria-label': '選擇學習紀錄 JSON 檔案' });
  let pendingImport;
  const resetConfirmation = () => { confirmation.replaceChildren(); pendingImport = null; };
  function draw() {
    const state = storage.state;
    const due = Object.values(state.mistakes).filter(record => isDue(record)).length + Object.values(state.familiar).filter(record => isDue(record)).length;
    const history = [...state.history].reverse().slice(0, 20);
    content.replaceChildren(statsStrip(state),
      el('div', { class: 'two-column' }, weekChart(state, true), el('section', { class: 'side-note' }, el('h2', {}, '一點一滴，累積成長'),
        el('p', {}, `已完成文法 ${state.learned.grammar.length} 個 · 對話 ${state.learned.conversation.length} 組`),
        el('p', {}, `收藏單字 ${state.favorites.length} 個 · 待複習 ${due} 題／卡`), link('開始複習', 'review'))),
      el('div', { class: 'section-heading' }, el('h2', {}, '各單元學習進度')),
      el('section', { class: 'side-note', 'aria-label': '分類完成度' }, datasets.map(({ entry, items }) => {
        const ids = new Set(state.learned[entry.type]);
        const learned = items.filter(item => ids.has(item.id)).length;
        return el('div', { class: 'category-progress' }, el('span', {}, entry.title), el('progress', { value: learned, max: items.length, 'aria-label': `${entry.title}完成度` }), el('span', {}, `${learned}/${items.length}`));
      })), el('div', { class: 'section-heading' }, el('h2', {}, '最近的測驗')),
      history.length ? el('table', { class: 'history-table' }, el('caption', { class: 'visually-hidden' }, '最近二十次測驗紀錄'),
        el('thead', {}, el('tr', {}, ['日期', '類型', '分數', '正確率'].map(label => el('th', { scope: 'col' }, label)))),
        el('tbody', {}, history.map(record => el('tr', {}, el('td', {}, new Date(record.date).toLocaleDateString('zh-TW')),
          el('td', {}, ({ mixed: '混合', kana: '五十音', 'ja-zh': '日選中', 'zh-ja': '中選日', 'kana-romaji': '假名拼音', grammar: '文法' })[record.type] || record.type),
          el('td', {}, `${record.correct}/${record.total}`), el('td', {}, `${Math.round(record.correct / record.total * 100)}%`))))) :
        emptyState('還沒有測驗紀錄', '完成第一份測驗，這裡就會記下你的學習成果。', link('開始第一次測驗', 'quiz')));
  }
  file.addEventListener('change', async () => {
    const selected = file.files?.[0];
    if (!selected) return;
    try {
      if (selected.size > MAX_IMPORT_BYTES) throw new Error('檔案不可超過 2 MiB。');
      const text = await selected.text();
      // Parse before presenting a destructive replace action.
      const { parseImport } = await import('../core/storage.js');
      parseImport(text);
      pendingImport = text;
      confirmation.replaceChildren(el('section', { class: 'confirmation', role: 'alert' }, el('h3', {}, '以匯入檔案取代目前紀錄？'),
        el('p', {}, '檔案格式已驗證。確認後會完整取代目前紀錄；建議先匯出備份。'),
        el('div', { class: 'hero-actions' }, button('確認匯入並取代', () => { storage.import(pendingImport); resetConfirmation(); draw(); notify('學習紀錄已匯入，主題偏好將於下次開啟頁面套用。'); }),
          button('取消', resetConfirmation, { class: 'button button-secondary' }))));
    } catch (error) { resetConfirmation(); notify(error.message); }
    finally { file.value = ''; }
  });
  const exportButton = button('匯出 JSON', () => {
    const url = URL.createObjectURL(new Blob([storage.export()], { type: 'application/json' }));
    const anchor = el('a', { href: url, download: `nihongo-learning-${new Date().toISOString().slice(0, 10)}.json` });
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify('學習紀錄已準備下載。');
  });
  const clearButton = button('清除學習紀錄', () => {
    resetConfirmation();
    confirmation.replaceChildren(el('section', { class: 'confirmation', role: 'alert' }, el('h3', {}, '確定要清除所有學習紀錄？'),
      el('p', {}, '這會清除已學習、收藏、測驗、錯題與活動紀錄。顯示偏好將保留。'),
      el('div', { class: 'hero-actions' }, button('繼續清除', () => {
        confirmation.replaceChildren(el('section', { class: 'confirmation', role: 'alert' }, el('h3', {}, '最後確認：清除後無法復原'),
          el('p', {}, '若尚未備份，可先取消並匯出 JSON。'), el('div', { class: 'hero-actions' },
            button('確認永久清除', () => { storage.clear(); resetConfirmation(); draw(); notify('學習紀錄已清除。'); }, { class: 'button button-danger' }),
            button('取消', resetConfirmation, { class: 'button button-secondary' }))));
      }, { class: 'button button-danger' }), button('取消', resetConfirmation, { class: 'button button-secondary' }))));
  }, { class: 'button button-secondary' });
  main.replaceChildren(pageHeading('YOUR LEARNING JOURNAL', '回頭看，已經走了這麼遠。', '每個數字都來自你的實際練習。紀錄只存在這個瀏覽器，換裝置前記得匯出備份。'), content,
    el('section', { class: 'data-tools' }, el('h2', {}, '讓學習紀錄，跟著你'), el('p', { class: 'note' }, '匯入僅接受本平台 schemaVersion 1 的 JSON，最多 2 MiB。無雲端同步，也不會上傳檔案。'),
      el('div', { class: 'hero-actions' }, exportButton, button('匯入 JSON', () => file.click(), { class: 'button button-secondary' }), clearButton), file, confirmation));
  draw();
}
