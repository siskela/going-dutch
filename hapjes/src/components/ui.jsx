import { useEffect, useState } from 'react';
import { STATUS } from '../lib/logic.js';
import { backend } from '../lib/store.js';

export function Sheet({ title, onClose, children, footer }) {
  useEffect(() => {
    const k = e => e.key === 'Escape' && onClose();
    addEventListener('keydown', k);
    document.body.classList.add('noscroll');
    return () => { removeEventListener('keydown', k); document.body.classList.remove('noscroll'); };
  }, [onClose]);
  return (
    <div className="sheet-wrap" onClick={onClose}>
      <div className="sheet" role="dialog" aria-label={title} onClick={e => e.stopPropagation()}>
        <div className="sheet-head">
          <h2>{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close">✕</button>
        </div>
        <div className="sheet-body">{children}</div>
        {footer && <div className="sheet-foot">{footer}</div>}
      </div>
    </div>
  );
}

export function Seg({ options, value, onChange, small }) {
  return (
    <div className={'seg' + (small ? ' small' : '')} role="radiogroup">
      {options.map(o => {
        const v = typeof o === 'string' ? o : o.v, l = typeof o === 'string' ? o : o.l;
        return <button key={v} role="radio" aria-checked={value === v} className={value === v ? 'on' : ''} onClick={() => onChange(v)}>{l}</button>;
      })}
    </div>
  );
}

export function Stepper({ value, onChange, step = 1, min = 0, max = 50, unit }) {
  const v = Number(value) || 0;
  return (
    <div className="stepper">
      <button onClick={() => onChange(Math.max(min, v - step))} aria-label="Less">−</button>
      <div className="stepper-val">{v}<small>{unit}</small></div>
      <button onClick={() => onChange(Math.min(max, v + step))} aria-label="More">+</button>
    </div>
  );
}

export const StatusPill = ({ status, short }) => {
  const s = STATUS[status] || STATUS.new;
  return <span className={'pill ' + s.cls}>{s.e} {short ? (s.short || s.l) : s.l}</span>;
};

/** Acceptance dots, oldest → newest: red = rejected, amber = so-so, green = liked. */
export function Dots({ scores, max = 12 }) {
  const s = scores.slice(-max);
  return (
    <span className="dots" aria-label={`Last ${s.length} tries`}>
      {s.map((x, i) => <i key={i} className={x >= 1.5 ? 'd-love' : x >= 1 ? 'd-ok' : x >= 0 ? 'd-meh' : 'd-no'} />)}
    </span>
  );
}

export const Trend = ({ trend }) =>
  trend === 'up' ? <span className="trend up">↗ warming up</span>
  : trend === 'down' ? <span className="trend down">↘ less keen lately</span>
  : trend === 'flat' ? <span className="trend">→ steady</span> : null;

export function Photo({ path, className }) {
  const [url, setUrl] = useState('');
  useEffect(() => { let live = true; backend?.photoUrl(path).then(u => live && setUrl(u)).catch(() => {}); return () => { live = false; }; }, [path]);
  return url ? <a href={url} target="_blank" rel="noreferrer"><img className={className || 'photo'} src={url} alt="Feeding photo" loading="lazy" /></a> : <div className={(className || 'photo') + ' photo-ph'}>📷</div>;
}

export const Field = ({ label, children, hint }) => (
  <label className="field"><span className="field-label">{label}</span>{children}{hint && <span className="hint">{hint}</span>}</label>
);
