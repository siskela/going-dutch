// Loads all lesson content from src/data. Drop a new unit file in src/data/units/ and it appears automatically.
import characters from '../data/characters.json';
import places from '../data/places.json';
import missions from '../data/missions.json';
import rewards from '../data/rewards.json';

const mods = import.meta.glob('../data/units/*.json', { eager: true });
export const UNITS = Object.values(mods).map(m => m.default || m).sort((a, b) => a.order - b.order);
export const LESSONS = UNITS.flatMap(u => u.lessons.map((l, i) => ({ ...l, unitId: u.id, index: i })));
export const LESSON = Object.fromEntries(LESSONS.map(l => [l.id, l]));
export const UNIT = Object.fromEntries(UNITS.map(u => [u.id, u]));
export const CHARACTERS = characters;
export const COMING_SOON = places.comingSoon || [];
export const MISSIONS = missions;
export const REWARDS = rewards;

// Unlock rules: unit 1 is open; each next unit opens once 3 lessons of the previous unit are done.
// Inside a unit, each lesson opens when the previous one is done.
export const UNLOCK_AFTER = 3;
export function unitUnlocked(u, done) {
  const i = UNITS.indexOf(u);
  if (i <= 0) return true;
  const prev = UNITS[i - 1];
  return prev.lessons.filter(l => done[l.id]).length >= Math.min(UNLOCK_AFTER, prev.lessons.length);
}
export function lessonUnlocked(l, done) {
  const u = UNIT[l.unitId];
  if (!unitUnlocked(u, done)) return false;
  return l.index === 0 || !!done[u.lessons[l.index - 1].id];
}
export function nextLesson(done) {
  return LESSONS.find(l => lessonUnlocked(l, done) && !done[l.id]) || null;
}
