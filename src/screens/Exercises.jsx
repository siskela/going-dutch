import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Speak, Avatar, MicIcon, useT, shuffle } from '../components/ui.jsx';
import { say, canListen, listen } from '../lib/speech.js';
import { norm, checkTyped, scoreSpeech } from '../lib/check.js';
import { CHARACTERS } from '../lib/content.js';
import { sfx } from '../lib/sound.js';

// Every exercise calls onResult({ ok, answer, note, reply, who, xp, override }) once.

export function Tip({ ex, onResult }) {
  const T = useT();
  return (
    <div className="tipcard">
      <span className="badge">💡 Mini-tip</span>
      <h2>{T(ex.title)}</h2>
      <p>{T(ex.text)}</p>
      {ex.nl && <div className="say"><Speak text={T(ex.nl)} /><div><div className="nl">{T(ex.nl)}</div><div className="en">{T(ex.en)}</div></div></div>}
      <button className="cta full" onClick={() => onResult({ ok: true, tip: true })}>Got it 👍</button>
    </div>
  );
}

function Options({ options, onPick, picked, right }) {
  return <div className="opts">{options.map((o, i) =>
    <button key={i} className={'opt' + (picked != null ? (o === right ? ' good' : i === picked ? ' bad' : ' dim') : '')} disabled={picked != null}
      onClick={() => onPick(i)}>{o}</button>)}</div>;
}

export function Listen({ ex, onResult }) {
  const T = useT();
  const nl = T(ex.nl), right = T(ex.en);
  const opts = useMemo(() => shuffle([right, ...ex.wrong.map(T)].slice(0, 4)), [ex]);
  const [picked, setPicked] = useState(null), [show, setShow] = useState(false);
  useEffect(() => { const t = setTimeout(() => say(nl), 300); return () => clearTimeout(t); }, [nl]);
  return (<>
    <h2 className="kind">What did {ex.who ? CHARACTERS[ex.who]?.name : 'they'} say?</h2>
    <div className="say">{ex.who && <Avatar who={ex.who} />}<Speak text={nl} /><Speak text={nl} speed="slow" />
      {show || picked != null ? <span className="nl">{nl}</span> : <button className="link" onClick={() => setShow(true)}>Show text</button>}</div>
    <Options options={opts} picked={picked} right={right} onPick={i => { setPicked(i); onResult({ ok: opts[i] === right, answer: right, xp: show ? 7 : 10 }); }} />
  </>);
}

export function Fast({ ex, onResult }) {
  const T = useT();
  const nl = T(ex.nl);
  const opts = useMemo(() => shuffle([ex.answer, ...ex.wrong]), [ex]);
  const [picked, setPicked] = useState(null);
  useEffect(() => { const t = setTimeout(() => say(nl, 'fast'), 300); return () => clearTimeout(t); }, [nl]);
  return (<>
    <span className="badge hot">⚡ Fast mevrouw round</span>
    <h2 className="kind">{T(ex.question)}</h2>
    <div className="say"><Avatar who={ex.who} size={60} /><Speak text={nl} speed="fast" label="Play at full speed" /><Speak text={nl} /><Speak text={nl} speed="slow" />
      <span className="small">You don't need every word. Listen for the gist.</span></div>
    <Options options={opts} picked={picked} right={ex.answer} onPick={i => { setPicked(i); onResult({ ok: opts[i] === ex.answer, answer: ex.answer, transcript: { nl, en: T(ex.en) }, xp: 15 }); }} />
  </>);
}

