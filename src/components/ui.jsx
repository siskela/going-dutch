import React, { createContext, useContext, useMemo } from 'react';
import { say } from '../lib/speech.js';
import { buildVars, fill } from '../lib/tokens.js';
import { CHARACTERS } from '../lib/content.js';

export const VarsCtx = createContext(s => s);
export const useT = () => useContext(VarsCtx);
export function VarsProvider({ profile, children }) {
  const T = useMemo(() => { const v = buildVars(profile); const f = s => fill(s, v); f.vars = v; return f; }, [profile]);
  return <VarsCtx.Provider value={T}>{children}</VarsCtx.Provider>;
}

const SpeakerIcon = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M4 9v6h4l5 4V5L8 9H4zm12.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4zM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z"/></svg>;

export function Speak({ text, speed = 'normal', small, label }) {
  const icon = speed === 'slow' ? <span aria-hidden="true">🐢</span> : speed === 'fast' ? <span aria-hidden="true">⚡</span> : <SpeakerIcon />;
  return <button type="button" className={'spk ' + speed + (small ? ' sm' : '')} aria-label={label || (speed === 'slow' ? 'Listen slowly' : speed === 'fast' ? 'Listen fast' : 'Listen')}
    onClick={e => { e.stopPropagation(); say(text, speed); }}>{icon}</button>;
}

export function Avatar({ who, size = 52 }) {
  const c = CHARACTERS[who];
  if (!c) return null;
  return <span className="avatar" style={{ width: size, height: size, fontSize: size * 0.58, background: c.color }} title={c.name}>{c.emoji}</span>;
}

export const MicIcon = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 15a3 3 0 0 0 3-3V5a3 3 0 0 0-6 0v7a3 3 0 0 0 3 3zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.9V21h2v-2.1A7 7 0 0 0 19 12z"/></svg>;

export const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
