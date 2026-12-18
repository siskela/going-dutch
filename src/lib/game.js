import { today, daysAgo, daysBetween } from './dates.js';
import { REWARDS } from './content.js';

export const LEVEL_NAMES = ['Graskaas', 'Jonge kaas', 'Jong belegen', 'Belegen', 'Extra belegen', 'Oude kaas', 'Overjarige kaas', 'Kaaskop'];
export const LEVEL_EN = ['grass cheese: fresh start', 'young cheese', 'young-matured', 'matured', 'extra matured', 'old cheese', 'vintage', 'true Dutchie'];
export const xpFor = L => 30 * L * (L - 1); // total XP needed to reach level L (L1 = 0)
export function levelOf(xp) { let L = 1; while (xp >= xpFor(L + 1)) L++; return L; }
export function levelInfo(xp) {
  const L = levelOf(xp), a = xpFor(L), b = xpFor(L + 1);
  const i = Math.min(L - 1, LEVEL_NAMES.length - 1);
  const extra = L > LEVEL_NAMES.length ? ' ' + (L - LEVEL_NAMES.length + 1) : '';
  return { level: L, name: LEVEL_NAMES[i] + extra, en: LEVEL_EN[i], into: xp - a, need: b - a, pct: (xp - a) / (b - a) };
}

export const MAX_FREEZES = 2;
const rnd = a => a[Math.random() * a.length | 0];

// On app open: missed days are covered by streak freezes, or the streak resets.
export function checkStreak(s) {
  if (!s.lastDay || s.streak === 0) return { s, msg: null };
  const gap = daysBetween(s.lastDay, today());
  if (gap <= 1) return { s, msg: null };
  const missed = gap - 1;
  if (s.freezes >= missed) {
    return { s: { ...s, freezes: s.freezes - missed, lastDay: daysAgo(1) }, msg: `🧊 ${missed === 1 ? 'A streak freeze' : missed + ' streak freezes'} saved your ${s.streak}-day streak. Welcome back!` };
  }
  return { s: { ...s, streak: 0 }, msg: 'New streak starts today. The cheese still remembers all your XP 🧀' };
}

function bumpStreak(s) {
  const t = today();
  if (s.lastDay === t) return { s, earnedFreeze: false };
  const streak = s.lastDay === daysAgo(1) ? s.streak + 1 : 1;
  let freezes = s.freezes, earnedFreeze = false;
  if (streak % 7 === 0 && freezes < MAX_FREEZES) { freezes++; earnedFreeze = true; }
  return { s: { ...s, streak, lastDay: t, best: Math.max(s.best || 0, streak), freezes }, earnedFreeze };
}

function newSticker(s) {
  const owned = s.stickers || {};
  const fresh = REWARDS.stickers.filter(x => !owned[x.id]);
  const pick = fresh.length && Math.random() < 0.8 ? rnd(fresh) : rnd(REWARDS.stickers);
  return pick;
}
function newOutfit(s) {
  const opts = [];
  for (const who of ['baby', 'dog']) for (const o of REWARDS.outfits[who]) if (!(s.outfits?.[who] || []).includes(o.id)) opts.push({ who, ...o });
  return opts.length ? rnd(opts) : null;
}

// Applies XP and every reward after a lesson, mini-game or mission.
// opts: { xp, lessonId, stars, sticker:'chance'|'always'|'none', countsForStreak }
export function award(s0, opts) {
  let s = { ...s0, stickers: { ...s0.stickers }, outfits: { baby: [...(s0.outfits?.baby || [])], dog: [...(s0.outfits?.dog || [])] }, done: { ...s0.done } };
  const r = { xp: opts.xp, bonus: 0, sticker: null, outfit: null, levelUp: null, earnedFreeze: false, surprise: false };
  if (opts.bonusChance && Math.random() < opts.bonusChance) r.bonus = 10 + (Math.random() * 4 | 0) * 10;
  const before = levelOf(s.xp);
  const gained = r.xp + r.bonus;
  s.xp += gained;
  const t = today();
  s.dayXp = s.day === t ? (s.dayXp || 0) + gained : gained; s.day = t;
  if (opts.lessonId) s.done[opts.lessonId] = Math.max(s.done[opts.lessonId] || 0, opts.stars || 1);
  if (opts.countsForStreak) { const b = bumpStreak(s); s = b.s; r.earnedFreeze = b.earnedFreeze; }
  if (opts.sticker === 'always' || (opts.sticker === 'chance' && Math.random() < 0.4)) {
    r.sticker = newSticker(s); s.stickers[r.sticker.id] = (s.stickers[r.sticker.id] || 0) + 1;
  }
  const after = levelOf(s.xp);
  if (after > before) {
    r.levelUp = after;
    r.outfit = newOutfit(s);
    if (r.outfit) s.outfits[r.outfit.who].push(r.outfit.id);
    if (s.freezes < MAX_FREEZES) { s.freezes++; r.earnedFreeze = true; }
  }
  if (opts.surpriseChance && Math.random() < opts.surpriseChance) r.surprise = true;
  return { s, r };
}
