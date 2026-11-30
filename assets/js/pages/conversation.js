import { loader } from '../core/data-loader.js';
import { storage } from '../core/storage.js';
import { filterContent } from '../utils/content.js';
import { stopAudio } from '../core/audio.js';
import { el, badge, button, pageHeading, selectControl, preferenceControls, audioButton, learnedButton, emptyState, pageUrl } from '../components/ui.js';
import { practice } from '../components/practice.js';

export async function render(main) {
  const [items, manifest, vocabulary, grammar] = await Promise.all([loader.load('conversation'), loader.manifest(), loader.load('vocabulary'), loader.load('grammar')]);
  const words = new Map(vocabulary.map(item => [item.id, item]));
  const structures = new Map(grammar.map(item => [item.id, item]));
  const category = selectControl('會話主題', [['', '全部情境'], ...manifest.filter(e => e.type === 'conversation').map(e => [e.category, e.title])]);
  const level = selectControl('程度（推估）', [['', '全部程度'], ...['N5', 'N4', 'N3', 'N2', 'N1'].map(v => [v, v])]);
  const results = el('div', { class: 'stack', id: 'conversation-results' });
  function draw() {
    stopAudio();
    const prefs = storage.state.preferences;
    const filtered = filterContent(items, { category: category.select.value, level: level.select.value });
    results.replaceChildren(...filtered.map((item, index) => {
      const roles = new Map(item.roles.map(role => [role.id, role.name]));
      const details = el('details', { class: 'lesson-card', id: item.id }, el('summary', {},
        el('h2', {}, item.title, badge(item.level)), el('p', { lang: 'ja', class: 'muted' }, item.titleJa)),
      el('p', {}, item.situation), el('p', { class: 'note' }, `學習目標：${item.goals.join('、')}`),
      el('div', { class: 'hero-actions' }, audioButton(item.lines.map(line => line.ja).join('　'), '播放整段會話'), button('停止播放', stopAudio, { class: 'button button-secondary' })),
      el('div', { class: 'dialogue' }, item.lines.map(line => el('div', { class: 'dialogue-line' },
        el('span', { class: 'speaker-avatar', 'aria-hidden': 'true' }, line.speaker.toUpperCase()),
        el('div', {}, el('p', { class: 'speaker-name' }, roles.get(line.speaker)), el('p', { lang: 'ja', class: 'dialogue-ja' }, line.ja),
          el('p', { lang: 'ja', class: 'reading' }, line.kana), prefs.romaji && el('p', { class: 'romaji' }, line.romaji), prefs.meaning && el('p', {}, line.zh)), audioButton(line.ja)))),
      el('h3', {}, '重點單字'), el('div', { class: 'tabs' }, item.vocabularyIds.map(id => {
        const word = words.get(id);
        return el('a', { href: `${pageUrl('vocabulary')}?q=${encodeURIComponent(word.word)}`, class: 'button button-secondary', lang: 'ja' }, `${word.word} · ${word.meaning}`);
      })), el('h3', {}, '重點句型'), el('div', { class: 'tabs' }, item.grammarIds.map(id => el('a', {
        href: `${pageUrl('grammar')}#${id}`, class: 'button button-secondary', lang: 'ja' }, structures.get(id).title))),
      el('ul', { class: 'note' }, item.notes.map(text => el('li', {}, text))), learnedButton('conversation', item.id), item.questions.map(q => practice(q, item.id, 'conversation')));
      details.open = index === 0;
      return details;
    }));
    if (!filtered.length) results.append(emptyState('這個分類還沒有對話', '切換其他主題或程度，開始第一段對話。'));
  }
  category.select.addEventListener('change', draw);
  level.select.addEventListener('change', draw);
  main.replaceChildren(pageHeading('JAPANESE IN REAL LIFE', '在生活裡，開口說。', '跟著角色讀一段對話，把學過的字用出來。合成語音依裝置支援，並非母語者錄音。'),
    el('div', { class: 'filters' }, category.node, level.node), preferenceControls(draw), results);
  draw();
}
