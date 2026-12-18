import React from 'react';
import { MISSIONS, UNITS, unitUnlocked } from '../lib/content.js';
import { Speak, useT } from '../components/ui.jsx';
import { today } from '../lib/dates.js';

export default function Missions({ s, completeMission }) {
  const T = useT();
  return (
    <div className="page">
      <h1>Real-life missions</h1>
      <p className="lead">The app is the gym, the street is the match. Do one of these for real, tap “I did it!” and collect the biggest rewards in the game. Each one can be done again tomorrow.</p>
      <div className="mlist">{MISSIONS.map(m => {
        const u = UNITS.find(x => x.id === m.unit); const open = !u || unitUnlocked(u, s.done);
        const st = s.missions[m.id]; const doneToday = st?.last === today();
        return <div key={m.id} className={'mission' + (doneToday ? ' done' : '') + (!open ? ' locked' : '')}>
          <div className="mrow"><span className="me">{open ? m.emoji : '🔒'}</span><div>
            <b>{T(m.title)}</b>
            <div className="nl sm">“{T(m.nl)}” {open && <Speak text={T(m.nl)} small />}</div>
            <span className="small">{!open ? `Opens with ${u.place.nameNl}` : st ? `Done ${st.count}× · +${m.xp} XP` : `+${m.xp} XP + a sticker`}</span>
          </div></div>
          {open && (doneToday ? <span className="small">✓ Done today</span> : <button className="cta" onClick={() => completeMission(m)}>I did it!</button>)}
        </div>;
      })}</div>
    </div>
  );
}
