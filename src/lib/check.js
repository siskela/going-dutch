import { numberWords } from './tokens.js';

export const norm = s => String(s || '').toLowerCase()
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/['’]s\b/g, 's').replace(/[^\p{L}\p{N}\s]/gu, ' ')
  .replace(/\b\d+\b/g, n => numberWords[n] ? numberWords[n].normalize('NFD').replace(/[\u0300-\u036f]/g, '') : n)
  .replace(/\s+/g, ' ').trim();

export function lev(a, b) {
  const m = a.length, n = b.length; let d = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) { let p = d[0]; d[0] = i;
    for (let j = 1; j <= n; j++) { const t = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, p + (a[i - 1] === b[j - 1] ? 0 : 1)); p = t; } }
  return d[n];
}
export const sim = (a, b) => { a = norm(a); b = norm(b); return 1 - lev(a, b) / Math.max(a.length, b.length, 1); };

// Typed answers: exact-ish match against any accepted answer, or all keywords present.
export function checkTyped(input, answers, keywords) {
  const n = norm(input);
  let best = 0; for (const a of answers) best = Math.max(best, sim(n, a));
  if (best >= 0.86) return { ok: true, perfect: best > 0.98, best };
  if (keywords && keywords.length) {
    const words = n.split(' ');
    const hit = keywords.every(k => k.split('|').some(alt => words.some(w => w === norm(alt) || (norm(alt).length > 4 && sim(w, alt) > 0.8))));
    if (hit) return { ok: true, perfect: false, best, byKeywords: true };
  }
  return { ok: false, best };
}

// Spoken answers: forgiving word matching. Names are wildcards (recognisers mangle them).
export function scoreSpeech(target, alternatives, names = []) {
  const tw = norm(target).split(' ').filter(Boolean);
  const nameSet = new Set(names.map(norm));
  let best = { score: 0, heard: alternatives[0] || '', words: tw.map(w => ({ w, ok: false })) };
  for (const alt of alternatives) {
    const hw = norm(alt).split(' ').filter(Boolean);
    const used = new Set();
    const words = tw.map(w => {
      if (nameSet.has(w)) return { w, ok: true };
      const i = hw.findIndex((h, k) => !used.has(k) && (h === w || (w.length > 3 && sim(h, w) >= 0.7) || (w.length <= 3 && sim(h, w) >= 0.66)));
      if (i >= 0) { used.add(i); return { w, ok: true }; }
      return { w, ok: false };
    });
    const score = words.filter(x => x.ok).length / Math.max(1, tw.length);
    if (score > best.score) best = { score, heard: alt, words };
  }
  return best;
}
