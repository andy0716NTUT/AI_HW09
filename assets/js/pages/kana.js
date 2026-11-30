import { loader } from '../core/data-loader.js';
import { storage } from '../core/storage.js';
import { el, button, link, pageHeading, preferenceControls, audioButton, learnedButton } from '../components/ui.js';
import { speak } from '../core/audio.js';
import { notify } from '../components/ui.js';

export async function render(main) {
  const items = await loader.load('kana');
  let script = 'hiragana';
  let group = 'basic';
  let selected = items[0];
  const table = el('div', { class: 'kana-table', role: 'group', 'aria-label': '假名表' });
  const detail = el('aside', { class: 'kana-detail', 'aria-label': '個別假名學習卡' });
  const scriptTabs = el('div', { class: 'tabs' });
  const groupTabs = el('div', { class: 'tabs' });
  const updateDetail = () => detail.replaceChildren(el('p', { class: 'eyebrow' }, 'KANA STUDY CARD'),
    el('div', { class: 'detail-symbol', lang: 'ja' }, selected.symbol), el('p', {}, `羅馬拼音：${selected.romaji}`),
    audioButton(selected.symbol), learnedButton('kana', selected.id), el('p', { class: 'note' }, '點選假名聆聽，讀熟後可標記已學習。'));
  function draw() {
    scriptTabs.replaceChildren(...[['hiragana', '平假名'], ['katakana', '片假名']].map(([value, label]) => button(label,
      () => { script = value; draw(); }, { class: 'button button-secondary', 'aria-pressed': String(script === value) })));
    groupTabs.replaceChildren(...[['basic', '基本音'], ['dakuten', '濁音・半濁音'], ['yoon', '拗音']].map(([value, label]) => button(label,
      () => { group = value; draw(); }, { class: 'button button-secondary', 'aria-pressed': String(group === value) })));
    const filtered = items.filter(item => item.script === script && item.group === group);
    if (!filtered.includes(selected)) selected = filtered[0];
    const yoon = group === 'yoon';
    table.style.gridTemplateColumns = yoon ? '40px repeat(3, minmax(0, 1fr))' : '';
    const cells = [el('span', { class: 'kana-label' }, '行'), ...(yoon ? ['ya', 'yu', 'yo'] : ['a', 'i', 'u', 'e', 'o']).map(value => el('span', { class: 'kana-label' }, value))];
    const rowLabels = group === 'basic' ? ['あ', 'か', 'さ', 'た', 'な', 'は', 'ま', 'や', 'ら', 'わ', 'ん'] :
      group === 'dakuten' ? ['が', 'ざ', 'だ', 'ば', 'ぱ'] : ['き', 'し', 'ち', 'に', 'ひ', 'み', 'り', 'ぎ', 'じ', 'び', 'ぴ'];
    for (let row = 0; row <= Math.max(...filtered.map(item => item.row)); row++) {
      cells.push(el('span', { class: 'kana-label', lang: 'ja' }, rowLabels[row]));
      for (let column = 0; column < (yoon ? 3 : 5); column++) {
        const item = filtered.find(entry => entry.row === row && entry.column === column);
        if (!item) { cells.push(el('span', { class: 'kana-empty', 'aria-hidden': 'true' })); continue; }
        cells.push(button([el('span', { class: 'kana-symbol', lang: 'ja' }, item.symbol), storage.state.preferences.romaji && el('span', { class: 'kana-romaji' }, item.romaji)], () => {
          selected = item;
          table.querySelectorAll('button').forEach(node => node.setAttribute('aria-pressed', String(node.dataset.id === item.id)));
          updateDetail();
          speak(item.symbol, { slow: storage.state.preferences.slow, onError: notify });
        }, { class: 'kana-cell', 'aria-label': `${item.symbol}，${item.romaji}，播放並開啟學習卡`, 'aria-pressed': String(item.id === selected.id), 'data-id': item.id }));
      }
    }
    table.replaceChildren(...cells);
    updateDetail();
  }
  main.replaceChildren(pageHeading('THE SOUNDS OF JAPANESE', '從「あ」開始。', '先認識聲音，再慢慢記住形狀。點選假名，打開你的第一張學習卡。', link('假名測驗', 'quiz', { href: new URL('quiz.html?type=kana', location.href).href })),
    scriptTabs, groupTabs, preferenceControls(draw, { meaning: false }), el('div', { class: 'two-column' }, table, detail),
    el('section', { class: 'kana-note' }, el('h2', {}, '小小的「っ」，長長的聲音'),
      el('p', { lang: 'ja' }, '促音：きって（kitte，郵票）在「っ」的位置停一拍；不把小っ讀成つ。'),
      el('p', { lang: 'ja' }, '長音：おばさん（阿姨）與おばあさん（奶奶）長度不同。片假名用ー，例如コーヒー（kōhī）。'),
      el('p', { class: 'note' }, '助詞は、へ、を分別讀wa、e、o。ぢ與じ、づ與ず在現代標準日語常同音，拼寫依詞彙而定。')),
    el('section', { class: 'kana-note' }, el('h2', {}, '看起來很像，放在一起記'),
      el('p', { lang: 'ja' }, 'シ／ツ：シ的短筆畫較平，ツ較直。ソ／ン：留意短筆畫位置與長筆畫方向。'),
      el('p', { lang: 'ja' }, 'ぬ／め：ぬ右下有小圈。れ／ね／わ：比較右側收筆，ね有小圈，わ有明顯的圓弧。')));
  draw();
}
