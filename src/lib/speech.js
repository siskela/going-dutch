// Text-to-speech and speech recognition (Web Speech API, nl-NL).
let voices = [];
const loadVoices = () => { try { voices = speechSynthesis.getVoices(); } catch { voices = []; } };
if (typeof speechSynthesis !== 'undefined') { loadVoices(); speechSynthesis.onvoiceschanged = loadVoices; }

export const dutchVoice = () => {
  const nl = voices.filter(v => /^nl/i.test(v.lang));
  return nl.find(v => /google/i.test(v.name) && /nl[-_]NL/i.test(v.lang)) || nl.find(v => /nl[-_]NL/i.test(v.lang)) || nl[0] || null;
};
export const hasDutchVoice = () => { loadVoices(); return !!dutchVoice(); };
export const canSpeak = typeof speechSynthesis !== 'undefined';

// speed: 'slow' | 'normal' | 'fast'
export function say(text, speed = 'normal', onEnd) {
  if (!canSpeak || !text) { onEnd && onEnd(); return; }
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'nl-NL';
    const v = dutchVoice(); if (v) u.voice = v;
    u.rate = speed === 'slow' ? 0.65 : speed === 'fast' ? 1.25 : 0.95;
    if (onEnd) { u.onend = onEnd; u.onerror = onEnd; }
    speechSynthesis.speak(u);
  } catch { onEnd && onEnd(); }
}
export const stopSay = () => { try { speechSynthesis.cancel(); } catch {} };

const SR = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);
export const canListen = !!SR;

// Starts listening. Callbacks: onPartial(text), onDone(alternatives[]), onError(code).
// Returns a stop() function.
export function listen({ onPartial, onDone, onError }) {
  if (!SR) { onError && onError('unsupported'); return () => {}; }
  stopSay();
  const r = new SR();
  r.lang = 'nl-NL'; r.interimResults = true; r.maxAlternatives = 5; r.continuous = false;
  let finals = [], done = false;
  r.onresult = e => {
    let interim = '';
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const res = e.results[i];
      if (res.isFinal) finals = Array.from(res).map(a => a.transcript);
      else interim += res[0].transcript;
    }
    onPartial && onPartial(finals[0] || interim);
  };
  r.onerror = e => { if (done) return; done = true; onError && onError(e.error || 'error'); };
  r.onend = () => { if (done) return; done = true; finals.length ? onDone(finals) : onError && onError('no-speech'); };
  try { r.start(); } catch { onError && onError('start'); }
  return () => { try { r.stop(); } catch {} };
}
