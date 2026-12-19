import { useMemo, useRef, useState } from 'react';
import { Sheet, Seg, Stepper, Photo } from './ui.jsx';
import { REACTIONS, REACTION, STATUS } from '../lib/logic.js';
import { useStore, saveLog, deleteLog, uploadPhoto, toast, settings } from '../lib/store.js';
import { toLocalInput, fmtDateTime, compressImage } from '../lib/format.js';
import { RedFlags } from '../screens/Safety.jsx';
import { MILD_NOTE } from '../data/safety.js';
import { nlName } from '../data/library.js';

export function feederNames(s) {
  const names = s.members.map(m => m.display_name);
  return [...new Set([...names, ...(settings().extraFeeders || [])])];
}
export const myName = s => s.members.find(m => m.user_id === s.session?.user?.id)?.display_name || '';

export default function LogSheet({ foodId, log, onClose, stats, suggestion }) {
  const s = useStore();
  const editing = !!log;
  const [food, setFood] = useState(log?.food_id || foodId || suggestion?.id || null);
  const [picking, setPicking] = useState(!food);
  const [when, setWhen] = useState(log ? toLocalInput(log.fed_at) : null); // null = now
  const [spoons, setSpoons] = useState(log?.spoons ?? 3);
  const [fedBy, setFedBy] = useState(log?.fed_by || myName(s));
  const [reactions, setReactions] = useState(log?.reactions || []);
  const [cause, setCause] = useState(log?.cause || 'unsure');
  const [notes, setNotes] = useState(log?.notes || '');
  const [photo, setPhoto] = useState(null);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef();
  const photoUrl = useMemo(() => (photo ? URL.createObjectURL(photo) : null), [photo]);

  const f = s.foods.find(x => x.id === food);
  const concern = reactions.some(k => REACTION[k]?.concern);
  const mild = reactions.some(k => REACTION[k]?.mild);
  const toggle = k => setReactions(r => (r.includes(k) ? r.filter(x => x !== k) : [...r, k]));

  async function save() {
    if (!f) return;
    setBusy(true);
    let photo_path = log?.photo_path || null;
    if (photo) {
      try { photo_path = await uploadPhoto(await compressImage(photo)); }
      catch { toast('Photo not uploaded (offline?). The log is saved without it.', 'error'); }
    }
    saveLog({
      ...(log ? { id: log.id, created_by: log.created_by } : {}),
      food_id: f.id,
      fed_at: when ? new Date(when).toISOString() : (log?.fed_at || new Date().toISOString()),
      spoons, fed_by: fedBy, reactions, cause: concern && !f.weekly ? cause : 'unsure', notes: notes.trim() || null, photo_path
    });
    toast(editing ? 'Updated' : `Logged ${f.emoji || ''} ${f.name}`);
    onClose();
  }

  if (picking) return <FoodPicker onPick={id => { setFood(id); setPicking(false); }} onClose={onClose} stats={stats} suggestion={suggestion} />;

  return (
    <Sheet title={editing ? 'Edit feed' : 'Log a feed'} onClose={onClose}
      footer={<>
        {editing && <button className="btn ghost danger" onClick={() => { if (confirm('Delete this log?')) { deleteLog(log); onClose(); } }}>Delete</button>}
        <button className="btn primary big grow" disabled={!f || busy} onClick={save}>{busy ? 'Saving…' : editing ? 'Save changes' : 'Save'}</button>
      </>}>
      <button className="food-chosen" onClick={() => setPicking(true)}>
        <span className="food-emoji">{f?.emoji || '🍽️'}</span>
        <span className="grow"><b>{f?.name || 'Choose a food'}</b>{f && nlName(f) && <span className="nl"> · {nlName(f)}</span>}
          {f && stats?.[f.id] && <small>{stats[f.id].tries ? `Try #${stats[f.id].tries + (editing ? 0 : 1)} · ${STATUS[stats[f.id].status].l}` : 'First time! 🎉'}</small>}
        </span>
        <span className="muted">Change</span>
      </button>

      <div className="section-label">How did it go?</div>
      <div className="reaction-grid">
        {REACTIONS.map(r => (
          <button key={r.k} className={'reaction' + (reactions.includes(r.k) ? ' on' : '') + (r.concern ? ' concern' : '')} onClick={() => toggle(r.k)} aria-pressed={reactions.includes(r.k)}>
            <span className="r-emoji">{r.e}</span><span>{r.l}</span>
          </button>
        ))}
      </div>
      {reactions.includes('gagged') && <p className="hint">Gagging is a normal reflex while learning to eat and moves food forward. Choking is silent: no coughing or crying.</p>}

      {mild && !f?.weekly && <p className="hint">👄 {MILD_NOTE}</p>}
      {(concern || mild) && f?.weekly && (
        <div className="alert red small-alert">🥜 Any reaction to {f.name.toLowerCase()}, even a mild one: pause it until you've spoken to the doctor. Saving this marks it as “Reacted”, even if you think it's reflux.</div>
      )}

      {concern && !f?.weekly && (
        <div className="concern-box">
          <div className="section-label">What do you think caused it?</div>
          <Seg options={[{ v: 'food', l: '🍽️ The food' }, { v: 'reflux', l: '🌙 Reflux' }, { v: 'unsure', l: '🤷 Not sure' }]} value={cause} onChange={setCause} />
          <p className="hint">{cause === 'reflux' ? "Won't mark the food as a reaction. Add a note on why you think so." : 'This marks the food as "Reacted: pause & ask doctor" until you clear it.'}</p>
        </div>
      )}
      {(concern || mild) && (
        <details className="rf-details">
          <summary>🚨 When to call 112 or the GP</summary>
          <RedFlags compact />
        </details>
      )}

      <div className="row2">
        <div>
          <div className="section-label">Spoonfuls</div>
          <Stepper value={spoons} onChange={setSpoons} step={1} max={30} />
        </div>
        <div>
          <div className="section-label">Fed by</div>
          <Seg small options={feederNames(s)} value={fedBy} onChange={setFedBy} />
        </div>
      </div>

      <div className="section-label">When</div>
      {when === null
        ? <button className="btn ghost" onClick={() => setWhen(toLocalInput(log?.fed_at || new Date()))}>🕒 {editing ? fmtDateTime(log.fed_at) : 'Now'} · change</button>
        : <input type="datetime-local" value={when} onChange={e => setWhen(e.target.value)} max={toLocalInput(new Date(Date.now() + 3600000))} />}

      <div className="section-label">Notes</div>
      <textarea rows={2} value={notes} onChange={e => setNotes(e.target.value)} placeholder='e.g. "arched after, probably reflux, not the food"' />

      <div className="photo-row">
        <input ref={fileRef} type="file" accept="image/*" capture="environment" hidden onChange={e => setPhoto(e.target.files?.[0] || null)} />
        <button className="btn ghost" onClick={() => fileRef.current.click()}>📷 {photo ? 'Change photo' : log?.photo_path ? 'Replace photo' : 'Add photo'}</button>
        {photo && <img className="photo thumb" src={photoUrl} alt="" />}
        {!photo && log?.photo_path && <Photo path={log.photo_path} className="photo thumb" />}
      </div>
    </Sheet>
  );
}

