import { useState } from 'react';
import { backend, startDemo, createHousehold, joinHousehold, boot, useStore, signOut } from '../lib/store.js';
import { saveConfig } from '../lib/backend.js';
import { Field } from '../components/ui.jsx';

const Wrap = ({ children }) => <div className="setup"><div className="setup-logo">🥄</div><h1>Eerste Hapjes</h1>{children}</div>;

export function ConfigScreen() {
  const [url, setUrl] = useState('');
  const [key, setKey] = useState('');
  const go = () => { saveConfig({ url: url.trim(), key: key.trim() }); boot(); };
  return (
    <Wrap>
      <p>Connect to your Supabase project. You do this once per phone. Or open the invite link your partner sent you, which fills it in for you.</p>
      <Field label="Project URL"><input value={url} onChange={e => setUrl(e.target.value)} placeholder="https://abcd1234.supabase.co" inputMode="url" autoCapitalize="off" /></Field>
      <Field label="Publishable (anon) key"><input value={key} onChange={e => setKey(e.target.value)} placeholder="sb_publishable_… or eyJ…" autoCapitalize="off" /></Field>
      <button className="btn primary big" disabled={!/^https:\/\/.+/.test(url.trim()) || key.trim().length < 20} onClick={go}>Connect</button>
      <div className="or">or</div>
      <button className="btn ghost big" onClick={startDemo}>Try it first (demo, this phone only)</button>
    </Wrap>
  );
}

export function AuthScreen({ join }) {
  const s = useStore();
  const [mode, setMode] = useState(join ? 'up' : 'in');
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [msg, setMsg] = useState(s.error || '');
  const [busy, setBusy] = useState(false);
  async function go() {
    setBusy(true); setMsg('');
    try {
      if (mode === 'in') await backend.signIn(email.trim(), pw);
      else if (mode === 'up') {
        const r = await backend.signUp(email.trim(), pw);
        if (!r?.session) setMsg('Check your email and tap the confirmation link, then come back here and sign in.');
        setMode('in');
      } else { await backend.resetPassword(email.trim()); setMsg('Password reset email sent.'); setMode('in'); }
    } catch (e) { setMsg(e.message); }
    setBusy(false);
  }
  return (
    <Wrap>
      {join && <p className="card soft">You've been invited! Create your account below, and the invite code is filled in on the next screen.</p>}
      <div className="seg">
        <button className={mode === 'in' ? 'on' : ''} onClick={() => setMode('in')}>Sign in</button>
        <button className={mode === 'up' ? 'on' : ''} onClick={() => setMode('up')}>Create account</button>
      </div>
      <Field label="Email"><input type="email" value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" /></Field>
      {mode !== 'reset' && <Field label="Password" hint={mode === 'up' ? 'At least 6 characters' : null}><input type="password" value={pw} onChange={e => setPw(e.target.value)} autoComplete={mode === 'up' ? 'new-password' : 'current-password'} /></Field>}
      {msg && <p className="msg">{msg}</p>}
      <button className="btn primary big" disabled={busy || !email || (mode !== 'reset' && pw.length < 6)} onClick={go}>{busy ? '…' : mode === 'in' ? 'Sign in' : mode === 'up' ? 'Create account' : 'Send reset email'}</button>
      {mode === 'in' && <button className="link center" onClick={() => setMode('reset')}>Forgot password?</button>}
    </Wrap>
  );
}

export function OnboardScreen({ join }) {
  const [mode, setMode] = useState(join?.c ? 'join' : 'create');
  const [v, setV] = useState({ babyName: '', birthDate: '', startDate: '', displayName: '', code: join?.c || '' });
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const up = (k, x) => setV(o => ({ ...o, [k]: x }));
  // Suggest a start date at 4 months once the birth date is known.
  const birth = d => { up('birthDate', d); if (d && !v.startDate) { const x = new Date(d); x.setMonth(x.getMonth() + 4); up('startDate', x.toISOString().slice(0, 10)); } };
  async function go() {
    setBusy(true); setMsg('');
    try {
      if (mode === 'create') await createHousehold({ babyName: v.babyName.trim(), birthDate: v.birthDate, startDate: v.startDate, displayName: v.displayName.trim() });
      else await joinHousehold(v.code.trim(), v.displayName.trim());
    } catch (e) { setMsg(e.message); }
    setBusy(false);
  }
  return (
    <Wrap>
      <div className="seg">
        <button className={mode === 'create' ? 'on' : ''} onClick={() => setMode('create')}>Start fresh</button>
        <button className={mode === 'join' ? 'on' : ''} onClick={() => setMode('join')}>Join partner</button>
      </div>
      <Field label="Your first name" hint="Shown as “fed by” on logs"><input value={v.displayName} onChange={e => up('displayName', e.target.value)} /></Field>
      {mode === 'create' ? <>
        <Field label="Baby's name"><input value={v.babyName} onChange={e => up('babyName', e.target.value)} /></Field>
        <div className="row2">
          <Field label="Date of birth"><input type="date" value={v.birthDate} onChange={e => birth(e.target.value)} /></Field>
          <Field label="Start solids"><input type="date" value={v.startDate} onChange={e => up('startDate', e.target.value)} /></Field>
        </div>
        <p className="hint">This sets up your food library from the starter list. You can edit everything later.</p>
      </> : <Field label="Invite code" hint="Your partner finds it in Settings"><input value={v.code} onChange={e => up('code', e.target.value.toUpperCase())} autoCapitalize="characters" className="mono" /></Field>}
      {msg && <p className="msg">{msg}</p>}
      <button className="btn primary big" disabled={busy || !v.displayName.trim() || (mode === 'create' ? !v.babyName.trim() || !v.birthDate : v.code.trim().length < 6)} onClick={go}>{busy ? '…' : mode === 'create' ? "Let's go" : 'Join'}</button>
      <button className="link center" onClick={signOut}>Sign out</button>
    </Wrap>
  );
}
