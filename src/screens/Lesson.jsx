import React, { useEffect, useMemo, useState } from 'react';
import { EXERCISES } from './Exercises.jsx';
import { Avatar, Speak, useT, shuffle } from '../components/ui.jsx';
import Cheese from '../components/Cheese.jsx';
import { LESSON, LESSONS, UNIT, REWARDS, CHARACTERS } from '../lib/content.js';
import { getState, setState } from '../lib/store.js';
import { award, levelInfo } from '../lib/game.js';
import { sfx } from '../lib/sound.js';
import { confetti } from '../lib/confetti.js';
import { say, stopSay } from '../lib/speech.js';

const rnd = a => a[Math.random() * a.length | 0];

// A review lesson: mistakes first, then random exercises from finished lessons.
function buildReview() {
  const s = getState();
  const keys = Object.entries(s.mistakes).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]).map(([k]) => k);
  const fromKey = k => { const [lid, i] = k.split(':'); const ex = LESSON[lid]?.exercises[+i]; return ex && ex.type !== 'tip' ? { ...ex, key: k } : null; };
  let list = keys.map(fromKey).filter(Boolean).slice(0, 6);
  const pool = LESSONS.filter(l => s.done[l.id]).flatMap(l => l.exercises.map((e, i) => ({ ...e, key: l.id + ':' + i }))).filter(e => e.type !== 'tip' && !list.some(x => x.key === e.key));
  list = [...list, ...shuffle(pool)].slice(0, 9);
  return shuffle(list);
}

export default function Lesson({ lessonId, onExit, onNext, onQuick }) {
  const T = useT();
  const lesson = lessonId === 'review' ? null : LESSON[lessonId];
  const initial = useMemo(() => lesson ? lesson.exercises.map((e, i) => ({ ...e, key: lessonId + ':' + i })) : buildReview(), [lessonId]);
  const [queue, setQueue] = useState(initial);
  const [i, setI] = useState(0);
  const [fb, setFb] = useState(null);
  const [stats, setStats] = useState({ ok: 0, bad: 0, xp: 0, combo: 0, best: 0 });
  const [noSpeak, setNoSpeak] = useState(false);
  const [result, setResult] = useState(null);
  const [pop, setPop] = useState(null);
  const ex = queue[i];

  useEffect(() => () => stopSay(), []);

  const onResult = r => {
    if (r.skipped) return next();
    if (r.tip) { setStats(s => ({ ...s, xp: s.xp + 2 })); return next(); }
    if (r.ok) {
      sfx.correct();
      const combo = stats.combo + 1;
      const bonus = combo >= 3 ? Math.min(combo, 6) : 0;
      setStats(s => ({ ...s, ok: s.ok + 1, xp: s.xp + (r.xp || 10) + bonus, combo, best: Math.max(s.best, combo) }));
      if (combo >= 3) { setPop(combo); setTimeout(() => setPop(null), 1300); }
      setState(s => ({ ...s, mistakes: { ...s.mistakes, [ex.key]: Math.max(0, (s.mistakes[ex.key] || 0) - 1) } }));
    } else {
      sfx.wrong();
      setStats(s => ({ ...s, bad: s.bad + 1, combo: 0 }));
      setState(s => ({ ...s, mistakes: { ...s.mistakes, [ex.key]: (s.mistakes[ex.key] || 0) + 1 } }));
      if (!ex.retry) setQueue(q => [...q, { ...ex, retry: true }]);
    }
    if (r.reply) setTimeout(() => say(r.reply.nl), 500);
    setFb(r);
  };
  const override = () => { // "Mine was right too": forgiving, no shame
    sfx.correct();
    setStats(s => ({ ...s, ok: s.ok + 1, bad: Math.max(0, s.bad - 1), xp: s.xp + 10 }));
    setState(s => ({ ...s, mistakes: { ...s.mistakes, [ex.key]: Math.max(0, (s.mistakes[ex.key] || 0) - 1) } }));
    setQueue(q => q.filter((x, k) => k <= i || !(x.retry && x.key === ex.key)));
    setFb(f => ({ ...f, ok: true, allowOverride: false, title: 'Fair enough! Counted ✓' }));
  };
  const next = () => {
    setFb(null);
    if (i + 1 >= queue.length) return finish();
    setI(i + 1);
  };
  const finish = () => {
    const stars = stats.bad === 0 ? 3 : stats.bad <= 2 ? 2 : 1;
    const perfect = stats.bad === 0 ? 20 : 0;
    const { s, r } = award(getState(), { xp: stats.xp + perfect, lessonId: lesson ? lessonId : null, stars, sticker: 'chance', countsForStreak: true, bonusChance: 0.3, surpriseChance: 0.25 });
    setState(s);
    setResult({ ...r, stars, perfect });
    setTimeout(() => { r.levelUp ? sfx.level() : sfx.win(); confetti(r.levelUp ? 220 : 130); }, 150);
  };
  const skipSpeaking = () => { setNoSpeak(true); };

  if (result) return <Finish result={result} stats={stats} lesson={lesson} onExit={onExit} onNext={onNext} onQuick={onQuick} />;
  if (!ex) return null;
  const Comp = EXERCISES[ex.type];
  const pct = (i / queue.length) * 100;
  return (
    <div className="lesson">
      <div className="lhead">
        <button className="x" onClick={onExit} aria-label="Close lesson">✕</button>
        <div className="prog"><i style={{ width: pct + '%' }} /></div>
        <span className="xpc">🧀 {stats.xp}</span>
      </div>
      {pop && <div className="combo">🔥 {pop} op rij!</div>}
      <div className="lbody" key={i}>
        {ex.retry && <span className="badge again">🔁 One more try</span>}
        {Comp ? <Comp ex={ex} onResult={fb ? () => {} : onResult} noSpeak={noSpeak} onNoSpeak={() => { skipSpeaking(); onResult({ ok: true, xp: 0, skipped: true, title: 'No problem, speaking is paused for this lesson.' }); }} /> : <p>Unknown exercise type: {ex.type}</p>}
      </div>
      {fb && <Feedback fb={fb} onNext={next} onOverride={override} />}
    </div>
  );
}

