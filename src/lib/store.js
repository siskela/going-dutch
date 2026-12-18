import { useSyncExternalStore } from 'react';
import { DEFAULT_PROFILE } from './tokens.js';

const KEY = 'going-dutch-v1';
export const INITIAL = {
  v: 1, onboarded: false, profile: { ...DEFAULT_PROFILE },
  xp: 0, day: '', dayXp: 0, streak: 0, best: 0, lastDay: '', freezes: 1,
  done: {}, mistakes: {}, stickers: {}, outfits: { baby: ['muts'], dog: ['sjaal'] }, wear: { baby: 'muts', dog: 'sjaal' },
  missions: {}, sound: true, quickBest: 0, dailyGoal: 50
};

let state = INITIAL;
try { const raw = localStorage.getItem(KEY); if (raw) { const p = JSON.parse(raw); state = { ...INITIAL, ...p, profile: { ...DEFAULT_PROFILE, ...p.profile } }; } } catch {}
const subs = new Set();
export const getState = () => state;
export function setState(fn) {
  state = typeof fn === 'function' ? fn(state) : { ...state, ...fn };
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {}
  subs.forEach(f => f());
}
export function resetAll() { setState({ ...INITIAL, profile: state.profile, onboarded: true }); }
export const useStore = () => useSyncExternalStore(f => { subs.add(f); return () => subs.delete(f); }, getState);
