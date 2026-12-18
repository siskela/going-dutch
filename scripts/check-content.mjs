// Validates the lesson JSON files. Run: npm run check
import fs from 'fs';
const dir = new URL('../src/data/units/', import.meta.url);
const chars = JSON.parse(fs.readFileSync(new URL('../src/data/characters.json', import.meta.url)));
const TYPES = { tip: ['title', 'text'], listen: ['nl', 'en', 'wrong'], fast: ['who', 'nl', 'en', 'question', 'answer', 'wrong'], dialogue: ['who', 'line', 'lineEn', 'options'],
  speak: ['nl', 'en'], tiles: ['nl', 'en'], type: ['nl', 'en'], write: ['who', 'message', 'messageEn', 'task', 'answers'], match: ['pairs'] };
let errors = 0, lessons = 0, exercises = 0; const ids = new Set();
const err = (where, msg) => { errors++; console.error(`✗ ${where}: ${msg}`); };
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.json'))) {
  let u; try { u = JSON.parse(fs.readFileSync(new URL(f, dir))); } catch (e) { err(f, 'not valid JSON: ' + e.message); continue; }
  for (const k of ['id', 'order', 'title', 'titleNl', 'place', 'vocab', 'lessons']) if (u[k] == null) err(f, `missing "${k}"`);
  for (const l of u.lessons || []) {
    lessons++;
    if (ids.has(l.id)) err(f, `duplicate lesson id "${l.id}"`); ids.add(l.id);
    (l.exercises || []).forEach((e, i) => {
      exercises++; const w = `${f} › ${l.id} › #${i + 1} (${e.type})`;
      if (!TYPES[e.type]) return err(w, 'unknown type');
      for (const k of TYPES[e.type]) if (e[k] == null) err(w, `missing "${k}"`);
      if (e.who && !chars[e.who]) err(w, `unknown character "${e.who}"`);
      if (e.type === 'dialogue' && !e.options.some(o => o.ok)) err(w, 'needs at least one option with "ok": true');
      if (e.type === 'match' && e.pairs.length < 3) err(w, 'needs at least 3 pairs');
    });
  }
}
console.log(errors ? `\n${errors} problem(s) found.` : `✓ Content OK: ${ids.size} lessons, ${exercises} exercises.`);
process.exit(errors ? 1 : 0);
