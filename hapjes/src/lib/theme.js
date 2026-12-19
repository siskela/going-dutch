// Light / dark / auto (follow the phone). Stored per device.
const KEY = 'hapjes-theme';
export const THEMES = [{ v: 'auto', l: '🌗 Auto' }, { v: 'light', l: '☀️ Light' }, { v: 'dark', l: '🌙 Dark' }];
export const getTheme = () => localStorage.getItem(KEY) || 'auto';
const mq = matchMedia('(prefers-color-scheme: dark)');
function apply() {
  const t = getTheme();
  const dark = t === 'dark' || (t === 'auto' && mq.matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', dark ? '#1c1a17' : '#2f8f6f');
}
export function setTheme(t) { localStorage.setItem(KEY, t); apply(); }
mq.addEventListener?.('change', apply);
apply();
