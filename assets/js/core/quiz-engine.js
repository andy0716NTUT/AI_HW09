export function shuffle(values, rng = Math.random) {
  const result = [...values];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function createQuestions(data, { type = 'mixed', category = '', level = '', count = 10, rng = Math.random } = {}) {
  const pool = [];
  const allowed = item => (!category || item.category === category) && (!level || item.level === level);
  const addChoice = (item, kind, prompt, answer, alternatives, explanation) => {
    const other = [...new Set(alternatives)].filter(value => value && value !== answer);
    if (!other.length) return;
    const options = shuffle([answer, ...shuffle(other, rng).slice(0, 3)], rng);
    pool.push({ key: `${kind}:${item.id}`, materialId: item.id, type: kind, prompt, answer, options, explanation });
  };
  if (type === 'mixed' || type === 'kana') {
    const kana = (data.kana || []).filter(allowed);
    for (const item of kana) addChoice(item, 'kana', `「${item.symbol}」的羅馬拼音是？`, item.romaji,
      kana.filter(other => other.script === item.script && other.group === item.group).map(other => other.romaji),
      `${item.symbol} → ${item.romaji}。助詞用法與音讀請參考教材說明。`);
  }
  const vocabulary = (data.vocabulary || []).filter(allowed);
  for (const item of vocabulary) {
    if (type === 'mixed' || type === 'ja-zh') addChoice(item, 'ja-zh', `「${item.word}」的中文意思是？`, item.meaning,
      vocabulary.map(other => other.meaning), `${item.word}（${item.kana}）：${item.meaning}`);
    if (type === 'zh-ja') addChoice(item, 'zh-ja', `「${item.meaning}」的日文是？`, item.word,
      vocabulary.filter(other => other.meaning !== item.meaning).map(other => other.word), `${item.word}（${item.kana}）：${item.meaning}`);
    if (type === 'kana-romaji') addChoice(item, 'kana-romaji', `「${item.kana}」的羅馬拼音是？`, item.romaji,
      vocabulary.filter(other => other.kana !== item.kana).map(other => other.romaji), `${item.kana} → ${item.romaji}`);
  }
  for (const kind of ['grammar', 'conversation']) {
    if (type !== 'mixed' && !(type === 'grammar' && kind === 'grammar')) continue;
    for (const item of (data[kind] || []).filter(allowed)) {
      for (const question of item.questions) pool.push({ key: `${kind}:${question.id}`, materialId: item.id, type: kind,
        prompt: question.prompt, answer: question.answer, options: shuffle([...new Set(question.options)], rng), explanation: question.explanation });
    }
  }
  const unique = [...new Map(pool.map(question => [question.key, question])).values()];
  return shuffle(unique, rng).slice(0, Math.max(0, Math.min(count, unique.length)));
}

export class QuizSession {
  constructor(questions) {
    this.questions = questions;
    this.index = 0;
    this.answers = [];
    this.saved = false;
  }
  get current() { return this.questions[this.index]; }
  get complete() { return this.questions.length > 0 && this.answers.length === this.questions.length; }
  get score() { return this.answers.filter(answer => answer.correct).length; }
  submit(answer) {
    if (!this.current || this.answers[this.index] || !this.current.options.includes(answer)) return null;
    const result = { question: this.current, selected: answer, correct: answer === this.current.answer };
    this.answers.push(result);
    return result;
  }
  next() {
    if (!this.answers[this.index] || this.index >= this.questions.length - 1) return false;
    this.index++;
    return true;
  }
}
