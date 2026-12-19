import { useState } from 'react';
import { Sheet, StatusPill, Dots, Trend, Photo, Field, Seg } from './ui.jsx';
import { REACTION, STATUS, foodStats, groupLogs, refluxAfter, isConcern } from '../lib/logic.js';
import { CATEGORIES, nlName } from '../data/library.js';
import { useStore, updateFood, saveFood, toast } from '../lib/store.js';
import { fmtDateTime, fmtDay } from '../lib/format.js';

export default function FoodDetail({ foodId, onClose, onLog, onEditLog, startEditing }) {
  const s = useStore();
  const food = s.foods.find(f => f.id === foodId);
  const [editing, setEditing] = useState(!!startEditing || !food);
  if (editing) return <FoodForm food={food} onClose={() => (food ? setEditing(false) : onClose())} onDone={onClose} />;
  if (!food) return null;

  const logs = groupLogs(s.logs)[food.id] || [];
  const st = foodStats(food, logs);
  const rf = refluxAfter(logs, s.reflux);
  const concernLogs = logs.filter(l => isConcern(l, food));

  function setStatus(v) {
    if (v === 'auto') updateFood(food.id, { status_override: null, override_at: null });
    else updateFood(food.id, { status_override: v, override_at: new Date().toISOString() });
  }

  async function shareSummary() {
    const lines = [
      `${food.name}${nlName(food) ? ` (${nlName(food)})` : ''}: ${st.tries} tries, status: ${STATUS[st.status].l}`,
      ...logs.map(l => `• ${fmtDateTime(l.fed_at)}: ${l.spoons ?? '?'} spoons, ${(l.reactions || []).map(k => REACTION[k]?.l).join(', ') || 'no reaction noted'}${l.cause !== 'unsure' && l.reactions?.some(k => REACTION[k]?.concern) ? ` (we think: ${l.cause})` : ''}${l.notes ? `. ${l.notes}` : ''}`),
      rf.of ? `Reflux episode within 2 h after ${rf.hit} of ${rf.of} feeds.` : ''
    ].filter(Boolean).join('\n');
    try {
      if (navigator.share) await navigator.share({ title: food.name, text: lines });
      else { await navigator.clipboard.writeText(lines); toast('Summary copied'); }
    } catch { /* cancelled */ }
  }

  return (
    <Sheet title={`${food.emoji || ''} ${food.name}`} onClose={onClose}
      footer={<button className="btn primary big grow" onClick={() => onLog(food.id)}>＋ Log {food.name}</button>}>
      <div className="detail-top">
        {nlName(food) && <div className="nl-big">🇳🇱 {nlName(food)}</div>}
        <StatusPill status={st.status} />
        {food.status_override && <small className="muted"> set by you</small>}
      </div>

      {st.status === 'reacted' && (
        <div className="alert red">
          <b>Pause this food and ask your GP or consultatiebureau before offering it again.</b>
          <div>{concernLogs.length} possible reaction{concernLogs.length > 1 ? 's' : ''} logged. Use “Share summary” to send them the details.</div>
        </div>
      )}

      <div className="stat-row">
        <div className="stat"><b>{st.tries}</b><small>tries</small></div>
        <div className="stat"><b>{logs.reduce((a, l) => a + (Number(l.spoons) || 0), 0)}</b><small>spoons total</small></div>
        <div className="stat"><b>{st.lastAt ? fmtDay(st.lastAt) : '–'}</b><small>last given</small></div>
      </div>
      {st.scores.length > 0 && <div className="trend-row"><Dots scores={st.scores} /> <Trend trend={st.trend} /></div>}
      {st.status === 'trying' && st.lastScore !== null && st.lastScore <= 0 && (
        <p className="nudge-text">Not a fan yet, and that's completely normal. Babies often need many tries before a new taste clicks. Keep offering it calmly. 💪</p>
      )}
      {rf.of > 0 && (
        <p className="hint">🌙 Reflux episode within 2 h after <b>{rf.hit} of {rf.of}</b> feeds of this food. Compare with other foods on the History tab. With so few tries this is only a hint, not proof.</p>
      )}
      {food.tip && <p className="tip">💡 {food.tip}</p>}

      <div className="section-label">Status</div>
      <Seg small value={food.status_override || 'auto'} onChange={setStatus}
        options={[{ v: 'auto', l: 'Auto' }, { v: 'trying', l: 'Trying' }, { v: 'accepted', l: 'Accepted' }, { v: 'reacted', l: 'Reacted' }]} />
      <p className="hint">Auto: accepted after two good tries in a row, reacted after a rash, tummy upset or vomiting not put down to reflux. After the doctor gives the OK, set Trying or Accepted. A new reaction will flag it again.</p>

      <div className="section-label">History</div>
      {!logs.length && <p className="muted">Not tried yet.</p>}
      <ul className="log-list">
        {[...logs].reverse().map(l => (
          <li key={l.id} onClick={() => onEditLog(l)}>
            <div className="log-line">
              <span>{(l.reactions || []).map(k => REACTION[k]?.e).join(' ') || '·'}</span>
              <span className="grow">{fmtDateTime(l.fed_at)}<small> · {l.spoons ?? '?'} sp · {l.fed_by}</small></span>
              {l.cause === 'reflux' && <span className="tag">reflux</span>}
            </div>
            {l.notes && <div className="log-note">{l.notes}</div>}
            {l.photo_path && <Photo path={l.photo_path} className="photo thumb" />}
          </li>
        ))}
      </ul>

      <div className="btn-row">
        <button className="btn ghost" onClick={shareSummary}>📤 Share summary</button>
        <button className="btn ghost" onClick={() => setEditing(true)}>✏️ Edit food</button>
      </div>
    </Sheet>
  );
}

