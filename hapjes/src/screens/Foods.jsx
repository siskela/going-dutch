import { useState } from 'react';
import { StatusPill, Dots } from '../components/ui.jsx';
import { CATEGORIES, nlName } from '../data/library.js';
import { STATUS } from '../lib/logic.js';
import { useStore, reorderFoods } from '../lib/store.js';

export default function Foods({ ctx }) {
  const s = useStore();
  const { stats, open } = ctx;
  const [filter, setFilter] = useState('all');
  const [view, setView] = useState('order'); // order | category
  const [reorder, setReorder] = useState(false);
  const [showHidden, setShowHidden] = useState(false);

  const all = [...s.foods].sort((a, b) => a.sort_order - b.sort_order);
  const visible = all.filter(f => (showHidden ? f.archived : !f.archived)).filter(f => filter === 'all' || stats[f.id]?.status === filter);
  const counts = Object.fromEntries(Object.keys(STATUS).map(k => [k, all.filter(f => !f.archived && stats[f.id]?.status === k).length]));

  function move(food, dir) {
    const list = all.filter(f => !f.archived);
    const i = list.findIndex(f => f.id === food.id), j = i + dir;
    if (j < 0 || j >= list.length) return;
    const a = list[i], b = list[j];
    const same = a.sort_order === b.sort_order;
    reorderFoods([{ ...a, sort_order: b.sort_order + (same ? dir : 0) }, { ...b, sort_order: a.sort_order }]);
  }

  const row = f => (
    <div key={f.id} className="food-row">
      <button className="food-row-main" onClick={() => open({ type: 'food', id: f.id })}>
        <span className="food-emoji">{f.emoji}</span>
        <span className="grow">
          <b>{f.name}</b>{nlName(f) && <span className="nl"> · {nlName(f)}</span>}
          <span className="food-meta"><StatusPill status={stats[f.id]?.status} short />{stats[f.id]?.tries > 0 && <small>{stats[f.id].tries}×</small>}{f.weekly && <small className="tag">weekly</small>}{f.min_months > 4 && <small className="muted">{f.min_months}m+</small>}</span>
        </span>
        {stats[f.id]?.scores.length > 0 && <Dots scores={stats[f.id].scores} max={6} />}
      </button>
      {reorder && <span className="move"><button onClick={() => move(f, -1)} aria-label="Move up">▲</button><button onClick={() => move(f, 1)} aria-label="Move down">▼</button></span>}
    </div>
  );

  return (
    <div className="screen">
      <header className="screen-head">
        <h1>Foods</h1>
        <button className="btn small primary" onClick={() => open({ type: 'newFood' })}>＋ Add food</button>
      </header>
      <div className="chips">
        <button className={filter === 'all' ? 'chip on' : 'chip'} onClick={() => setFilter('all')}>All</button>
        {Object.entries(STATUS).map(([k, v]) => (
          <button key={k} className={filter === k ? 'chip on' : 'chip'} onClick={() => setFilter(k)}>{v.e} {v.short || v.l} <small>{counts[k]}</small></button>
        ))}
      </div>
      <div className="toolbar">
        <button className={'link' + (view === 'order' ? ' on' : '')} onClick={() => setView('order')}>Suggested order</button>
        <button className={'link' + (view === 'category' ? ' on' : '')} onClick={() => { setView('category'); setReorder(false); }}>By category</button>
        <span className="grow" />
        {view === 'order' && !showHidden && filter === 'all' && <button className="link" onClick={() => setReorder(r => !r)}>{reorder ? 'Done' : '↕ Reorder'}</button>}
      </div>

      {view === 'order'
        ? <div className="card flush">{visible.map(row)}{!visible.length && <p className="muted pad">Nothing here.</p>}</div>
        : Object.entries(CATEGORIES).map(([k, c]) => {
          const items = visible.filter(f => f.category === k);
          return items.length ? <div key={k}><div className="section-label">{c.emoji} {c.label}</div><div className="card flush">{items.map(row)}</div></div> : null;
        })}

      <button className="link center" onClick={() => setShowHidden(x => !x)}>{showHidden ? '← Back to library' : `Hidden foods (${all.filter(f => f.archived).length})`}</button>
    </div>
  );
}
