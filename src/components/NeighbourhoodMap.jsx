import React from 'react';
import { UNITS, COMING_SOON, unitUnlocked } from '../lib/content.js';

// Illustrated map. Unit places fill the first slots, planned places the rest.
const SLOTS = [[72, 66], [186, 56], [296, 80], [66, 236], [182, 228], [298, 236], [300, 152], [66, 150], [186, 150]];
export default function NeighbourhoodMap({ done, onPick }) {
  const places = [
    ...UNITS.map(u => ({ id: u.place.id, emoji: u.place.emoji, label: u.place.nameNl, unit: u, open: unitUnlocked(u, done), full: u.lessons.every(l => done[l.id]) })),
    ...COMING_SOON.map(p => ({ id: p.id, emoji: p.emoji, label: p.nameNl, soon: true }))
  ].slice(0, SLOTS.length);
  return (
    <svg viewBox="0 0 360 290" className="map" role="group" aria-label="Your neighbourhood">
      <rect width="360" height="290" rx="22" fill="var(--grass)" />
      <path d="M-10 168 C 80 150, 140 190, 220 170 S 330 150, 370 168 L370 190 C 330 175, 280 195, 220 192 S 80 172, -10 190 Z" fill="var(--canal)" />
      <path d="M0 176 C 80 160, 140 198, 220 180 S 330 162, 360 176" stroke="#fff" strokeOpacity=".35" strokeWidth="2" fill="none" strokeDasharray="6 8" />
      <path d="M40 0 L40 290 M0 112 L360 112 M250 0 L250 290 M0 258 L360 258" stroke="var(--road)" strokeWidth="14" />
      <rect x="32" y="160" width="16" height="38" fill="#b07a4a" /><rect x="242" y="160" width="16" height="38" fill="#b07a4a" />
      {[[124, 22], [124, 262], [342, 200], [14, 104], [236, 128], [124, 130]].map(([x, y], i) => <g key={i}><circle cx={x} cy={y} r="11" fill="#2f9e44" /><circle cx={x - 3} cy={y - 3} r="4" fill="#fff" opacity=".18" /></g>)}
      <g transform="translate(170 130)"><text fontSize="26" textAnchor="middle">🏠</text><text y="14" fontSize="10" textAnchor="middle" className="mapl">Thuis</text></g>
      {places.map((p, i) => {
        const [x, y] = SLOTS[i];
        const cls = p.soon ? 'soon' : !p.open ? 'locked' : p.full ? 'full' : 'open';
        const click = p.unit && p.open ? () => onPick(p.unit) : p.unit ? () => onPick(p.unit, true) : undefined;
        return (
          <g key={p.id} className={'place ' + cls} transform={`translate(${x} ${y})`} onClick={click} role={p.unit ? 'button' : undefined} tabIndex={p.unit ? 0 : undefined}
            onKeyDown={e => { if (click && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); click(); } }} aria-label={p.label + (p.soon ? ', coming soon' : !p.open ? ', locked' : '')}>
            <circle r="27" className="pc" />
            <text y="9" fontSize="25" textAnchor="middle" style={{ opacity: p.open ? 1 : 0.45 }}>{p.emoji}</text>
            {!p.soon && !p.open && <text x="17" y="-14" fontSize="14">🔒</text>}
            {p.full && <text x="17" y="-14" fontSize="14">⭐</text>}
            <text y="44" fontSize="11" textAnchor="middle" className="mapl">{p.label}</text>
            {p.soon && <text y="57" fontSize="9" textAnchor="middle" className="mapl soonl">binnenkort</text>}
          </g>
        );
      })}
    </svg>
  );
}
