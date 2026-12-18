import React, { useState } from 'react';
import { setState, resetAll } from '../lib/store.js';
import { DEFAULT_PROFILE } from '../lib/tokens.js';
import { say, canListen, hasDutchVoice } from '../lib/speech.js';
import { setSound } from '../lib/sound.js';

const FIELDS = [
  ['me', 'Your first name', 'Used when neighbours greet you'],
  ['baby', "Baby's name", ''],
  ['babyBirth', "Baby's birth month", 'Used to answer “how old is your baby?”', 'month'],
  ['dog', "Dog's name", ''],
  ['breed', 'Breed, in Dutch', 'e.g. kruising (mixed), labrador, kokoni'],
  ['breedEn', 'Breed, in English', 'e.g. mixed breed'],
  ['area', 'Your neighbourhood', 'e.g. the name of your wijk. Leave empty for “de buurt”']
];

export default function Settings({ s, first, onDone }) {
  const [p, setP] = useState({ ...DEFAULT_PROFILE, ...s.profile, ...(first ? { me: '', baby: '', dog: '' } : {}) });
  const [confirm, setConfirm] = useState(false);
  const [saved, setSaved] = useState(false);
  const set = (k, v) => { setP(x => ({ ...x, [k]: v })); setSaved(false); };
  const save = e => {
    e.preventDefault();
    const clean = { ...p }; for (const k of ['me', 'baby', 'dog']) if (!clean[k]?.trim()) clean[k] = DEFAULT_PROFILE[k];
    setState(st => ({ ...st, profile: clean, onboarded: true })); setSaved(true); onDone && onDone();
  };
  const voice = hasDutchVoice();
  return (
    <div className="page">
      {first ? <>
        <div className="welcome"><span className="wlogo">🧀</span><h1>Welkom bij Going Dutch!</h1>
          <p className="lead">Real sentences for real chats: neighbours, the café and the lovely ladies who stop for the baby and the dog. First, tell the app who's who, so the lessons are about <i>your</i> life.</p>
          <p className="small">🔒 This stays on this phone only. Nothing is sent anywhere.</p></div>
      </> : <><h1>Instellingen</h1><p className="small">🔒 Your details stay on this phone only.</p></>}
      <form onSubmit={save} className="form">
        {FIELDS.map(([k, label, help, type]) => <label key={k}><span>{label}</span>
          <input id={'f-' + k} className="inp" type={type || 'text'} value={p[k] || ''} onChange={e => set(k, e.target.value)} placeholder={type ? '' : DEFAULT_PROFILE[k]} autoComplete="off" />
          {help && <small>{help}</small>}</label>)}
        <fieldset><legend>Baby is a…</legend>
          <label className="radio"><input type="radio" name="bg" checked={p.babyGirl} onChange={() => set('babyGirl', true)} /> girl (ze / she)</label>
          <label className="radio"><input type="radio" name="bg" checked={!p.babyGirl} onChange={() => set('babyGirl', false)} /> boy (hij / he)</label></fieldset>
        <fieldset><legend>Dog is…</legend>
          <label className="radio"><input type="radio" name="dg" checked={p.dogFemale} onChange={() => set('dogFemale', true)} /> female (ze / she)</label>
          <label className="radio"><input type="radio" name="dg" checked={!p.dogFemale} onChange={() => set('dogFemale', false)} /> male (hij / he)</label></fieldset>
        <button className="cta full">{first ? "Let's go! 🚀" : saved ? 'Saved ✓' : 'Save'}</button>
      </form>

      {!first && <>
        <h3 className="sec">Sound & speech</h3>
        <label className="radio"><input type="checkbox" checked={s.sound} onChange={e => { setSound(e.target.checked); setState({ sound: e.target.checked }); }} /> Sound effects and vibration</label>
        <label className="radio">Daily goal:&nbsp;
          <select className="inp sm" value={s.dailyGoal || 50} onChange={e => setState({ dailyGoal: +e.target.value })}>
            {[30, 50, 100, 150].map(n => <option key={n} value={n}>{n} XP</option>)}</select></label>
        <div className="check">
          <p>{voice ? '✅ Dutch voice found.' : '⚠️ No Dutch voice found. On Android: Settings → System → Languages → Text-to-speech → install Dutch (Nederlands) for Google’s speech engine.'}</p>
          <button className="ghost" onClick={() => say('Hallo! Goed zo, de Nederlandse stem werkt.')}>Test voice 🔊</button>
          <p>{canListen ? '✅ Speech recognition is available. The first time you tap the mic, allow microphone access.' : '⚠️ This browser can’t check your speaking. Use Chrome on Android for speaking exercises.'}</p>
        </div>
        <h3 className="sec">Start over</h3>
        {confirm ? <div className="check"><p>Wipe all XP, streak, stickers and progress? Your profile stays.</p>
          <button className="ghost" onClick={() => setConfirm(false)}>Cancel</button> <button className="cta danger" onClick={() => { resetAll(); setConfirm(false); }}>Yes, reset</button></div>
          : <button className="ghost" onClick={() => setConfirm(true)}>Reset progress</button>}
        <p className="small foot">Going Dutch · made with 🧀 · lesson content lives in src/data</p>
      </>}
    </div>
  );
}
