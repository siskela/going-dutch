import { StatusPill, Dots } from '../components/ui.jsx';
import { REACTION, formatAge, addMonths, ageMonths } from '../lib/logic.js';
import { useStore } from '../lib/store.js';
import { fmtTime, fmtDay, ago, dayKey } from '../lib/format.js';
import { nlName } from '../data/library.js';

const NL = ({ f }) => (nlName(f) ? <span className="nl"> · {nlName(f)}</span> : null);

export default function Home({ ctx }) {
  const s = useStore();
  const { stats, sug, nudgeList, allergen, open } = ctx;
  const h = s.household;
  const now = new Date();
  const start = h.start_date ? new Date(h.start_date + 'T00:00') : null;
  const daysToStart = start ? Math.ceil((start - now) / 86400000) : 0;
  const reacted = s.foods.filter(f => !f.archived && stats[f.id]?.status === 'reacted');
  const today = [...s.logs.filter(l => dayKey(l.fed_at) === dayKey(now)).map(l => ({ ...l, kind: 'log', t: l.fed_at })),
                 ...s.reflux.filter(r => dayKey(r.at) === dayKey(now)).map(r => ({ ...r, kind: 'reflux', t: r.at }))]
    .sort((a, b) => new Date(b.t) - new Date(a.t));
  const food = id => s.foods.find(f => f.id === id);
  const eightMo = addMonths(h.birth_date, 8);
  const age = ageMonths(h.birth_date, now);

  return (
    <div className="screen">
      <header className="home-head">
        <div>
          <h1>{h.baby_name}</h1>
          <div className="muted">{formatAge(h.birth_date, now)} old</div>
        </div>
        <button className="icon-btn" onClick={() => open({ type: 'settings' })} aria-label="Settings">⚙️</button>
      </header>

      {daysToStart > 0 && (
        <div className="card soft">
          <b>🥄 Practice bites start in {daysToStart} day{daysToStart > 1 ? 's' : ''}</b>
          <div className="muted">Planned for {fmtDay(start)}. Have a look at the Safety tab and the food list in the meantime.</div>
        </div>
      )}

      {reacted.map(f => (
        <button key={f.id} className="alert red" onClick={() => open({ type: 'food', id: f.id })}>
          <b>🔴 {f.name}: paused</b>
          <div>Possible reaction logged. Ask your GP or consultatiebureau before offering it again.</div>
        </button>
      ))}

      {allergen.filter(a => a.active).length > 0 && (
        <div className="card">
          <div className="card-title">🥜 Allergens this week</div>
          {allergen.filter(a => a.active).map(a => (
            <div key={a.food.id} className="allergen-line">
              <span className={a.doneThisWeek ? 'check-on' : 'check-off'}>{a.doneThisWeek ? '✓' : '○'}</span>
              <span className="grow">{a.food.name}</span>
              {a.doneThisWeek ? <small className="muted">done</small>
                : <button className="btn small primary" onClick={() => open({ type: 'log', foodId: a.food.id })}>Log</button>}
            </div>
          ))}
          {allergen.some(a => a.missedLastWeek) && (
            <p className="warn">⚠️ Missed last week: {allergen.filter(a => a.missedLastWeek).map(a => a.food.name).join(' & ')}. Keep giving both every week until her first birthday.</p>
          )}
        </div>
      )}

      <div className="card">
        <div className="card-title">🍽️ What to try next</div>
        {sug.continueWith && (
          <div className="next-item continue">
            <span className="food-emoji big">{sug.continueWith.emoji}</span>
            <div className="grow">
              <b>Keep going with {sug.continueWith.name}</b><NL f={sug.continueWith} />
              <div className="muted">Day {sug.continueDay} of {ctx.settings.newFoodGapDays}. One new food at a time keeps reactions traceable.</div>
            </div>
            <button className="btn primary" onClick={() => open({ type: 'log', foodId: sug.continueWith.id })}>Log</button>
          </div>
        )}
        {sug.next ? (
          <div className={'next-item' + (sug.continueWith ? ' later' : '')}>
            <span className="food-emoji big">{sug.next.emoji}</span>
            <div className="grow">
              <b>{sug.continueWith ? 'Then: ' : 'Next new food: '}{sug.next.name}</b><NL f={sug.next} />
              {sug.next.weekly && <div className="tag-line">Allergen · introduce before {fmtDay(eightMo)}{age >= 7 ? ' ⏰' : ''}</div>}
              {sug.next.tip && <div className="muted small">{sug.next.tip}</div>}
            </div>
            {!sug.continueWith && <button className="btn primary" onClick={() => open({ type: 'log', foodId: sug.next.id })}>Log</button>}
          </div>
        ) : !sug.continueWith && <p className="muted">Nothing new to suggest at {age} months. Add foods in the Foods tab, or check the order there.</p>}
        {!sug.allergenReady && sug.allergenDue && (
          <p className="hint">🥜 Peanut & egg come up after {ctx.settings.allergenAfter} vegetables/fruits ({sug.allergensLeft} to go). Aim to introduce both before {fmtDay(eightMo)}.</p>
        )}
        {sug.upcoming.length > 0 && <div className="upcoming">After that: {sug.upcoming.map(f => `${f.emoji} ${f.name}`).join(' · ')}</div>}
      </div>

      {nudgeList.length > 0 && (
        <div className="card">
          <div className="card-title">🔁 Offer again</div>
          <p className="muted small">Not keen last time. Babies often need many tries, so keep offering.</p>
          {nudgeList.slice(0, 3).map(f => (
            <button key={f.id} className="nudge" onClick={() => open({ type: 'log', foodId: f.id })}>
              <span className="food-emoji">{f.emoji}</span>
              <span className="grow">{f.name}<NL f={f} /><small> · {stats[f.id].tries} tries · last {ago(stats[f.id].lastAt)}</small></span>
              <Dots scores={stats[f.id].scores} max={6} />
            </button>
          ))}
        </div>
      )}

      <div className="big-actions">
        <button className="btn primary big" onClick={() => open({ type: 'log' })}>🥄 Log a feed</button>
        <button className="btn reflux big" onClick={() => open({ type: 'reflux' })}>🌙 Log reflux</button>
      </div>

      <div className="card">
        <div className="card-title">Today</div>
        {!today.length && <p className="muted">Nothing logged yet today.</p>}
        <ul className="log-list">
          {today.map(e => e.kind === 'log' ? (
            <li key={e.id} onClick={() => open({ type: 'log', log: e })}>
              <div className="log-line">
                <span>{food(e.food_id)?.emoji}</span>
                <span className="grow"><b>{food(e.food_id)?.name}</b><small> · {fmtTime(e.t)} · {e.spoons ?? '?'} sp · {e.fed_by}</small></span>
                <span>{(e.reactions || []).map(k => REACTION[k]?.e).join('')}</span>
              </div>
              {e.notes && <div className="log-note">{e.notes}</div>}
            </li>
          ) : (
            <li key={e.id} className="reflux-li" onClick={() => open({ type: 'reflux', entry: e })}>
              <div className="log-line"><span>🌙</span><span className="grow"><b>Reflux</b><small> · {fmtTime(e.t)} · {e.severity}</small></span></div>
              {e.notes && <div className="log-note">{e.notes}</div>}
            </li>
          ))}
        </ul>
      </div>
      {reacted.length === 0 && s.foods.length > 0 && <div className="legend"><StatusPill status="new" short /> <StatusPill status="trying" short /> <StatusPill status="accepted" short /> <StatusPill status="reacted" short /></div>}
    </div>
  );
}
