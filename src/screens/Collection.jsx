import React from 'react';
import { REWARDS } from '../lib/content.js';
import { setState } from '../lib/store.js';
import { useT } from '../components/ui.jsx';
import { say } from '../lib/speech.js';
import { sfx } from '../lib/sound.js';
import { levelInfo, LEVEL_NAMES, LEVEL_EN } from '../lib/game.js';
import Cheese from '../components/Cheese.jsx';

export default function Collection({ s }) {
  const T = useT();
  const lv = levelInfo(s.xp);
  const got = REWARDS.stickers.filter(x => s.stickers[x.id]).length;
  const wear = (who, id) => { sfx.tap(); setState(st => ({ ...st, wear: { ...st.wear, [who]: st.wear[who] === id ? '' : id } })); };
  return (
    <div className="page">
      <h1>Verzameling</h1>
      <h3 className="sec">Dress-up</h3>
      <p className="small">New outfits unlock every time you level up.</p>
      {['baby', 'dog'].map(who => <div key={who} className="dress">
        <div className="pal big2"><span className="big">{who === 'baby' ? '👶' : '🐩'}</span>{s.wear[who] && <span className="acc">{REWARDS.outfits[who].find(o => o.id === s.wear[who])?.emoji}</span>}<small>{T(who === 'baby' ? '{baby}' : '{dog}')}</small></div>
        <div className="outfits">{REWARDS.outfits[who].map(o => {
          const own = s.outfits[who].includes(o.id);
          return <button key={o.id} disabled={!own} className={'oft' + (s.wear[who] === o.id ? ' on' : '')} onClick={() => { wear(who, o.id); say(o.nl); }} title={own ? `${o.nl} (${o.en})` : 'Locked'}>
            <span>{own ? o.emoji : '❔'}</span><small>{own ? o.nl : '???'}</small></button>;
        })}</div>
      </div>)}
      <h3 className="sec">Stickers <span className="small">{got}/{REWARDS.stickers.length}</span></h3>
      <p className="small">Random drops after lessons and missions. Tap one to hear its Dutch name.</p>
      <div className="stickers">{REWARDS.stickers.map(x => {
        const n = s.stickers[x.id] || 0;
        return <button key={x.id} className={'stk' + (n ? '' : ' no')} disabled={!n} onClick={() => say(x.nl)}>
          <span>{n ? x.emoji : '❔'}</span><small>{n ? x.nl : '???'}</small>{n > 1 && <i>×{n}</i>}</button>;
      })}</div>
      <h3 className="sec">Cheese ladder</h3>
      <div className="ladder">{LEVEL_NAMES.map((n, i) => <div key={n} className={'rung' + (i + 1 === Math.min(lv.level, LEVEL_NAMES.length) ? ' now' : i + 1 < lv.level ? ' past' : '')}>
        <Cheese level={i + 1} pct={1} size={44} /><div><b>{i + 1}. {n}</b><span className="small">{LEVEL_EN[i]}</span></div></div>)}</div>
    </div>
  );
}