export function FoodForm({ food, onClose, onDone }) {
  const s = useStore();
  const [v, setV] = useState(food ? { ...food, name_nl: nlName(food) } : { name: '', name_nl: '', emoji: '', category: 'veg', min_months: 4, weekly: false, tip: '' });
  const up = (k, x) => setV(o => ({ ...o, [k]: x }));
  function save() {
    if (!v.name.trim()) return;
    const max = Math.max(0, ...s.foods.map(f => f.sort_order));
    saveFood({ ...v, name: v.name.trim(), name_nl: (v.name_nl || '').trim() || null, min_months: Number(v.min_months) || 0, sort_order: food ? v.sort_order : max + 10 });
    toast(food ? 'Food updated' : `${v.name} added to the end of the list`);
    onDone();
  }
  return (
    <Sheet title={food ? `Edit ${food.name}` : 'Add a food'} onClose={onClose}
      footer={<>
        {food && <button className="btn ghost danger" onClick={() => { updateFood(food.id, { archived: !food.archived }); toast(food.archived ? 'Back in the library' : 'Hidden from the library'); onDone(); }}>{food.archived ? 'Unhide' : 'Hide'}</button>}
        <button className="btn primary big grow" onClick={save} disabled={!v.name.trim()}>Save</button>
      </>}>
      <div className="row2">
        <Field label="Name"><input value={v.name} onChange={e => up('name', e.target.value)} placeholder="e.g. Spinach" /></Field>
        <Field label="Emoji"><input value={v.emoji || ''} onChange={e => up('emoji', e.target.value)} placeholder="🥬" maxLength={4} style={{ width: '4.5em' }} /></Field>
      </div>
      <Field label="Dutch name" hint="Handy for shopping and the consultatiebureau"><input value={v.name_nl || ''} onChange={e => up('name_nl', e.target.value)} placeholder="e.g. spinazie" /></Field>
      <Field label="Category">
        <select value={v.category} onChange={e => up('category', e.target.value)}>
          {Object.entries(CATEGORIES).map(([k, c]) => <option key={k} value={k}>{c.emoji} {c.label}</option>)}
        </select>
      </Field>
      <Field label="Suggest from age (months)" hint="“What to try next” won't suggest it before this age.">
        <input type="number" min={0} max={24} value={v.min_months} onChange={e => up('min_months', e.target.value)} />
      </Field>
      <label className="check"><input type="checkbox" checked={!!v.weekly} onChange={e => up('weekly', e.target.checked)} /> Keep giving weekly (allergen check)</label>
      <Field label="Preparation tip"><textarea rows={2} value={v.tip || ''} onChange={e => up('tip', e.target.value)} /></Field>
    </Sheet>
  );
}
