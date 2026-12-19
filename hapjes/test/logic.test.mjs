import test from 'node:test';
import assert from 'node:assert/strict';
import { foodStats, suggest, allStats, nudges, allergenWeeks, weekStart, ageMonths, formatAge, refluxAfter } from '../src/lib/logic.js';
import { STARTER_LIBRARY } from '../src/data/library.js';

const birth = '2026-09-15';
const foods = STARTER_LIBRARY.map((f, i) => ({ ...f, id: 'f' + i }));
const log = (food_id, fed_at, reactions = ['neutral'], extra = {}) => ({ id: Math.random() + '', food_id, fed_at, reactions, cause: 'unsure', ...extra });

test('status: new → trying → accepted', () => {
  assert.equal(foodStats(foods[0], []).status, 'new');
  assert.equal(foodStats(foods[0], [log('f0', '2027-01-15', ['spat'])]).status, 'trying');
  assert.equal(foodStats(foods[0], [log('f0', '2027-01-15', ['spat']), log('f0', '2027-01-16', ['neutral']), log('f0', '2027-01-17', ['loved'])]).status, 'accepted');
});

test('status: rash → reacted, but not when put down to reflux', () => {
  assert.equal(foodStats(foods[0], [log('f0', '2027-01-15', ['loved', 'rash'])]).status, 'reacted');
  assert.equal(foodStats(foods[0], [log('f0', '2027-01-15', ['vomit'], { cause: 'reflux' })]).status, 'trying');
});

test('mild mouth redness: not a reaction for veg, but pauses peanut/egg (even if put down to reflux)', () => {
  const pb = foods.find(f => f.name === 'Peanut butter');
  assert.equal(foodStats(foods[0], [log('f0', '2027-01-15', ['neutral', 'mouth'])]).status, 'trying');
  assert.equal(foodStats(pb, [log(pb.id, '2027-01-15', ['neutral', 'mouth'])]).status, 'reacted');
  assert.equal(foodStats(pb, [log(pb.id, '2027-01-15', ['vomit'], { cause: 'reflux' })]).status, 'reacted');
});

test('status: doctor-cleared override holds until a new reaction', () => {
  const f = { ...foods[0], status_override: 'trying', override_at: '2027-01-20' };
  const l = [log('f0', '2027-01-15', ['rash'])];
  assert.equal(foodStats(f, l).status, 'trying');
  assert.equal(foodStats(f, [...l, log('f0', '2027-01-22', ['rash'])]).status, 'reacted');
});

test('trend goes up as she warms to it', () => {
  const l = ['spat', 'spat', 'face', 'neutral', 'loved', 'loved'].map((r, i) => log('f0', `2027-01-${10 + i}`, [r]));
  assert.equal(foodStats(foods[0], l).trend, 'up');
});

test('suggest: starts with broccoli; sticks with a new food for 3 days', () => {
  let s = suggest({ foods, stats: allStats(foods, []), birthDate: birth, now: new Date('2027-01-15T12:00') });
  assert.equal(s.next.name, 'Broccoli');
  const logs = [log('f0', '2027-01-15T11:00')];
  s = suggest({ foods, stats: allStats(foods, logs), birthDate: birth, now: new Date('2027-01-16T12:00') });
  assert.equal(s.continueWith.name, 'Broccoli');
  assert.equal(s.continueDay, 2);
  assert.equal(s.next.name, 'Cauliflower');
  s = suggest({ foods, stats: allStats(foods, logs), birthDate: birth, now: new Date('2027-01-19T12:00') });
  assert.equal(s.continueWith, null);
});

test('suggest: no grains at 4 months; allergens jump ahead after 6 veg/fruit', () => {
  const vf = foods.filter(f => f.category === 'veg' || f.category === 'fruit').slice(0, 6);
  const logs = vf.map((f, i) => log(f.id, `2027-01-${10 + i}`));
  const s = suggest({ foods, stats: allStats(foods, logs), birthDate: birth, now: new Date('2027-02-10') });
  assert.equal(s.next.name, 'Peanut butter');
  assert.equal(s.upcoming[0].name, 'Egg (fully cooked)');
  const all = foods.filter(f => !f.weekly && f.min_months === 4);
  const s2 = suggest({ foods, stats: allStats(foods, all.map((f, i) => log(f.id, '2027-01-01'))), birthDate: birth, settings: { allergenAfter: 99 }, now: new Date('2027-02-10') });
  assert.equal(s2.next, null, 'grains wait until 6 months');
  assert.equal(s.allergenDue.toISOString().slice(0, 10), '2027-05-15');
});

test('nudges: rejected food not offered for 2+ days', () => {
  const logs = [log('f0', '2027-01-15', ['spat'])];
  assert.equal(nudges({ foods, stats: allStats(foods, logs), now: new Date('2027-01-16') }).length, 0);
  assert.equal(nudges({ foods, stats: allStats(foods, logs), now: new Date('2027-01-18') })[0].name, 'Broccoli');
});

test('allergen weeks: flags a missed week', () => {
  const pb = foods.find(f => f.name === 'Peanut butter');
  const logs = [log(pb.id, '2027-03-01T10:00'), log(pb.id, '2027-03-17T10:00')]; // Mon wk1, Wed wk3
  const [w] = allergenWeeks({ foods, logs, birthDate: birth, now: new Date('2027-03-24T10:00') });
  assert.deepEqual(w.weeks.map(x => x.count), [0, 1, 0, 1]);
  assert.equal(w.doneThisWeek, false);
  assert.equal(w.missedLastWeek, false);
  const [w2] = allergenWeeks({ foods, logs: logs.slice(0, 1), birthDate: birth, now: new Date('2027-03-10') });
  assert.equal(w2.missedLastWeek, false);
  const [w3] = allergenWeeks({ foods, logs: logs.slice(0, 1), birthDate: birth, now: new Date('2027-03-16') });
  assert.equal(w3.missedLastWeek, true);
});

test('dates', () => {
  assert.equal(weekStart(new Date('2027-03-21T15:00')).getDate(), 15); // Sunday → Monday 15th
  assert.equal(ageMonths(birth, new Date('2027-01-14')), 3);
  assert.equal(ageMonths(birth, new Date('2027-01-15')), 4);
  assert.equal(formatAge(birth, new Date('2027-01-18T12:00')), '4 mo 3 d');
});

test('reflux within 2h after a feed', () => {
  const l = [log('f0', '2027-01-15T10:00'), log('f0', '2027-01-16T10:00')];
  assert.deepEqual(refluxAfter(l, [{ at: '2027-01-15T11:30' }, { at: '2027-01-16T13:00' }]), { hit: 1, of: 2 });
});
