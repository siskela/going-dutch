import { useEffect, useMemo, useState } from 'react';
import { useStore, boot, settings } from './lib/store.js';
import { readJoinLink } from './lib/backend.js';
import { allStats, suggest, nudges, allergenWeeks } from './lib/logic.js';
import { ConfigScreen, AuthScreen, OnboardScreen } from './screens/Setup.jsx';
import Home from './screens/Home.jsx';
import Foods from './screens/Foods.jsx';
import History from './screens/History.jsx';
import Safety from './screens/Safety.jsx';
import Settings from './screens/Settings.jsx';
import LogSheet from './components/LogSheet.jsx';
import RefluxSheet from './components/RefluxSheet.jsx';
import FoodDetail from './components/FoodDetail.jsx';

const join = readJoinLink();
const TABS = [
  { k: 'home', l: 'Home', e: '🏠' },
  { k: 'foods', l: 'Foods', e: '🥦' },
  { k: 'log', l: 'Log', e: '＋' },
  { k: 'history', l: 'History', e: '📅' },
  { k: 'safety', l: 'Safety', e: '🛡️' }
];

export default function App() {
  const s = useStore();
  const [tab, setTab] = useState('home');
  const [modal, setModal] = useState(null);
  const [tick, setTick] = useState(0);
  useEffect(() => { boot(); const i = setInterval(() => setTick(t => t + 1), 60000); return () => clearInterval(i); }, []);
  useEffect(() => { window.scrollTo(0, 0); }, [tab]);

  const ctx = useMemo(() => {
    if (!s.household) return null;
    const stats = allStats(s.foods, s.logs);
    const st = settings();
    const now = new Date();
    return {
      stats, settings: st,
      sug: suggest({ foods: s.foods, stats, birthDate: s.household.birth_date, settings: st, now }),
      nudgeList: nudges({ foods: s.foods, stats, now }),
      allergen: allergenWeeks({ foods: s.foods, logs: s.logs, birthDate: s.household.birth_date, now }),
      open: setModal
    };
  }, [s.household, s.foods, s.logs, tick]);

  if (s.phase === 'boot') return <div className="setup"><div className="setup-logo spin">🥄</div></div>;
  if (s.phase === 'config') return <ConfigScreen />;
  if (s.phase === 'auth') return <AuthScreen join={join} />;
  if (s.phase === 'onboard') return <OnboardScreen join={join} />;
  if (!ctx) return null;

  const close = () => setModal(null);
  const suggestion = ctx.sug.continueWith || ctx.sug.next;
  const Screen = { home: Home, foods: Foods, history: History, safety: Safety }[tab];

  return (
    <div className="app">
      <SyncBar />
      <main><Screen ctx={ctx} /></main>
      <nav className="tabbar">
        {TABS.map(t => t.k === 'log'
          ? <button key={t.k} className="fab" onClick={() => setModal({ type: 'log' })} aria-label="Log a feed">＋</button>
          : <button key={t.k} className={tab === t.k ? 'on' : ''} onClick={() => setTab(t.k)}><span>{t.e}</span>{t.l}</button>)}
      </nav>

      {modal?.type === 'log' && <LogSheet key={modal.log?.id || modal.foodId || 'new'} foodId={modal.foodId} log={modal.log} stats={ctx.stats} suggestion={suggestion} onClose={close} />}
      {modal?.type === 'reflux' && <RefluxSheet entry={modal.entry} onClose={close} />}
      {modal?.type === 'food' && <FoodDetail foodId={modal.id} onClose={close} onLog={id => setModal({ type: 'log', foodId: id })} onEditLog={l => setModal({ type: 'log', log: l })} />}
      {modal?.type === 'newFood' && <FoodDetail onClose={close} startEditing />}
      {modal?.type === 'settings' && <Settings onClose={close} />}
      <Toast />
    </div>
  );
}

function SyncBar() {
  const s = useStore();
  const pending = s.outbox.length;
  if (s.online && (s.live || s.outbox === undefined) && !pending) return null;
  const msg = !s.online ? `Offline${pending ? ` · ${pending} change${pending > 1 ? 's' : ''} waiting to sync` : ' · showing saved data'}`
    : pending ? `Syncing ${pending} change${pending > 1 ? 's' : ''}…` : 'Reconnecting…';
  return <div className={'syncbar' + (!s.online ? ' off' : '')}>{msg}</div>;
}

function Toast() {
  const { toast } = useStore();
  return toast ? <div className={'toast ' + toast.kind} role="status">{toast.msg}</div> : null;
}
