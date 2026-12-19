import { createPortal } from 'react-dom';
import { useEffect } from 'react';
import { REACTION, REFLUX_SYMPTOMS, STATUS, allStats, groupLogs, isConcern, allergenWeeks, refluxAfter, formatAge } from '../lib/logic.js';
import { nlName } from '../data/library.js';
import { DISCLAIMER } from '../data/safety.js';
import { fmtDate, fmtDateTime, fmtDay, fmtTime } from '../lib/format.js';

const SYM = Object.fromEntries(REFLUX_SYMPTOMS.map(r => [r.k, r.l]));
const reactText = l => (l.reactions || []).map(k => REACTION[k]?.l).join(', ') || '–';

/**
 * A print-ready report for the consultatiebureau / GP. Shown as a preview first;
 * "Save as PDF" opens the phone's print dialog, where you pick "Save as PDF".
 */
export default function Report({ household, foods, logs, reflux, from, onClose }) {
  useEffect(() => {
    document.body.classList.add('printing');
    return () => document.body.classList.remove('printing');
  }, []);
  const inRange = d => !from || new Date(d) >= from;
  const L = logs.filter(l => inRange(l.fed_at)).sort((a, b) => new Date(a.fed_at) - new Date(b.fed_at));
  const R = reflux.filter(r => inRange(r.at));
  const stats = allStats(foods, logs); // statuses use the full history
  const food = id => foods.find(f => f.id === id);
  const tried = foods.filter(f => stats[f.id]?.tries).sort((a, b) => stats[a.id].firstAt - stats[b.id].firstAt);
  const concerns = L.filter(l => isConcern(l, food(l.food_id)));
  const flagged = (l) => (l.reactions || []).some(k => REACTION[k]?.concern || REACTION[k]?.mild);
  const otherSymptoms = L.filter(l => flagged(l) && !isConcern(l, food(l.food_id)));
  const by = groupLogs(logs);
  const weeks = allergenWeeks({ foods, logs, birthDate: household.birth_date, maxWeeks: 12 });
  const count = s => tried.filter(f => stats[f.id].status === s).length;
  const liked = f => { const sc = stats[f.id].scores.slice(-5); return sc.length ? `${sc.filter(x => x >= 1).length}/${sc.length} liked` : '–'; };
  const first = L[0]?.fed_at;

  return createPortal(
    <div className="report-wrap">
      <div className="report-bar no-print">
        <button className="btn ghost" onClick={onClose}>← Back</button>
        <button className="btn primary grow" onClick={() => window.print()}>🖨️ Save as PDF / print</button>
      </div>
      <p className="report-help no-print">In the print screen, choose <b>Save as PDF</b> as the printer. Then share the file or show it on your phone.</p>

      <article className="report">
        <header>
          <h1>{household.baby_name}: first foods</h1>
          <div className="r-meta">
            Born {fmtDate(household.birth_date)} · {formatAge(household.birth_date)} today
            {household.start_date && <> · solids from {fmtDate(household.start_date)}</>}<br />
            Period: {from ? `${fmtDate(from)} – today` : first ? `${fmtDate(first)} – today` : 'no entries yet'} · made {fmtDateTime(new Date())}
          </div>
        </header>

        <section className="r-summary">
          <div><b>{tried.length}</b> foods tried</div>
          <div><b>{count('accepted')}</b> accepted</div>
          <div><b>{count('trying')}</b> still trying</div>
          <div><b>{count('reacted')}</b> paused</div>
          <div><b>{L.length}</b> feeds logged</div>
          <div><b>{R.length}</b> reflux episodes</div>
        </section>

        <h2>Possible reactions</h2>
        {!concerns.length ? <p>None logged in this period.</p> : (
          <table><thead><tr><th>When</th><th>Food</th><th>What we saw</th><th>We think</th><th>Notes</th></tr></thead>
            <tbody>{concerns.map(l => (
              <tr key={l.id}><td>{fmtDateTime(l.fed_at)}</td><td>{food(l.food_id)?.name}<br /><i>{nlName(food(l.food_id))}</i></td><td>{reactText(l)}</td><td>{l.cause === 'unsure' ? 'not sure' : l.cause}</td><td>{l.notes}</td></tr>
            ))}</tbody></table>
        )}
        {otherSymptoms.length > 0 && <>
          <h3>Symptoms we put down to reflux or skin irritation</h3>
          <table><tbody>{otherSymptoms.map(l => (
            <tr key={l.id}><td>{fmtDateTime(l.fed_at)}</td><td>{food(l.food_id)?.name}</td><td>{reactText(l)}</td><td>{l.cause === 'reflux' ? 'reflux' : 'mild / skin'}</td><td>{l.notes}</td></tr>
          ))}</tbody></table>
        </>}

        <h2>Peanut & egg (weekly)</h2>
        {!weeks.length ? <p>Not introduced yet.</p> : weeks.map(w => (
          <p key={w.food.id}><b>{w.food.name}</b>{nlName(w.food) && <i> · {nlName(w.food)}</i>}: first given {fmtDate(stats[w.food.id].firstAt)}. Weeks given: {w.weeks.filter(x => x.count).length} of last {w.weeks.length}.<br />
            <span className="r-weeks">{[...w.weeks].reverse().map(x => `${fmtDay(x.start)} ${x.count ? '✓' : x.current ? '…' : '✗'}`).join('  ·  ')}</span></p>
        ))}

        <h2>Foods tried</h2>
        <table><thead><tr><th>Food</th><th>Dutch</th><th>Status</th><th>Tries</th><th>First</th><th>Last</th><th>Recent</th><th>Reflux ≤2h</th></tr></thead>
          <tbody>{tried.map(f => { const rf = refluxAfter(by[f.id] || [], reflux); return (
            <tr key={f.id}><td>{f.name}</td><td>{nlName(f)}</td><td>{STATUS[stats[f.id].status].short || STATUS[stats[f.id].status].l}</td><td>{stats[f.id].tries}</td><td>{fmtDay(stats[f.id].firstAt)}</td><td>{fmtDay(stats[f.id].lastAt)}</td><td>{liked(f)}</td><td>{rf.hit}/{rf.of}</td></tr>
          ); })}</tbody></table>
        <p className="r-small">“Recent” = how many of the last 5 tries she liked (loved it or neutral). “Reflux ≤2h” = feeds followed by a logged reflux episode within 2 hours.</p>

        <h2>Reflux episodes</h2>
        <p>{R.length} in this period: {['mild', 'moderate', 'severe'].map(s => `${R.filter(r => r.severity === s).length} ${s}`).join(', ')}.
          {L.length > 0 && <> Overall, {refluxAfter(L, reflux).hit} of {L.length} feeds were followed by reflux within 2 h.</>}</p>

        <h2>Full log</h2>
        <table className="r-log"><thead><tr><th>When</th><th>What</th><th>Spoons</th><th>Reaction</th><th>Notes</th></tr></thead>
          <tbody>{[...L.map(l => ({ t: l.fed_at, l })), ...R.map(r => ({ t: r.at, r }))].sort((a, b) => new Date(a.t) - new Date(b.t)).map(e => e.l ? (
            <tr key={e.l.id}><td>{fmtDate(e.t)} {fmtTime(e.t)}</td><td>{food(e.l.food_id)?.name} <i>{nlName(food(e.l.food_id))}</i></td><td>{e.l.spoons ?? ''}</td><td>{reactText(e.l)}</td><td>{e.l.notes}</td></tr>
          ) : (
            <tr key={e.r.id} className="r-reflux"><td>{fmtDate(e.t)} {fmtTime(e.t)}</td><td>Reflux ({e.r.severity})</td><td></td><td>{(e.r.symptoms || []).map(k => SYM[k] || k).join(', ')}</td><td>{e.r.notes}</td></tr>
          ))}</tbody></table>

        <footer>Kept by {household.baby_name}'s parents in the Eerste Hapjes app. {DISCLAIMER}</footer>
      </article>
    </div>,
    document.body
  );
}
