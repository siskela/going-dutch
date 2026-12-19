import { NOT_BEFORE_ONE, STARTING, ALLERGEN_RULES, RED_FLAGS } from '../data/safety.js';
import { settings, useStore } from '../lib/store.js';

export default function Safety({ ctx }) {
  const gp = settings().gpPhone;
  const baby = useStore().household?.baby_name || 'your baby';
  return (
    <div className="screen">
      <header className="screen-head"><h1>Safety</h1></header>

      <div className="card red-card">
        <div className="card-title">🚨 Call your GP or 112 if you see</div>
        <ul className="flag-list">
          {RED_FLAGS.map(f => <li key={f.t}><span>{f.e}</span>{f.t}</li>)}
        </ul>
        <div className="call-row">
          <a className="btn danger-solid big" href="tel:112">📞 112</a>
          {gp ? <a className="btn ghost big" href={`tel:${gp.replace(/[^\d+]/g, '')}`}>📞 GP</a>
            : <button className="btn ghost big" onClick={() => ctx.open({ type: 'settings' })}>Add GP number</button>}
        </div>
        <p className="hint">Breathing trouble or a swelling face/lips: 112. Outside GP hours, call the huisartsenpost.</p>
      </div>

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
