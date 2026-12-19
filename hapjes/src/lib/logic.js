// Pure logic: statuses, trends, suggestions, allergen weeks. No React, no network: unit-tested.

export const REACTIONS = [
  { k: 'loved',   e: '😍', l: 'Loved it',    score: 2 },
  { k: 'neutral', e: '😐', l: 'Neutral',     score: 1 },
  { k: 'face',    e: '😖', l: 'Made a face', score: 0 },
  { k: 'spat',    e: '😝', l: 'Spat out',    score: -1 },
  { k: 'gagged',  e: '😵', l: 'Gagged',      score: 0 },
  { k: 'mouth',   e: '👄', l: 'Red round mouth', mild: true },
  { k: 'rash',    e: '🔴', l: 'Rash / hives', concern: true },
  { k: 'tummy',   e: '😣', l: 'Tummy upset', concern: true },
  { k: 'vomit',   e: '🤮', l: 'Vomiting',    concern: true },
  { k: 'other',   e: '✏️', l: 'Other' }
];
export const REACTION = Object.fromEntries(REACTIONS.map(r => [r.k, r]));

export const REFLUX_SYMPTOMS = [
  { k: 'spitup', e: '💧', l: 'Spit-up' },
  { k: 'arching', e: '🌙', l: 'Arching' },
  { k: 'crying', e: '😭', l: 'Crying / fussing' },
  { k: 'cough', e: '😮‍💨', l: 'Coughing / hiccups' },
  { k: 'vomit', e: '🤮', l: 'Vomited' },
  { k: 'refused', e: '🙅', l: 'Refused milk' }
];

export const STATUS = {
  new:      { l: 'Not tried yet', e: '⚪', cls: 'st-new' },
  trying:   { l: 'Trying',        e: '🟡', cls: 'st-trying' },
  accepted: { l: 'Accepted',      e: '🟢', cls: 'st-accepted' },
  reacted:  { l: 'Reacted: pause & ask doctor', short: 'Reacted', e: '🔴', cls: 'st-reacted' }
};

const DAY = 86400000;
const t = d => (d instanceof Date ? d.getTime() : new Date(d).getTime());

/** Acceptance score of one log (average of the taste reactions), or null if none was ticked. */
export function scoreOf(log) {
  const s = (log.reactions || []).map(k => REACTION[k]?.score).filter(v => typeof v === 'number');
  return s.length ? s.reduce((a, b) => a + b, 0) / s.length : null;
}

/**
 * Does this log count as a possible food reaction (→ status "reacted")?
 * - Normal foods: rash, tummy upset or vomiting, unless you put it down to reflux.
 *   Mild redness round the mouth alone doesn't count (often skin irritation).
 * - Peanut, egg and other weekly allergens: ANY reaction counts, even mild, even if you suspect
 *   reflux: pause the food until you've spoken to the doctor.
 */
export function isConcern(log, food) {
  const r = log.reactions || [];
  if (food?.weekly) return r.some(k => REACTION[k]?.concern || REACTION[k]?.mild);
  return r.some(k => REACTION[k]?.concern) && log.cause !== 'reflux';
}

export function groupLogs(logs) {
  const by = {};
  for (const l of logs) (by[l.food_id] ||= []).push(l);
  for (const k in by) by[k].sort((a, b) => t(a.fed_at) - t(b.fed_at));
  return by;
}

/** Everything the UI needs to know about one food. `logs` = this food's logs, oldest first. */
export function foodStats(food, logs = []) {
  const tries = logs.length;
  const scores = logs.map(scoreOf).filter(s => s !== null);
  const avg = a => a.reduce((x, y) => x + y, 0) / a.length;
  let trend = null;
  if (scores.length >= 4) {
    const recent = scores.slice(-3), before = scores.slice(-6, -3);
    const d = avg(recent) - avg(before);
    trend = d > 0.4 ? 'up' : d < -0.4 ? 'down' : 'flat';
  }
  const overrideAt = food.override_at ? t(food.override_at) : 0;
  const concerns = logs.filter(l => isConcern(l, food));
  const newConcern = concerns.some(l => t(l.fed_at) > overrideAt);
  const lastTwo = scores.slice(-2);
  const autoAccepted = lastTwo.length === 2 && lastTwo.every(s => s >= 1);

  let status;
  if (newConcern) status = 'reacted';
  else if (food.status_override) status = food.status_override;
  else if (!tries) status = 'new';
  else status = autoAccepted ? 'accepted' : 'trying';

  return {
    tries, scores, trend, status,
    concerns: concerns.length,
    firstAt: tries ? t(logs[0].fed_at) : null,
    lastAt: tries ? t(logs[tries - 1].fed_at) : null,
    lastScore: scores.length ? scores[scores.length - 1] : null
  };
}

export function allStats(foods, logs) {
  const by = groupLogs(logs);
  return Object.fromEntries(foods.map(f => [f.id, foodStats(f, by[f.id])]));
}

// ── Age ──────────────────────────────────────────────────────────────────