function FoodPicker({ onPick, onClose, stats, suggestion }) {
  const s = useStore();
  const [q, setQ] = useState('');
  const list = useMemo(() => {
    const active = s.foods.filter(f => !f.archived);
    if (q) return active.filter(f => `${f.name} ${nlName(f) || ''}`.toLowerCase().includes(q.toLowerCase()));
    const recent = [...active].filter(f => stats?.[f.id]?.lastAt).sort((a, b) => stats[b.id].lastAt - stats[a.id].lastAt).slice(0, 6);
    return [...(suggestion ? [suggestion] : []), ...recent.filter(f => f.id !== suggestion?.id), ...active.filter(f => !recent.includes(f) && f.id !== suggestion?.id).sort((a, b) => a.sort_order - b.sort_order)];
  }, [s.foods, q, stats, suggestion]);
  return (
    <Sheet title="Which food?" onClose={onClose}>
      <input type="search" placeholder="Search foods…" value={q} onChange={e => setQ(e.target.value)} autoFocus={false} />
      <div className="pick-list">
        {list.map((f, i) => (
          <button key={f.id} className="pick" onClick={() => onPick(f.id)}>
            <span className="food-emoji">{f.emoji}</span>
            <span className="grow">{f.name}{nlName(f) && <span className="nl"> · {nlName(f)}</span>}{!q && i === 0 && suggestion?.id === f.id && <small className="tag">suggested</small>}</span>
            <small className="muted">{stats?.[f.id]?.tries ? `${stats[f.id].tries}×` : 'new'}</small>
          </button>
        ))}
        {!list.length && <p className="muted">No match. Add “{q}” in Foods → Add food.</p>}
      </div>
    </Sheet>
  );
}
