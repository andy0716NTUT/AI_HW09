export const ROOT_URL = new URL('../../../', import.meta.url);
const TYPES = ['kana', 'vocabulary', 'grammar', 'conversation'];

export class DataLoader {
  constructor(baseUrl = ROOT_URL, fetcher = globalThis.fetch?.bind(globalThis)) {
    this.baseUrl = new URL(baseUrl);
    this.fetcher = fetcher;
    this.cache = new Map();
  }

  async json(path) {
    const url = new URL(path, this.baseUrl);
    if (url.origin !== this.baseUrl.origin || !url.pathname.startsWith(this.baseUrl.pathname)) {
      throw new Error('教材路徑超出網站範圍。');
    }
    if (!this.cache.has(url.href)) {
      const request = this.fetcher(url).then(async response => {
        if (!response.ok) throw new Error(`教材載入失敗（${response.status}）。請檢查連線後重試。`);
        return response.json();
      }).catch(error => {
        this.cache.delete(url.href);
        throw error;
      });
      this.cache.set(url.href, request);
    }
    return this.cache.get(url.href);
  }

  async manifest() {
    const data = await this.json('data/manifest.json');
    if (data.schemaVersion !== 1 || !Array.isArray(data.datasets) ||
      data.datasets.some(entry => !TYPES.includes(entry.type) ||
        !/^data\/(kana|vocabulary|grammar|conversation)\/[a-z0-9-]+\.json$/.test(entry.path))) {
      throw new Error('教材索引格式不正確。');
    }
    return [...data.datasets].sort((a, b) => a.order - b.order);
  }

  async dataset(entry) {
    const data = await this.json(entry.path);
    if (data.id !== entry.id || data.title !== entry.title || !Array.isArray(data.items) || !data.items.length) {
      throw new Error('教材內容與索引不一致。');
    }
    const fields = {
      kana: ['symbol', 'romaji', 'script', 'group'],
      vocabulary: ['word', 'kana', 'romaji', 'meaning', 'example'],
      grammar: ['title', 'structure', 'explanation', 'examples', 'questions'],
      conversation: ['title', 'titleJa', 'roles', 'lines', 'questions']
    }[entry.type];
    if (data.items.some(item => !item.id || item.category !== entry.category || item.level !== entry.level ||
      fields.some(field => item[field] === undefined))) throw new Error('教材欄位不完整。');
    return data.items;
  }

  async load(type) {
    const entries = (await this.manifest()).filter(entry => entry.type === type);
    const items = (await Promise.all(entries.map(entry => this.dataset(entry)))).flat();
    if (new Set(items.map(item => item.id)).size !== items.length) throw new Error('教材 ID 重複。');
    return items;
  }
}

export const loader = new DataLoader();
