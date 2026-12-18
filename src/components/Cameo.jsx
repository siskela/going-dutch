import React, { useMemo } from 'react';
import { REWARDS } from '../lib/content.js';
import { useT } from './ui.jsx';

const LINES = [
  ['{baby}', 'Gaaa! 👶'], ['{dog}', 'Woef! Wandelen?'], ['{baby}', 'Bla bla… 🍼'], ['{dog}', 'Mag ik ook kaas?'],
  ['{baby}', '*slaapt* 💤'], ['{dog}', 'Koekje? Koekje!'], ['{baby}', 'Mama, praat Nederlands!'], ['{dog}', 'Ik ben heel lief, hè.']
];
export default function Cameo({ wear, onClick }) {
  const T = useT();
  const line = useMemo(() => LINES[Math.random() * LINES.length | 0], []);
  const b = REWARDS.outfits.baby.find(o => o.id === wear?.baby), d = REWARDS.outfits.dog.find(o => o.id === wear?.dog);
  return (
    <button className="cameo" onClick={onClick} aria-label="Dress up">
      <div className="duo">
        <span className="pal"><span className="big">👶</span>{b && <span className="acc">{b.emoji}</span>}<small>{T('{baby}')}</small></span>
        <span className="pal"><span className="big">🐩</span>{d && <span className="acc">{d.emoji}</span>}<small>{T('{dog}')}</small></span>
      </div>
      <div className="bubble"><b>{T(line[0])}:</b> {T(line[1])}</div>
      <span className="small">Tap to dress them up</span>
    </button>
  );
}
