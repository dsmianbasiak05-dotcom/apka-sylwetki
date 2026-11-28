import { useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';

const ITEM_H = 40;
const VISIBLE = 5;

interface Props {
  values: number[];
  value: number;
  onChange: (v: number) => void;
  format?: (v: number) => string;
  label: string;
  unit?: string;
}

function nearestIndex(values: number[], v: number): number {
  let best = 0;
  for (let i = 1; i < values.length; i++) if (Math.abs(values[i] - v) < Math.abs(values[best] - v)) best = i;
  return best;
}

/**
 * Selektor bębnowy oparty o natywne przewijanie ze scroll-snap: działa dotykiem,
 * kółkiem myszy, kliknięciem w wartość oraz klawiaturą (strzałki, PageUp/PageDown).
 */
export function WheelPicker({ values, value, onChange, format = String, label, unit }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const emitted = useRef<number | null>(null);
  const timer = useRef<number>();
  const [live, setLive] = useState(() => nearestIndex(values, value));
  // Aktualna wartość w refie – debounce w onScroll nie może porównywać z nieaktualnym domknięciem.
  const valueRef = useRef(value);
  valueRef.current = value;

  const scrollToIndex = useCallback((i: number, smooth: boolean) => {
    const el = ref.current;
    if (!el) return;
    el.scrollTo({ top: i * ITEM_H, behavior: smooth ? 'smooth' : 'auto' });
  }, []);

  // Synchronizacja z wartością z zewnątrz (np. po „Zapisz i dalej”).
  useLayoutEffect(() => {
    if (emitted.current === value) {
      emitted.current = null;
      return;
    }
    const i = nearestIndex(values, value);
    setLive(i);
    scrollToIndex(i, false);
  }, [value, values, scrollToIndex]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const onScroll = () => {
    const el = ref.current;
    if (!el) return;
    const i = Math.min(values.length - 1, Math.max(0, Math.round(el.scrollTop / ITEM_H)));
    setLive(i);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      const v = values[i];
      if (v !== valueRef.current) {
        emitted.current = v;
        onChange(v);
      }
    }, 90);
  };

  const step = (delta: number) => {
    window.clearTimeout(timer.current);
    const i = Math.min(values.length - 1, Math.max(0, nearestIndex(values, valueRef.current) + delta));
    emitted.current = values[i];
    valueRef.current = values[i];
    setLive(i);
    scrollToIndex(i, false);
    onChange(values[i]);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    const map: Record<string, number> = { ArrowUp: -1, ArrowDown: 1, PageUp: -5, PageDown: 5 };
    if (e.key in map) {
      e.preventDefault();
      step(map[e.key]);
    }
  };

  return (
    <div className="wheel">
      <div className="wheel__label">{label}</div>
      <div className="wheel__frame" style={{ height: ITEM_H * VISIBLE }}>
        <div className="wheel__highlight" style={{ top: ITEM_H * 2, height: ITEM_H }} />
        <div
          ref={ref}
          className="wheel__scroller"
          onScroll={onScroll}
          tabIndex={0}
          role="spinbutton"
          aria-label={label}
          aria-valuenow={value}
          aria-valuetext={`${format(value)}${unit ? ' ' + unit : ''}`}
          onKeyDown={onKeyDown}
          style={{ paddingTop: ITEM_H * 2, paddingBottom: ITEM_H * 2 }}
        >
          {values.map((v, i) => {
            const d = Math.abs(i - live);
            if (d > 6) return <div key={v} className="wheel__item" style={{ height: ITEM_H }} />;
            return (
              <div
                key={v}
                className={`wheel__item${d === 0 ? ' is-selected' : ''}`}
                style={{ height: ITEM_H, opacity: d === 0 ? 1 : Math.max(0.18, 0.65 - d * 0.18), transform: `scale(${d === 0 ? 1 : Math.max(0.78, 1 - d * 0.08)})` }}
                onClick={() => {
                  emitted.current = null;
                  scrollToIndex(i, true);
                }}
              >
                {format(v)}
              </div>
            );
          })}
        </div>
      </div>
      {unit && <div className="wheel__unit">{unit}</div>}
    </div>
  );
}

export function range(min: number, max: number, step = 1): number[] {
  const out: number[] = [];
  const n = Math.round((max - min) / step);
  for (let i = 0; i <= n; i++) out.push(Math.round((min + i * step) * 100) / 100);
  return out;
}