function Feedback({ fb, onNext, onOverride }) {
  const title = useMemo(() => fb.title || (fb.ok ? rnd(REWARDS.cheers) : rnd(REWARDS.oops)), [fb]);
  useEffect(() => { const k = e => { if (e.key === 'Enter') { e.preventDefault(); onNext(); } }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, [onNext]);
  return (
    <div className={'sheet ' + (fb.ok ? 'ok' : 'no')} role="status">
      <div className="sin">
        <b className="ft">{fb.ok ? '✅ ' : '💛 '}{title}</b>
        {!fb.ok && fb.answer && <div className="ans">Answer: <span className="nl">{fb.answer}</span> <Speak text={fb.answer} small /></div>}
        {fb.note && <p className="note">{fb.note}</p>}
        {fb.override && <p className="note">Counted. Speech recognition isn't perfect, and you know what you said 😉</p>}
        {fb.transcript && <details><summary>What she said</summary><p className="nl sm">{fb.transcript.nl}</p><p className="en">{fb.transcript.en}</p></details>}
        {fb.reply && <div className="reply"><Avatar who={fb.reply.who} size={40} /><div><span className="nl sm">{fb.reply.nl}</span><span className="en">{fb.reply.en}</span></div><Speak text={fb.reply.nl} small /></div>}
        <div className="sbtn">
          {fb.allowOverride && <button className="ghost" onClick={onOverride}>Mine was right too ✋</button>}
          <button className="cta" onClick={onNext} autoFocus>Doorgaan</button>
        </div>
      </div>
    </div>
  );
}

function Finish({ result, stats, lesson, onExit, onNext, onQuick }) {
  const T = useT();
  const s = getState();
  const lv = levelInfo(s.xp);
  const [count, setCount] = useState(0);
  const [opened, setOpened] = useState(!result.sticker);
  const total = result.xp + result.bonus;
  useEffect(() => { let n = 0; const t = setInterval(() => { n += Math.max(1, Math.round(total / 30)); if (n >= total) { n = total; clearInterval(t); } setCount(n); }, 30); return () => clearInterval(t); }, [total]);
  const msg = stats.bad === 0 ? 'Foutloos! Not a single slip.' : stats.bad <= 2 ? 'Lekker bezig! Almost flawless.' : 'Done! Every mistake now is one less on the street.';
  return (
    <div className="lesson finish">
      <div className="lbody center">
        <Cheese level={lv.level} pct={lv.pct} size={170} bounce />
        <h1>{result.levelUp ? `Level ${result.levelUp}! 🎉` : lesson ? 'Les klaar!' : 'Herhaling klaar!'}</h1>
        <p className="lead">{result.levelUp ? `Your cheese matured into ${lv.name} (${lv.en}).` : msg}</p>
        <div className="stars">{[1, 2, 3].map(k => <span key={k} className={k <= result.stars ? 'on' : ''}>★</span>)}</div>
        <div className="big">
          <div><b>+{count}</b>XP</div>
          <div><b>{s.streak}</b>{s.streak === 1 ? 'day' : 'days'} 🔥</div>
          <div><b>{stats.best}</b>best combo</div>
        </div>
        {result.bonus > 0 && <div className="reward pop">🧀 Bonus kaas! +{result.bonus} XP, just because.</div>}
        {result.earnedFreeze && <div className="reward pop">🧊 You earned a streak freeze! ({s.freezes}/2)</div>}
        {result.outfit && <div className="reward pop">🎁 New outfit: {result.outfit.emoji} {result.outfit.nl} ({result.outfit.en}) for {result.outfit.who === 'baby' ? T('{baby}') : T('{dog}')}!</div>}
        {result.sticker && (opened
          ? <div className="reward pop">✨ New sticker: <span className="stk">{result.sticker.emoji}</span> <b>{result.sticker.nl}</b> = {result.sticker.en} <Speak text={result.sticker.nl} small /></div>
          : <button className="gift" onClick={() => { setOpened(true); sfx.coin(); say(result.sticker.nl); }}>🎁<span>Tap to open your surprise</span></button>)}
        {result.surprise && <button className="surprise" onClick={() => onQuick(true)}>⚡ Surprise! Quick-fire round for <b>double XP</b> →</button>}
        <div className="sbtn col">
          <button className="cta full" onClick={onNext}>Just one more 🚀</button>
          <button className="ghost full" onClick={onExit}>Back home</button>
        </div>
      </div>
    </div>
  );
}
