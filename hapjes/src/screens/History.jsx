import { useMemo, useState } from 'react';
import { Seg, Photo, Sheet } from '../components/ui.jsx';
import Report from '../components/Report.jsx';
import { toCsv, download } from '../lib/export.js';
import { nlName } from '../data/library.js';
import { REACTIONS, REACTION, REFLUX_SYMPTOMS, groupLogs, refluxAfter, allergenWeeks, isConcern } from '../lib/logic.js';
import { useStore } from '../lib/store.js';
import { fmtDate, fmtTime, fmtDay, dayKey } from '../lib/format.js';

const SYM = Object.fromEntries(REFLUX_SYMPTOMS.map(r => [r.k, r]));

export default function History({ ctx }) {
  const s = useStore();
  const { open } = ctx;
  const [tab, setTab] = useState('timeline');
  const [limit, setLimit] = useState(14);
  const [foodF, setFoodF] = useState('');
  const [reactF, setReactF] = useState('');
  const [exporting, setExporting] = useState(false);
  const [report, setReport] = useState(null);
  const food = id => s.foods.find(f => f.id === id);
  const triedFoods = useMemo(() => {
    const ids = new Set(s.logs.map(l => l.food_id));
    return s.foods.filter(f => ids.has(f.id)).sort((a, b) => a.name.localeCompare(b.name));
  }, [s.logs, s.foods]);

  const days = useMemo(() => {
    const logMatch = l => (!foodF || l.food_id === foodF) && (!reactF || reactF === 'feeds' || (reactF === 'concern' ? isConcern(l, food(l.food_id)) || (l.reactions || []).some(k => REACTION[k]?.concern || REACTION[k]?.mild) : (l.reactions || []).includes(reactF)));
    const showReflux = !foodF && (!reactF || reactF === 'reflux');
    const items = [...(reactF === 'reflux' ? [] : s.logs.filter(logMatch).map(l => ({ ...l, kind: 'log', t: l.fed_at }))), ...(showReflux ? s.reflux.map(r => ({ ...r, kind: 'reflux', t: r.at })) : [])]
      .sort((a, b) => new Date(b.t) - new Date(a.t));
    const by = new Map();
    for (const e of items) { const k = dayKey(e.t); if (!by.has(k)) by.set(k, []); by.get(k).push(e); }
    return [...by.values()];
  }, [s.logs, s.reflux, s.foods, foodF, reactF]);
  const filtered = foodF || reactF;
  const shown = days.reduce((a, d) => a + d.length, 0);

  const refluxTable = useMemo(() => {
    const by = groupLogs(s.logs);
    const rows = s.foods.filter(f => by[f.id]?.length).map(f => ({ f, ...refluxAfter(by[f.id], s.reflux) }))
      .map(r => ({ ...r, pct: r.of ? r.hit / r.of : 0 })).sort((a, b) => b.pct - a.pct || b.of - a.of);
    const overall = refluxAfter(s.logs, s.reflux);
    return { rows, overall };
  }, [s.logs, s.reflux, s.foods]);

  const weeks = allergenWeeks({ foods: s.foods, logs: s.logs, birthDate: s.household.birth_date, maxWeeks: 12 });

  return (
    <div className="screen">
      <header className="screen-head"><h1>History</h1><button className="btn small primary" onClick={() => setExporting(true)}>⬇️ Export</button></header>
      <Seg options={[{ v: 'timeline', l: 'Timeline' }, { v: 'reflux', l: 'Reflux vs food' }, { v: 'allergens', l: 'Allergens' }]} value={tab} onChange={setTab} />

      {tab === 'timeline' && <>
        <div className="filters">
          <select value={foodF} onChange={e => setFoodF(e.target.value)} aria-label="Filter by food">
            <option value="">All foods</option>
            {triedFoods.map(f => <option key={f.id} value={f.id}>{f.emoji} {f.name}{nlName(f) ? ` · ${nlName(f)}` : ''}</option>)}
          </select>
          <select value={reactF} onChange={e => setReactF(e.target.value)} aria-label="Filter by reaction">
            <option value="">Everything</option>
            <option value="concern">⚠️ Any symptom</option>
            {REACTIONS.map(x => <option key={x.k} value={x.k}>{x.e} {x.l}</option>)}
            <option value="feeds">🥄 Feeds only</option>
            <option value="reflux">🌙 Reflux episodes only</option>
          </select>
        </div>
        {filtered && <div className="filter-note">{shown} entr{shown === 1 ? 'y' : 'ies'} <button className="link" onClick={() => { setFoodF(''); setReactF(''); }}>Clear filters</button></div>}
        {!days.length && <p className="muted pad">{filtered ? 'Nothing matches these filters.' : 'Nothing logged yet.'}</p>}
        {days.slice(0, limit).map(items => (
          <div key={dayKey(items[0].t)}>
            <div className="section-label">{fmtDate(items[0].t)} <small className="muted">· {items.filter(i => i.kind === 'log').length} feeds{items.some(i => i.kind === 'reflux') ? ` · ${items.filter(i => i.kind === 'reflux').length} reflux` : ''}</small></div>
            <ul className="card flush log-list">
              {items.map(e => e.kind === 'log' ? (
                <li key={e.id} onClick={() => open({ type: 'log', log: e })}>
                  <div className="log-line">
                    <span>{food(e.food_id)?.emoji}</span>
                    <span className="grow"><b>{food(e.food_id)?.name || '(deleted food)'}</b><small> · {fmtTime(e.t)} · {e.spoons ?? '?'} sp · {e.fed_by}</small></span>
                    <span>{(e.reactions || []).map(k => REACTION[k]?.e).join('')}</span>
                    {e.cause === 'reflux' && <span className="tag">reflux</span>}
                  </div>
                  {e.notes && <div className="log-note">{e.notes}</div>}
                  {e.photo_path && <Photo path={e.photo_path} className="photo thumb" />}
                </li>
              ) : (
                <li key={e.id} className="reflux-li" onClick={() => open({ type: 'reflux', entry: e })}>
                  <div className="log-line">
                    <span>🌙</span>
                    <span className="grow"><b>Reflux · {e.severity}</b><small> · {fmtTime(e.t)}</small></span>
                    <span>{(e.symptoms || []).map(k => SYM[k]?.e).join('')}</span>
                  </div>
                  {e.notes && <div className="log-note">{e.notes}</div>}
                </li>
              ))}
            </ul>
          </div>
        ))}
        {days.length > limit && <button className="btn ghost center" onClick={() => setLimit(l => l + 14)}>Show older</button>}
      </>}

      {tab === 'reflux' && (
        <div className="card">
          <p className="small">How often a logged reflux episode followed within 2 hours of a feed. A food far above the average deserves a closer look. Reflux comes with or without solids, so log episodes on solid-free days too.</p>
          <div className="baseline">All feeds: <b>{refluxTable.overall.hit} of {refluxTable.overall.of}</b> {refluxTable.overall.of ? `(${Math.round(refluxTable.overall.hit / refluxTable.overall.of * 100)}%)` : ''}</div>
          <table className="rtable">
            <thead><tr><th>Food</th><th>Reflux after</th><th></th></tr></thead>
            <tbody>
              {refluxTable.rows.map(r => (
                <tr key={r.f.id} onClick={() => open({ type: 'food', id: r.f.id })}>
                  <td>{r.f.emoji} {r.f.name}</td>
                  <td>{r.hit}/{r.of}</td>
                  <td><span className="bar"><i style={{ width: `${r.pct * 100}%` }} /></span></td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="hint">Small numbers can mislead: 1 of 2 is 50% but means very little. Look for patterns over 5+ tries, and talk to your GP or consultatiebureau if one food stands out.</p>
        </div>
      )}

      {tab === 'allergens' && (
        <div className="card">
          {!weeks.length && <p className="muted">Shows a week-by-week record once peanut or egg has been introduced.</p>}
          {weeks.map(w => (
            <div key={w.food.id} className="aw">
              <div className="card-title">{w.food.emoji} {w.food.name}</div>
              <div className="aw-weeks">
                {[...w.weeks].reverse().map(x => (
                  <div key={x.start.toISOString()} className={'aw-week ' + (x.count ? 'yes' : x.current ? 'pending' : 'no')} title={`Week of ${fmtDay(x.start)}`}>
                    <span>{x.count ? '✓' : x.current ? '…' : '✕'}</span><small>{fmtDay(x.start)}</small>
                  </div>
                ))}
              </div>
            </div>
          ))}
          <p className="hint">Weeks run Monday to Sunday. Keep giving both every week until at least her first birthday ({fmtDay(new Date(new Date(s.household.birth_date).setFullYear(new Date(s.household.birth_date).getFullYear() + 1)))}).</p>
        </div>
      )}
      {exporting && <ExportSheet onClose={() => setExporting(false)} onReport={from => { setExporting(false); setReport({ from }); }} />}
      {report && <Report household={s.household} foods={s.foods} logs={s.logs} reflux={s.reflux} from={report.from} onClose={() => setReport(null)} />}
    </div>
  );
}

function ExportSheet({ onClose, onReport }) {
  const s = useStore();
  const [range, setRange] = useState('28');
  const from = range === 'all' ? null : new Date(Date.now() - Number(range) * 86400000);
  const inRange = d => !from || new Date(d) >= from;
  function csv() {
    download(`${s.household.baby_name.toLowerCase().replace(/\W+/g, '-')}-hapjes-${new Date().toISOString().slice(0, 10)}.csv`, 'text/csv;charset=utf-8',
      toCsv({ foods: s.foods, logs: s.logs.filter(l => inRange(l.fed_at)), reflux: s.reflux.filter(r => inRange(r.at)) }));
    onClose();
  }
  return (
    <Sheet title="Export for the consultatiebureau / GP" onClose={onClose}>
      <div className="section-label">Period</div>
      <Seg value={range} onChange={setRange} options={[{ v: '28', l: 'Last 4 weeks' }, { v: '91', l: '3 months' }, { v: 'all', l: 'Everything' }]} />
      <div className="export-opts">
        <button className="export-opt" onClick={() => onReport(from)}>
          <span>📄</span><div><b>PDF report</b><small>Summary, possible reactions, peanut & egg weeks, foods tried, full log. Preview first, then save as PDF.</small></div>
        </button>
        <button className="export-opt" onClick={csv}>
          <span>📊</span><div><b>CSV spreadsheet</b><small>Every feed and reflux episode, one row each. Opens in Excel, Numbers or Google Sheets.</small></div>
        </button>
      </div>
    </Sheet>
  );
}