export function ageMonths(birth, at = new Date()) {
  const b = new Date(birth), a = new Date(at);
  let m = (a.getFullYear() - b.getFullYear()) * 12 + (a.getMonth() - b.getMonth());
  if (a.getDate() < b.getDate()) m--;
  return m;
}
export function addMonths(date, n) {
  const d = new Date(date); const day = d.getDate();
  d.setMonth(d.getMonth() + n);
  if (d.getDate() < day) d.setDate(0);
  return d;
}
export function formatAge(birth, at = new Date()) {
  const m = ageMonths(birth, at);
  if (m < 0) return 'not born yet';
  const days = Math.floor((t(at) - addMonths(birth, m).getTime()) / DAY);
  return `${m} mo${days ? ` ${days} d` : ''}`;
}

// ── What to try next ─────────────────────────────────────────────────────

export const DEFAULT_SETTINGS = {
  newFoodGapDays: 3,   // days to stick with a new food before the next new one
  allergenAfter: 6,    // veg/fruit tried before peanut & egg are suggested
  gpPhone: '',
  extraFeeders: []
};

/**
 * Returns { continueWith, next, upcoming, allergenDue }.
 * - continueWith: a food introduced in the last `newFoodGapDays` days: keep offering it before a new one.
 * - next: the first untried food in list order that suits her age (allergens jump ahead once she's ready).
 */
export function suggest({ foods, stats, birthDate, settings = {}, now = new Date() }) {
  const s = { ...DEFAULT_SETTINGS, ...settings };
  const age = ageMonths(birthDate, now);
  const active = foods.filter(f => !f.archived).sort((a, b) => a.sort_order - b.sort_order);
  const vegFruitTried = active.filter(f => (f.category === 'veg' || f.category === 'fruit') && stats[f.id]?.tries).length;
  const allergenReady = vegFruitTried >= s.allergenAfter;
  const eightMonths = addMonths(birthDate, 8);

  const recent = active
    .filter(f => stats[f.id]?.firstAt && t(now) - stats[f.id].firstAt < s.newFoodGapDays * DAY && stats[f.id].status !== 'reacted')
    .sort((a, b) => stats[b.id].firstAt - stats[a.id].firstAt)[0] || null;

  const untried = active.filter(f => stats[f.id]?.status === 'new' && !stats[f.id]?.tries);
  const ageOk = f => age >= (f.min_months ?? 4);
  const allergens = untried.filter(f => f.weekly && ageOk(f));
  const regular = untried.filter(f => !f.weekly && ageOk(f));
  const queue = allergenReady ? [...allergens, ...regular] : regular;

  return {
    continueWith: recent,
    continueDay: recent ? Math.floor((t(now) - stats[recent.id].firstAt) / DAY) + 1 : 0,
    next: queue[0] || null,
    upcoming: queue.slice(1, 4),
    allergenReady,
    vegFruitTried,
    allergenDue: active.filter(f => f.weekly && !stats[f.id]?.tries).length ? eightMonths : null,
    allergensLeft: allergenReady ? 0 : s.allergenAfter - vegFruitTried
  };
}

/** Foods she rejected recently that deserve another go. */
export function nudges({ foods, stats, now = new Date(), minDays = 2 }) {
  return foods
    .filter(f => !f.archived)
    .filter(f => { const st = stats[f.id]; return st?.status === 'trying' && st.lastScore !== null && st.lastScore <= 0 && t(now) - st.lastAt >= minDays * DAY; })
    .sort((a, b) => stats[a.id].lastAt - stats[b.id].lastAt);
}

// ── Allergens: weekly check ──────────────────────────────────────────────

/** Monday 00:00 local time of the week containing d. */
export function weekStart(d) {
  const x = new Date(d); x.setHours(0, 0, 0, 0);
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return x;
}

/**
 * Week-by-week record for each weekly food (peanut, egg) from its first try,
 * up to now and no later than her first birthday. Newest week first.
 */
export function allergenWeeks({ foods, logs, birthDate, now = new Date(), maxWeeks = 8 }) {
  const by = groupLogs(logs);
  const firstBirthday = addMonths(birthDate, 12);
  const end = weekStart(t(now) < t(firstBirthday) ? now : firstBirthday);
  return foods.filter(f => f.weekly && !f.archived && by[f.id]?.length).map(f => {
    const times = by[f.id].map(l => t(l.fed_at));
    const first = weekStart(times[0]);
    const weeks = [];
    for (let w = new Date(end); w >= first && weeks.length < maxWeeks; w = new Date(w.getFullYear(), w.getMonth(), w.getDate() - 7)) {
      const next = new Date(w.getFullYear(), w.getMonth(), w.getDate() + 7).getTime();
      const count = times.filter(x => x >= w.getTime() && x < next).length;
      weeks.push({ start: new Date(w), count, current: w.getTime() === weekStart(now).getTime() });
    }
    const thisWeek = weeks[0]?.current ? weeks[0] : null;
    const lastWeek = weeks.find(w => !w.current);
    return { food: f, weeks, doneThisWeek: !!thisWeek?.count, missedLastWeek: lastWeek ? lastWeek.count === 0 : false, active: t(now) < t(firstBirthday) };
  });
}

// ── Reflux vs food ───────────────────────────────────────────────────────

/** How many of this food's feeds were followed by a logged reflux episode within `hours`. */
export function refluxAfter(foodLogs, reflux, hours = 2) {
  const w = hours * 3600000;
  const times = reflux.map(r => t(r.at));
  const hit = foodLogs.filter(l => times.some(x => x >= t(l.fed_at) && x - t(l.fed_at) <= w)).length;
  return { hit, of: foodLogs.length };
}
