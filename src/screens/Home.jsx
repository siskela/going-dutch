import React, { useState } from 'react';
import Cheese from '../components/Cheese.jsx';
import NeighbourhoodMap from '../components/NeighbourhoodMap.jsx';
import Cameo from '../components/Cameo.jsx';
import { Speak, useT } from '../components/ui.jsx';
import { UNITS, MISSIONS, nextLesson, lessonUnlocked, unitUnlocked, LESSONS, UNLOCK_AFTER } from '../lib/content.js';
import { levelInfo } from '../lib/game.js';
import { today } from '../lib/dates.js';

export function dailyMission(s) {
  const open = MISSIONS.filter(m => { const u = UNITS.find(x => x.id === m.unit); return !u || unitUnlocked(u, s.done); });
  const todo = open.filter(m => s.missions[m.id]?.last !== today());
  const pool = todo.length ? todo : open;
  const d = new Date(); const seed = d.getFullYear() * 400 + d.getMonth() * 31 + d.getDate();
  return pool[seed % pool.length];
}

export default function Home({ s, go, startLesson, completeMission }) {
  const T = useT();
  const lv = levelInfo(s.xp);
  const nx = nextLesson(s.done);
  const [sheet, setSheet] = useState(null);
  const dm = dailyMission(s);
  const dmDone = dm && s.missions[dm.id]?.last === today();
  const dayXp = s.day === today() ? s.dayXp : 0;
  const goal = s.dailyGoal || 50;
  const anyDone = LESSONS.some(l => s.done[l.id]);
  return (
    <div className="home">
      <section className="hero">
        <div className="cheesewrap" onClick={() => go('collection')}>
          <Cheese level={lv.level} pct={lv.pct} size={128} />
        </div>
        <div className="lvl">
          <span className="small">Level {lv.level}</span>
          <h2>{lv.name}</h2>
          <span className="small">{lv.en}</span>
          <div className="bar"><i style={{ width: lv.pct * 100 + '%' }} /></div>
          <span className="small">{lv.into} / {lv.need} XP to the next cheese</span>
        </div>
      </section>

      <button className="mega" onClick={() => startLesson(nx ? nx.id : 'review')}>
        <span className="mt">Just one quick lesson</span>
        <span className="ms">{nx ? `${T(nx.title)} · about 4 min` : 'Mixed review of your mistakes · 3 min'}</span>
        <span className="arrow">▶</span>
      </button>

      <div className="goal">
        <span>Today <b>{Math.min(dayXp, goal)}</b>/{goal} XP</span>
        <div className="bar"><i style={{ width: Math.min(100, dayXp / goal * 100) + '%' }} /></div>
        <span>{dayXp >= goal ? '🏆' : '🎯'}</span>
      </div>

      <div className="row2">
        <Cameo wear={s.wear} onClick={() => go('collection')} />
        <button className="quick" onClick={() => go('quick')} disabled={!anyDone}>
          <span className="qe">⚡</span><b>Quick-fire</b><span className="small">{anyDone ? `45 seconds of vocab. Best: ${s.quickBest || 0}` : 'Unlocks after your first lesson'}</span>
        </button>
      </div>

      {dm && <div className={'mission' + (dmDone ? ' done' : '')}>
        <span className="badge">🎯 Today's real-life mission</span>
        <div className="mrow"><span className="me">{dm.emoji}</span><div><b>{T(dm.title)}</b><div className="nl sm">“{T(dm.nl)}” <Speak text={T(dm.nl)} small /></div></div></div>
        {dmDone ? <span className="small">Done today! Legend. 🧀</span> : <button className="cta" onClick={() => completeMission(dm)}>I did it! +{dm.xp} XP</button>}
      </div>}

      <h3 className="sec">Your neighbourhood</h3>
      <p className="small">Tap a place to see its lessons. New places open as you go.</p>
      <NeighbourhoodMap done={s.done} onPick={(u, locked) => setSheet({ u, locked })} />

      {sheet && <div className="modal" onClick={() => setSheet(null)}>
        <div className="mcard" onClick={e => e.stopPropagation()}>
          <button className="x" onClick={() => setSheet(null)} aria-label="Close">✕</button>
          <div className="uhead"><span className="ue">{sheet.u.place.emoji}</span><div><h2>{sheet.u.titleNl}</h2><span className="small">{sheet.u.title}</span></div></div>
          <p>{T(sheet.u.intro)}</p>
          {sheet.locked ? <p className="lockmsg">🔒 Finish {UNLOCK_AFTER} lessons in the previous place to open this one.</p> :
            <div className="llist">{sheet.u.lessons.map(l0 => {
              const l = LESSONS.find(x => x.id === l0.id);
              const open = lessonUnlocked(l, s.done), st = s.done[l.id] || 0;
              return <button key={l.id} className={'lrow' + (st ? ' done' : open ? ' open' : '')} disabled={!open} onClick={() => { setSheet(null); startLesson(l.id); }}>
                <span className="li">{st ? '✓' : open ? '▶' : '🔒'}</span>
                <span className="lt"><b>{T(l.title)}</b><span className="small">{T(l.goal)}</span></span>
                <span className="ls">{[1, 2, 3].map(k => <i key={k} className={k <= st ? 'on' : ''}>★</i>)}</span>
              </button>;
            })}</div>}
        </div>
      </div>}
    </div>
  );
}
