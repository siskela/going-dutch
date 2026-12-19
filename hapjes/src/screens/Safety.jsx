import { NOT_BEFORE_ONE, STARTING, ALLERGEN_RULES, CALL_112, CALL_GP, MILD_NOTE, DISCLAIMER } from '../data/safety.js';
import { settings, useStore } from '../lib/store.js';

export const telHref = n => `tel:${n.replace(/[^\d+]/g, '')}`;

/** The red-flag block: used on the Safety tab and (compact) in the log sheet. */
export function RedFlags({ onAddGp, compact }) {
  const gp = settings().gpPhone;
  return (
    <section className={'redflags' + (compact ? ' compact' : '')} aria-label="Red flags">
      <p className="disclaimer">{DISCLAIMER}</p>
      <div className="rf-block rf-112">
        <div className="rf-title">🚨 {CALL_112.title}</div>
        <ul className="flag-list">{CALL_112.items.map(f => <li key={f.t}><span>{f.e}</span>{f.t}</li>)}</ul>
        <a className="btn danger-solid big wide" href="tel:112">📞 Call 112</a>
      </div>
      <div className="rf-block rf-gp">
        <div className="rf-title">🩺 {CALL_GP.title}</div>
        <ul className="flag-list">{CALL_GP.items.map(f => <li key={f.t}><span>{f.e}</span>{f.t}</li>)}</ul>
        {gp ? <a className="btn amber-solid big wide" href={telHref(gp)}>📞 Call GP</a>
          : onAddGp && <button className="btn ghost big wide" onClick={onAddGp}>Add your GP's number</button>}
      </div>
      <p className="rf-mild">👄 {MILD_NOTE}</p>
    </section>
  );
}

export default function Safety({ ctx }) {
  const baby = useStore().household?.baby_name || 'your baby';
  return (
    <div className="screen">
      <header className="screen-head"><h1>Safety</h1></header>

      <div className="card"><RedFlags onAddGp={() => ctx.open({ type: 'settings' })} /></div>

      <div className="card">
        <div className="card-title">🚫 Not before age 1</div>
        <ul className="nb-list">
          {NOT_BEFORE_ONE.map(x => <li key={x.t}><span>{x.e}</span><div><b>{x.t}</b>{x.d && <small>{x.d}</small>}</div></li>)}
        </ul>
      </div>

      <div className="card">
        <div className="card-title">🥄 How to start</div>
        <ul className="plain">{STARTING.map(x => <li key={x}>{x}</li>)}</ul>
      </div>

      <div className="card">
        <div className="card-title">🥜 Peanut & egg</div>
        <ul className="plain">{ALLERGEN_RULES.map(x => <li key={x}>{x}</li>)}</ul>
      </div>

      <p className="source">Based on Voedingscentrum guidance (voedingscentrum.nl/eerstehapjes). Advice changes: check there, and ask your consultatiebureau about anything specific to {baby}, like reflux.</p>
    </div>
  );
}
