import { useState } from 'react';
import { Sheet, Seg } from './ui.jsx';
import { REFLUX_SYMPTOMS } from '../lib/logic.js';
import { saveReflux, deleteReflux, toast } from '../lib/store.js';
import { toLocalInput, fmtDateTime } from '../lib/format.js';

export default function RefluxSheet({ entry, onClose }) {
  const [when, setWhen] = useState(entry ? toLocalInput(entry.at) : null);
  const [severity, setSeverity] = useState(entry?.severity || 'mild');
  const [symptoms, setSymptoms] = useState(entry?.symptoms || []);
  const [notes, setNotes] = useState(entry?.notes || '');
  const toggle = k => setSymptoms(x => (x.includes(k) ? x.filter(y => y !== k) : [...x, k]));
  function save() {
    saveReflux({ ...(entry ? { id: entry.id, created_by: entry.created_by } : {}), at: when ? new Date(when).toISOString() : (entry?.at || new Date().toISOString()), severity, symptoms, notes: notes.trim() || null });
    toast(entry ? 'Updated' : 'Reflux episode logged');
    onClose();
  }
  return (
    <Sheet title={entry ? 'Edit reflux episode' : 'Log reflux'} onClose={onClose}
      footer={<>
        {entry && <button className="btn ghost danger" onClick={() => { if (confirm('Delete this episode?')) { deleteReflux(entry); onClose(); } }}>Delete</button>}
        <button className="btn reflux big grow" onClick={save}>Save</button>
      </>}>
      <p className="hint">Log episodes even on days without solids. That baseline is what lets you tell reflux apart from a food reaction.</p>
      <div className="section-label">What happened?</div>
      <div className="reaction-grid three">
        {REFLUX_SYMPTOMS.map(r => (
          <button key={r.k} className={'reaction' + (symptoms.includes(r.k) ? ' on' : '')} onClick={() => toggle(r.k)} aria-pressed={symptoms.includes(r.k)}>
            <span className="r-emoji">{r.e}</span><span>{r.l}</span>
          </button>
        ))}
      </div>
      <div className="section-label">How bad?</div>
      <Seg options={[{ v: 'mild', l: 'Mild' }, { v: 'moderate', l: 'Moderate' }, { v: 'severe', l: 'Severe' }]} value={severity} onChange={setSeverity} />
      <div className="section-label">When</div>
      {when === null
        ? <button className="btn ghost" onClick={() => setWhen(toLocalInput(entry?.at || new Date()))}>🕒 {entry ? fmtDateTime(entry.at) : 'Now'} · change</button>
        : <input type="datetime-local" value={when} onChange={e => setWhen(e.target.value)} />}
      <div className="section-label">Notes</div>
      <textarea rows={2} value={notes} onChange={e => setNotes(e.target.value)} placeholder="e.g. 40 min after milk feed, settled upright" />
    </Sheet>
  );
}
