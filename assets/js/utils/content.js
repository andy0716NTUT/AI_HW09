export function filterContent(items, { query = '', category = '', level = '' } = {}) {
  const needle = query.normalize('NFKC').trim().toLocaleLowerCase();
  return items.filter(item => (!category || item.category === category) && (!level || item.level === level) &&
    (!needle || [item.word, item.kana, item.romaji, item.meaning, item.title, item.titleJa]
      .filter(Boolean).some(value => value.normalize('NFKC').toLocaleLowerCase().includes(needle))));
}

export function localDate(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function seededRandom(seed = 1) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export function dailyItems(items, date = localDate()) {
  let seed = 0;
  for (const char of date) seed = (seed * 31 + char.charCodeAt(0)) >>> 0;
  const rng = seededRandom(seed);
  return [...items].sort((a, b) => a.id.localeCompare(b.id)).map(item => ({ item, rank: rng() }))
    .sort((a, b) => a.rank - b.rank).slice(0, 5).map(entry => entry.item);
}