export function Dialogue({ ex, onResult, noSpeak }) {
  const T = useT();
  const line = T(ex.line);
  const opts = useMemo(() => shuffle(ex.options.map(o => ({ ...o, nl: T(o.nl), en: T(o.en) }))), [ex, T]);
  const [picked, setPicked] = useState(null);
  const speakMode = ex.mode === 'speak' && canListen && !noSpeak;
  useEffect(() => { const t = setTimeout(() => say(line), 300); return () => clearTimeout(t); }, [line]);
  const finish = (o, extra = {}) => onResult({ ok: o.ok, answer: o.ok ? null : opts.find(x => x.ok)?.nl, note: o.note && T(o.note), reply: o.reply && { who: ex.who, nl: T(o.reply.nl), en: T(o.reply.en) }, ...extra });
  return (<>
    <h2 className="kind">{speakMode ? 'Answer out loud' : 'What do you say?'}</h2>
    <div className="chatline"><Avatar who={ex.who} size={56} />
      <div className="bub"><b>{CHARACTERS[ex.who]?.name}</b><span className="nl">{line}</span><span className="en">{T(ex.lineEn)}</span>
        <span className="row"><Speak text={line} small /><Speak text={line} speed="slow" small /></span></div></div>
    {speakMode
      ? <SpeakBox targets={opts.filter(o => o.ok)} hintEn onDone={(o, extra) => finish(o, extra)} />
      : <div className="opts">{opts.map((o, i) =>
        <button key={i} className={'opt' + (picked != null ? (o.ok ? ' good' : i === picked ? ' bad' : ' dim') : '')} disabled={picked != null}
          onClick={() => { setPicked(i); say(o.nl); finish(o); }}>{o.nl}{picked != null && <span className="en sub">{o.en}</span>}</button>)}</div>}
  </>);
}

