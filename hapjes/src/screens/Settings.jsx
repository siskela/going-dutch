import { useState } from 'react';
import { Sheet, Field } from '../components/ui.jsx';
import { useStore, updateHousehold, updateSettings, settings, updateMyName, signOut, toast, isDemo, leaveDemo } from '../lib/store.js';
import { getConfig, makeJoinLink } from '../lib/backend.js';
import { toCsv, download } from '../lib/export.js';
import { THEMES, getTheme, setTheme } from '../lib/theme.js';
import { Seg } from '../components/ui.jsx';
import { myName } from '../components/LogSheet.jsx';

export default function Settings({ onClose }) {
  const s = useStore();
  const h = s.household;
  const st = settings();
  const [baby, setBaby] = useState({ baby_name: h.baby_name, birth_date: h.birth_date, start_date: h.start_date || '' });
  const [name, setName] = useState(myName(s));
  const [gp, setGp] = useState(st.gpPhone || '');
  const [extra, setExtra] = useState((st.extraFeeders || []).join(', '));
  const [gap, setGap] = useState(st.newFoodGapDays);
  const [after, setAfter] = useState(st.allergenAfter);

  async function save() {
    await updateHousehold({ ...baby, start_date: baby.start_date || null, settings: { ...st, gpPhone: gp.trim(), extraFeeders: extra.split(',').map(x => x.trim()).filter(Boolean), newFoodGapDays: Math.max(1, Number(gap) || 3), allergenAfter: Math.max(0, Number(after) || 0) } });
    if (name.trim() && name.trim() !== myName(s)) await updateMyName(name.trim());
    toast('Settings saved');
    onClose();
  }

  async function invite() {
    const link = makeJoinLink(getConfig(), h.invite_code);
    const text = `Join ${h.baby_name}'s food tracker: open this link on your phone, create an account and the invite code fills in automatically.\n${link}`;
    try { if (navigator.share) await navigator.share({ title: 'Eerste Hapjes', text }); else { await navigator.clipboard.writeText(link); toast('Invite link copied'); } } catch {}
  }

  const exportJson = () => download('hapjes-backup.json', 'application/json', JSON.stringify({ household: h, foods: s.foods, logs: s.logs, reflux: s.reflux, exported: new Date().toISOString() }, null, 2));
  const exportCsv = () => download('hapjes-log.csv', 'text/csv;charset=utf-8', toCsv(s));

  return (
    <Sheet title="Settings" onClose={onClose} footer={<button className="btn primary big grow" onClick={save}>Save</button>}>
      <div className="section-label">Appearance</div>
      <ThemePicker />
      <p className="hint">Auto follows your phone's dark mode. This setting is per phone.</p>

      <div className="section-label">Baby</div>
      <Field label="Name"><input value={baby.baby_name} onChange={e => setBaby({ ...baby, baby_name: e.target.value })} /></Field>
      <div className="row2">
        <Field label="Born"><input type="date" value={baby.birth_date} onChange={e => setBaby({ ...baby, birth_date: e.target.value })} /></Field>
        <Field label="Start solids"><input type="date" value={baby.start_date} onChange={e => setBaby({ ...baby, start_date: e.target.value })} /></Field>
      </div>

      <div className="section-label">People</div>
      <Field label="Your name (shown as “fed by”)"><input value={name} onChange={e => setName(e.target.value)} /></Field>
      <Field label="Other people who feed her" hint="Comma-separated, e.g. Oma, Opa, Daycare"><input value={extra} onChange={e => setExtra(e.target.value)} /></Field>
      <div className="members">{s.members.map(m => <span key={m.user_id} className="tag">👤 {m.display_name}</span>)}</div>
      {!isDemo() && <>
        <button className="btn ghost" onClick={invite}>💌 Invite your partner</button>
        <p className="hint">Invite code: <b className="mono">{h.invite_code}</b></p>
      </>}

      <div className="section-label">Safety</div>
      <Field label="GP (huisarts) phone number"><input type="tel" value={gp} onChange={e => setGp(e.target.value)} placeholder="020 123 4567" /></Field>

      <div className="section-label">Suggestions</div>
      <div className="row2">
        <Field label="Days per new food"><input type="number" min={1} max={14} value={gap} onChange={e => setGap(e.target.value)} /></Field>
        <Field label="Veg/fruit before peanut & egg"><input type="number" min={0} max={30} value={after} onChange={e => setAfter(e.target.value)} /></Field>
      </div>
      <p className="hint">“Days per new food” = how long the app keeps you on a new food before suggesting the next new one.</p>

      <div className="section-label">Your data</div>
      <div className="btn-row">
        <button className="btn ghost" onClick={exportCsv}>⬇️ CSV</button>
        <button className="btn ghost" onClick={exportJson}>⬇️ Backup</button>
      </div>
      <p className="hint">Signed in as {s.session?.user?.email}{isDemo() ? ' (demo: data stays on this phone only)' : ''}.</p>
      {isDemo()
        ? <button className="btn ghost danger" onClick={() => confirm('Delete demo data and set up the real, shared version?') && leaveDemo()}>Leave demo</button>
        : <button className="btn ghost danger" onClick={() => confirm('Sign out on this phone?') && signOut()}>Sign out</button>}
    </Sheet>
  );
}

function ThemePicker() {
  const [t, setT] = useState(getTheme());
  return <Seg value={t} onChange={v => { setTheme(v); setT(v); }} options={THEMES} />;
}
