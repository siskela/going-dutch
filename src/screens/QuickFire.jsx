import React, { useEffect, useMemo, useRef, useState } from 'react';
import { UNITS, unitUnlocked } from '../lib/content.js';
import { getState, setState } from '../lib/store.js';
import { award } from '../lib/game.js';
import { sfx } from '../lib/sound.js';
import { confetti } from '../lib/confetti.js';
import { say } from '../lib/speech.js';
import { shuffle } from '../components/ui.jsx';

const SECONDS = 45;
export default function QuickFire({ double, onExit }) {
  const s0 = getState();
  const vocab = useMemo(() => UNITS.filter(u => unitUnlocked(u, s0.done)).flatMap(u => u.vocab), []);
  const [mode] = useState(() => Math.random() < 0.5 ? 'read' : 'listen');
  const [phase, setPhase] = useState('ready');
  const [t, setT] = useState(SECONDS), [score, setScore] = useState(0), [combo, setCombo] = useState(0), [q, setQ] = useState(null), [flash, setFlash] = useState(null), [res, setRes] = useState(null);
  const scoreRef = useRef(0);
  const newQ = () => {
    const [nl, en] = vocab[Math.random() * vocab.length | 0];
    const opts = shuffle([en, ...shuffle(vocab.filter(v => v[1] !== en)).slice(0, 3).map(v => v[1])]);
    setQ({ nl, en, opts }); if (mode === 'listen') say(nl);
  };
  useEffect(() => {
    if (phase !== 'play') return;
    const id = setInterval(() => setT(x => Math.max(0, x - 1)), 1000);
    return () => clearInterval(id);
  }, [phase]);
  useEffect(() => { if (phase === 'play' && t === 0) end(); }, [t, phase]);
  const start = () => { setPhase('play'); newQ(); };
  const end = () => {
    const pts = scoreRef.current;
    const xp = Math.round(pts * (double ? 2 : 1));
    const prevBest = getState().quickBest || 0;
    const { s, r } = award(getState(), { xp, countsForStreak: xp > 0, sticker: pts >= 60 ? 'always' : 'none' });
    setState({ ...s, quickBest: Math.max(prevBest, pts) });
    setRes({ ...r, pts, xp, record: pts > prevBest });
    setPhase('done'); sfx.win(); confetti(pts > prevBest ? 200 : 90);
  };
  const pick = o => {
    if (phase !== 'play') return;
    if (o === q.en) {
      const c = combo + 1, mult = 1 + Math.floor(c / 3);
      scoreRef.current += 5 * mult; setScore(scoreRef.current); setCombo(c); setFlash('ok'); sfx.correct();
    } else { setCombo(0); setFlash('no'); sfx.wrong(); }
    setTimeout(() => setFlash(null), 250); newQ();
  };
  return (
    <div className="lesson qf">
      <div className="lhead"><button className="x" onClick={onExit} aria-label="Close">✕</button>
        <div className="prog"><i style={{ width: (t / SECONDS) * 100 + '%', background: t < 10 ? 'var(--no)' : undefined }} /></div><span className="xpc">⏱ {t}s</span></div>
      <div className="lbody center">
        {phase === 'ready' && <>
          <div className="qbig">⚡</div>
          <h1>Quick-fire{double ? ': double XP!' : ''}</h1>
          <p className="lead">{mode === 'read' ? '👀 Read the Dutch word' : '👂 Listen to the Dutch word'} and tap the meaning. 45 seconds. Every 3 in a row raises your multiplier.</p>
          <button className="cta full" onClick={start}>Go!</button>
        </>}
        {phase === 'play' && q && <>
          <div className="qstat"><span>🧀 {score}</span>{combo >= 3 && <span className="hotc">🔥 x{1 + Math.floor(combo / 3)}</span>}</div>
          <div className={'qword ' + (flash || '')}>{mode === 'read' ? q.nl : <button className="spk huge" onClick={() => say(q.nl)} aria-label="Play again">🔊</button>}</div>
          <div className="opts">{q.opts.map((o, i) => <button key={q.nl + i} className="opt" onClick={() => pick(o)}>{o}</button>)}</div>
        </>}
        {phase === 'done' && res && <>
          <div className="qbig">{res.record ? '🏆' : '🧀'}</div>
          <h1>{res.record ? 'New record!' : 'Klaar!'}</h1>
          <div className="big"><div><b>{res.pts}</b>points</div><div><b>+{res.xp}</b>XP</div></div>
          {res.sticker && <div className="reward pop">✨ Sticker: {res.sticker.emoji} <b>{res.sticker.nl}</b> = {res.sticker.en}</div>}
          {res.levelUp && <div className="reward pop">🎉 Level {res.levelUp}!{res.outfit ? ` New outfit: ${res.outfit.emoji} ${res.outfit.en}` : ''}</div>}
          <div className="sbtn col"><button className="cta full" onClick={() => { setT(SECONDS); setScore(0); scoreRef.current = 0; setCombo(0); setRes(null); setPhase('ready'); }}>Again!</button>
            <button className="ghost full" onClick={onExit}>Back home</button></div>
        </>}
      </div>
    </div>
  );
}