// Mic + scoring. targets: [{nl, en, ...}]. Calls onDone(target, extra) when accepted.
function SpeakBox({ targets, onDone, hintEn, onSkip }) {
  const T = useT();
  const [state, setState] = useState('idle'); // idle | live | result
  const [partial, setPartial] = useState(''), [res, setRes] = useState(null), [tries, setTries] = useState(0), [msg, setMsg] = useState(''), [peek, setPeek] = useState(false);
  const stop = useRef(null);
  useEffect(() => () => stop.current && stop.current(), []);
  const names = [T.vars.me, T.vars.baby, T.vars.dog, T.vars.breed];
  const start = () => {
    sfx.tap(); setMsg(''); setPartial(''); setRes(null); setState('live');
    stop.current = listen({
      onPartial: setPartial,
      onDone: alts => {
        let best = null;
        for (const t of targets) { const s = scoreSpeech(t.nl, alts, names); if (!best || s.score > best.s.score) best = { t, s }; }
        setRes(best); setTries(n => n + 1); setState('result');
        if (best.s.score >= 0.6) setTimeout(() => onDone(best.t, { heard: best.s.heard, score: best.s.score, xp: best.s.score >= 0.85 ? 15 : 12 }), 500);
        else sfx.wrong();
      },
      onError: c => { setState('idle'); setMsg(c === 'not-allowed' || c === 'service-not-allowed' ? 'Microphone is blocked. In Chrome: tap the lock icon next to the address → Permissions → Microphone → Allow.' : c === 'no-speech' ? "Didn't catch anything. Tap the mic and talk a bit louder." : c === 'network' ? 'Speech recognition needs internet. Check your connection.' : 'Mic hiccup. Try again.'); }
    });
  };
  return (
    <div className="speakbox">
      {hintEn && <div className="hint">Say something like: {targets.map((t, i) => <b key={i}>“{t.en}”</b>)}
        {peek ? <div className="peek">{targets.map((t, i) => <div key={i} className="nl sm">{t.nl} <Speak text={t.nl} small /></div>)}</div>
          : <button className="link" onClick={() => setPeek(true)}>Show Dutch</button>}</div>}
      <button className={'mic' + (state === 'live' ? ' live' : '')} onClick={() => state === 'live' ? stop.current && stop.current() : start()} aria-label={state === 'live' ? 'Stop' : 'Start speaking'}><MicIcon /></button>
      <div className="heard" aria-live="polite">
        {state === 'live' && (partial || <span className="small">Listening… speak now</span>)}
        {state === 'idle' && !msg && <span className="small">Tap the mic and say it</span>}
        {msg && <span className="small warn">{msg}</span>}
        {state === 'result' && res && <>
          <div className="words">{res.s.words.map((w, i) => <span key={i} className={w.ok ? 'y' : 'n'}>{w.w} </span>)}</div>
          <div className="small">I heard: “{res.s.heard}”</div>
          {res.s.score < 0.6 && <div className="small">Almost! Listen once more and try again 💪</div>}
        </>}
      </div>
      {state === 'result' && res && res.s.score < 0.6 && tries >= 2 &&
        <button className="ghost" onClick={() => onDone(res.t, { heard: res.s.heard, override: true, xp: 8 })}>I said it right, the mic misheard ✋</button>}
      {onSkip && <button className="link mut" onClick={onSkip}>Can't talk right now</button>}
    </div>
  );
}

export function Speak1({ ex, onResult, onNoSpeak, noSpeak }) {
  const T = useT();
  const nl = T(ex.nl);
  if (!canListen || noSpeak) return (<>
    <h2 className="kind">Say it out loud</h2>
    <div className="say"><Speak text={nl} /><Speak text={nl} speed="slow" /><div><div className="nl">{nl}</div><div className="en">{T(ex.en)}</div></div></div>
    <p className="small">{canListen ? 'Speaking is paused for now.' : 'This browser can’t check your speech (use Chrome on Android). '} Say it out loud anyway, then compare with the audio.</p>
    <button className="cta full" onClick={() => onResult({ ok: true, xp: 8, selfCheck: true })}>I said it ✓</button>
  </>);
  return (<>
    <h2 className="kind">Say it out loud</h2>
    <div className="say"><Speak text={nl} /><Speak text={nl} speed="slow" /><div><div className="nl">{nl}</div><div className="en">{T(ex.en)}</div></div></div>
    <SpeakBox targets={[{ nl }]} onDone={(t, extra) => onResult({ ok: true, ...extra })} onSkip={onNoSpeak} />
  </>);
}

export function Tiles({ ex, onResult }) {
  const T = useT();
  const nl = T(ex.nl);
  const words = useMemo(() => nl.replace(/[.,!?]/g, '').split(/\s+/), [nl]);
  const bank = useMemo(() => shuffle([...words, ...(ex.extra || []).map(T)]), [words, ex]);
  const [pick, setPick] = useState([]), [done, setDone] = useState(false);
  const check = () => { setDone(true); const ok = norm(pick.map(i => bank[i]).join(' ')) === norm(nl); onResult({ ok, answer: nl, note: ex.note && T(ex.note) }); };
  return (<>
    <h2 className="kind">Build it in Dutch</h2>
    <div className="say"><div className="nl en-big">{T(ex.en)}</div></div>
    <div className="tray">{pick.map((i, k) => <button key={k} className="tile" disabled={done} onClick={() => { sfx.tap(); setPick(p => p.filter((_, j) => j !== k)); }}>{bank[i]}</button>)}</div>
    <div className="bank">{bank.map((w, i) => <button key={i} className={'tile' + (pick.includes(i) ? ' used' : '')} disabled={done || pick.includes(i)} onClick={() => { sfx.tap(); say(w); setPick(p => [...p, i]); }}>{w}</button>)}</div>
    <button className="cta full" disabled={!pick.length || done} onClick={check}>Check</button>
  </>);
}

export function TypeIt({ ex, onResult }) {
  const T = useT();
  const nl = T(ex.nl);
  const [v, setV] = useState(''), [done, setDone] = useState(false);
  useEffect(() => { const t = setTimeout(() => say(nl), 300); return () => clearTimeout(t); }, [nl]);
  const check = e => { e.preventDefault(); if (!v.trim() || done) return; setDone(true); const r = checkTyped(v, [nl]); onResult({ ok: r.ok, answer: nl, note: r.ok && !r.perfect ? 'Tiny spelling difference, counted as correct.' : null }); };
  return (<form onSubmit={check}>
    <h2 className="kind">Type what you hear</h2>
    <div className="say"><Speak text={nl} /><Speak text={nl} speed="slow" /><span className="en">{T(ex.en)}</span></div>
    <input className="inp" value={v} onChange={e => setV(e.target.value)} placeholder="Typ in het Nederlands" autoCapitalize="off" autoComplete="off" spellCheck="false" autoFocus disabled={done} />
    <button className="cta full" disabled={!v.trim() || done}>Check</button>
  </form>);
}

export function Write({ ex, onResult }) {
  const T = useT();
  const [v, setV] = useState(''), [done, setDone] = useState(false), [tr, setTr] = useState(false);
  const answers = ex.answers.map(T);
  const send = e => { e.preventDefault(); if (!v.trim() || done) return; setDone(true);
    const r = checkTyped(v, answers, ex.keywords);
    onResult({ ok: r.ok, answer: answers[0], note: r.ok ? (r.perfect ? null : 'Here’s how a Dutch person might write it: ' + answers[0]) : null, allowOverride: !r.ok, xp: 15 }); };
  return (<form onSubmit={send}>
    <h2 className="kind">WhatsApp reply</h2>
    <div className="wa">
      <div className="wahead"><Avatar who={ex.who} size={34} /> <b>{CHARACTERS[ex.who]?.name}</b></div>
      <div className="wamsg" onClick={() => setTr(t => !t)}>{T(ex.message)}{tr && <span className="en sub">{T(ex.messageEn)}</span>}<span className="time">10:42 {!tr && <u>translate</u>}</span></div>
      {done && <div className="wamsg me">{v}<span className="time">10:43 ✓✓</span></div>}
    </div>
    <p className="task">✍️ {T(ex.task)}</p>
    <div className="wain"><input className="inp" value={v} onChange={e => setV(e.target.value)} placeholder="Typ een bericht" autoCapitalize="sentences" autoComplete="off" disabled={done} />
      <button className="send" disabled={!v.trim() || done} aria-label="Send">➤</button></div>
  </form>);
}

export function Match({ ex, onResult }) {
  const pairs = ex.pairs;
  const L = useMemo(() => shuffle(pairs.map((p, i) => ({ s: p[0], i }))), [ex]);
  const R = useMemo(() => shuffle(pairs.map((p, i) => ({ s: p[1], i }))), [ex]);
  const [sel, setSel] = useState(null), [gone, setGone] = useState([]), [bad, setBad] = useState(null), [errs, setErrs] = useState(0);
  const tap = (side, it) => {
    if (gone.includes(it.i)) return;
    if (side === 'L') say(it.s);
    if (!sel || sel.side === side) { sfx.tap(); setSel({ side, ...it }); return; }
    if (sel.i === it.i) {
      sfx.correct(); const g = [...gone, it.i]; setGone(g); setSel(null);
      if (g.length === pairs.length) setTimeout(() => onResult({ ok: true, title: errs ? 'Matched!' : 'Perfect match!', xp: errs ? 8 : 12, quiet: true }), 350);
    } else { sfx.wrong(); setBad([sel.side + sel.i, side + it.i]); setErrs(e => e + 1); setSel(null); setTimeout(() => setBad(null), 450); }
  };
  const cls = (side, it) => 'opt' + (gone.includes(it.i) ? ' gone' : '') + (sel && sel.side === side && sel.i === it.i ? ' sel' : '') + (bad && bad.includes(side + it.i) ? ' bad shake' : '');
  return (<>
    <h2 className="kind">Match the pairs</h2>
    <div className="pairs">
      <div>{L.map(it => <button key={'L' + it.i} className={cls('L', it)} onClick={() => tap('L', it)}>{it.s}</button>)}</div>
      <div>{R.map(it => <button key={'R' + it.i} className={cls('R', it)} onClick={() => tap('R', it)}>{it.s}</button>)}</div>
    </div>
  </>);
}

export const EXERCISES = { tip: Tip, listen: Listen, fast: Fast, dialogue: Dialogue, speak: Speak1, tiles: Tiles, type: TypeIt, write: Write, match: Match };
