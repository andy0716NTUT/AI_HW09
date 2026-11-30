let requestId = 0;
export function stopAudio() {
  requestId++;
  globalThis.speechSynthesis?.cancel();
}

export async function speak(text, { slow = false, onError = () => {} } = {}) {
  stopAudio();
  const id = requestId;
  const synth = globalThis.speechSynthesis;
  if (!synth || !globalThis.SpeechSynthesisUtterance) {
    onError('此瀏覽器不支援語音播放。你仍可閱讀假名與羅馬拼音。');
    return false;
  }
  let voices = synth.getVoices();
  if (!voices.some(voice => /^ja(?:-|_)/i.test(voice.lang))) {
    voices = await new Promise(resolve => {
      const done = () => { clearTimeout(timer); synth.removeEventListener('voiceschanged', changed); resolve(synth.getVoices()); };
      const changed = () => { if (synth.getVoices().some(voice => /^ja(?:-|_)/i.test(voice.lang))) done(); };
      const timer = setTimeout(done, 1200);
      synth.addEventListener('voiceschanged', changed);
    });
  }
  if (id !== requestId) return false;
  const voice = voices.find(v => /^ja[-_]JP$/i.test(v.lang)) || voices.find(v => /^ja(?:-|_)/i.test(v.lang));
  if (!voice) { onError('裝置尚未提供日語語音。請安裝日語語音後再播放；教材仍可正常閱讀。'); return false; }
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'ja-JP';
  utterance.voice = voice;
  utterance.rate = slow ? 0.65 : 0.9;
  utterance.onerror = event => {
    if (!['canceled', 'interrupted'].includes(event.error)) onError('語音播放失敗，請稍後再試。');
  };
  synth.speak(utterance);
  return true;
}
