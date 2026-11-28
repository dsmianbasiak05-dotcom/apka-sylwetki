import { useEffect, useState } from 'react';
import { formatClock } from '../domain/format';

/** Minutnik przerwy pokazywany po oznaczeniu serii jako wykonanej. */
export function RestTimer({ endsAt, total, onDone, onAdjust }: { endsAt: number; total: number; onDone: () => void; onAdjust: (deltaSec: number) => void }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(t);
  }, []);
  const left = Math.ceil((endsAt - now) / 1000);
  useEffect(() => {
    if (left <= 0) {
      if ('vibrate' in navigator) navigator.vibrate?.([120, 80, 120]);
      const t = window.setTimeout(onDone, 1200);
      return () => window.clearTimeout(t);
    }
  }, [left <= 0]); // eslint-disable-line react-hooks/exhaustive-deps
  const ratio = Math.max(0, Math.min(1, (endsAt - now) / (total * 1000)));
  return (
    <div className={`rest${left <= 0 ? ' is-over' : ''}`} role="timer" aria-live="polite">
      <div className="rest__bar" style={{ transform: `scaleX(${ratio})` }} />
      <span className="rest__label">{left <= 0 ? 'Koniec przerwy' : 'Przerwa'}</span>
      <span className="rest__time">{formatClock(left)}</span>
      <button className="btn btn--chip" onClick={() => onAdjust(-15)}>−15 s</button>
      <button className="btn btn--chip" onClick={() => onAdjust(15)}>+15 s</button>
      <button className="btn btn--chip" onClick={onDone}>Pomiń</button>
    </div>
  );
}
