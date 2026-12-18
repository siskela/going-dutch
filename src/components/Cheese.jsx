import React from 'react';

// A cheese wedge that grows inside each level and gets older (more orange, more holes) with each level.
const TONES = ['#fff1a8', '#ffe066', '#ffd43b', '#ffc933', '#fab005', '#f59f00', '#e8890c', '#ff6b1a'];
export default function Cheese({ level = 1, pct = 0, size = 150, bounce }) {
  const tone = TONES[Math.min(level - 1, TONES.length - 1)];
  const s = 0.72 + 0.28 * Math.max(0, Math.min(1, pct));
  const holes = [[60, 70, 7], [92, 78, 5], [45, 88, 4], [110, 64, 4], [78, 56, 3.5], [100, 92, 3.5], [66, 96, 3], [120, 84, 3]].slice(0, 2 + Math.min(level, 6));
  return (
    <svg viewBox="0 0 160 130" width={size} height={size * 130 / 160} className={'cheese' + (bounce ? ' bounce' : '')} role="img" aria-label={`Your cheese, level ${level}`}>
      <ellipse cx="82" cy="122" rx={62 * s} ry="6" fill="#000" opacity=".12" />
      <g transform={`translate(80 118) scale(${s}) translate(-80 -118)`}>
        <path d="M14 118 L146 118 L146 104 L14 104 Z" fill="#000" opacity=".12" />
        <path d="M14 104 L146 104 L146 70 L44 26 Z" fill={tone} />
        <path d="M14 104 L146 104 L146 118 L14 118 Z" fill={tone} />
        <path d="M14 104 L146 104 L146 118 L14 118 Z" fill="#000" opacity=".1" />
        <path d="M14 104 L44 26 L146 70" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="3" strokeLinejoin="round" />
        {holes.map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill="#000" opacity=".13" />)}
        <circle cx="30" cy="111" r="3" fill="#000" opacity=".12" /><circle cx="128" cy="112" r="2.5" fill="#000" opacity=".12" />
      </g>
    </svg>
  );
}
