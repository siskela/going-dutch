import React, { useEffect, useState } from 'react';
import { useStore, setState, getState } from './lib/store.js';
import { VarsProvider } from './components/ui.jsx';
import { checkStreak, award } from './lib/game.js';
import { setSound, sfx } from './lib/sound.js';
import { confetti } from './lib/confetti.js';
import { nextLesson } from './lib/content.js';
import { today } from './lib/dates.js';
import Home from './screens/Home.jsx';
import Lesson from './screens/Lesson.jsx';
import QuickFire from './screens/QuickFire.jsx';
import Missions from './screens/Missions.jsx';
import Collection from './screens/Collection.jsx';
import Settings from './screens/Settings.jsx';

const TABS = [['home', '🏠', 'Home'], ['missions', '🎯', 'Missions'], ['collection', '🎁', 'Collection'], ['settings', '⚙️', 'Settings']];

export default function App() {
  const s = useStore();
  const [screen, setScreen] = useState('home');
  const [lessonId, setLessonId] = useState(null);
  const [run, setRun] = useState(0);
  const [quickDouble, setQuickDouble] = useState(false);
  const [toast, setToast] = useState(null);
  const [mission, setMission] = useState(null);

  useEffect(() => { setSound(s.sound); }, [s.sound]);
  useEffect(() => { const { s: n, msg } = checkStreak(getState()); if (msg) { setState(n); setToast(msg); } }, []);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 5000); return () => clearTimeout(t); } }, [toast]);

  const go = sc => { setScreen(sc); window.scrollTo(0, 0); };
  const startLesson = id => { setLessonId(id); setRun(r => r + 1); setScreen('lesson'); window.scrollTo(0, 0); };
  const completeMission = m => {
    const { s: n, r } = award(getState(), { xp: m.xp, sticker: 'always', countsForStreak: true });
    const prev = n.missions[m.id];
    setState({ ...n, missions: { ...n.missions, [m.id]: { last: today(), count: (prev?.count || 0) + 1 } } });
    setMission({ m, r }); sfx.level(); confetti(220);
  };

  const studying = screen === 'lesson' || screen === 'quick';
  return (
    <VarsProvider profile={s.profile}>
      {!s.onboarded ? <main><Settings s={s} first onDone={() => go('home')} /></main> : <>
        {!studying && <header className="top">
          <span className="logo">🧀 <b>Going Dutch</b></span>
          <span className="pill" title="Day streak">🔥 {s.streak}{s.freezes > 0 && <small> 🧊{s.freezes}</small>}</span>
          <span className="pill" title="Total XP">⭐ {s.xp}</span>
        </header>}
        <main className={studying ? 'full' : ''}>
          {screen === 'home' && <Home s={s} go={go} startLesson={startLesson} completeMission={completeMission} />}
          {screen === 'lesson' && <Lesson key={lessonId + run} lessonId={lessonId} onExit={() => go('home')}
            onNext={() => { const n = nextLesson(getState().done); startLesson(n ? n.id : 'review'); }}
            onQuick={d => { setQuickDouble(d); go('quick'); }} />}
          {screen === 'quick' && <QuickFire double={quickDouble} onExit={() => { setQuickDouble(false); go('home'); }} />}
          {screen === 'missions' && <Missions s={s} completeMission={completeMission} />}
          {screen === 'collection' && <Collection s={s} />}
          {screen === 'settings' && <Settings s={s} />}
        </main>
        {!studying && <nav className="tabbar">{TABS.map(([id, ic, label]) =>
          <button key={id} className={screen === id ? 'on' : ''} onClick={() => go(id)}><span>{ic}</span>{label}</button>)}</nav>}
        {toast && <div className="toast" role="status" onClick={() => setToast(null)}>{toast}</div>}
        {mission && <div className="modal" onClick={() => setMission(null)}>
          <div className="mcard center" onClick={e => e.stopPropagation()}>
            <div className="qbig">🏆</div>
            <h2>Echt gedaan! Real Dutch, real street.</h2>
            <p className="lead">That's the whole point of the app. Proud of you.</p>
            <div className="big"><div><b>+{mission.r.xp}</b>XP</div><div><b>{getState().streak}</b>days 🔥</div></div>
            {mission.r.sticker && <div className="reward pop">✨ Sticker: {mission.r.sticker.emoji} <b>{mission.r.sticker.nl}</b> = {mission.r.sticker.en}</div>}
            {mission.r.levelUp && <div className="reward pop">🎉 Level {mission.r.levelUp}!{mission.r.outfit ? ` New outfit: ${mission.r.outfit.emoji} ${mission.r.outfit.en}` : ''}</div>}
            <button className="cta full" onClick={() => setMission(null)}>Lekker!</button>
          </div>
        </div>}
      </>}
    </VarsProvider>
  );
}
