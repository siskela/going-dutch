import { REACTION, REFLUX_SYMPTOMS } from './logic.js';
import { nlName } from '../data/library.js';

const SYM = Object.fromEntries(REFLUX_SYMPTOMS.map(r => [r.k, r.l]));

export function download(name, type, body) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([body], { type }));
  a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

/** CSV of feeds + reflux episodes, oldest first. Opens straight in Excel / Numbers / Google Sheets. */
export function toCsv({ foods, logs, reflux }) {
  const food = id => foods.find(f => f.id === id);
  const q = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const local = d => { const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')} ${String(x.getHours()).padStart(2, '0')}:${String(x.getMinutes()).padStart(2, '0')}`; };
  const rows = [
    ...logs.map(l => [l.fed_at, 'feed', food(l.food_id)?.name, nlName(food(l.food_id)), l.spoons, l.fed_by, (l.reactions || []).map(k => REACTION[k]?.l).join('; '), (l.reactions || []).some(k => REACTION[k]?.concern) ? l.cause : '', '', l.notes]),
    ...reflux.map(r => [r.at, 'reflux', '', '', '', '', (r.symptoms || []).map(k => SYM[k] || k).join('; '), '', r.severity, r.notes])
  ].sort((a, b) => new Date(a[0]) - new Date(b[0])).map(r => [local(r[0]), ...r.slice(1)]);
  const head = ['date_time', 'type', 'food', 'food_nl', 'spoons', 'fed_by', 'reactions_or_symptoms', 'suspected_cause', 'reflux_severity', 'notes'];
  return '\ufeff' + [head, ...rows].map(r => r.map(q).join(',')).join('\r\n'); // BOM so Excel reads emoji/accents
}
