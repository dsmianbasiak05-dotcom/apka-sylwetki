import type { ReactNode } from 'react';
import type { AccentColor, SessionExercise, SetEntry } from '../domain/types';
import { formatKg, rangeLabel, repZone, type ProgressionSuggestion } from '../domain/progression';
import { formatDateShort, formatRestShort } from '../domain/format';
import { isExerciseDone } from '../domain/session';
import { IconCheck, IconClock, IconPlus, IconTrend } from './Icons';

interface Props {
  index: number;
  exercise: SessionExercise;
  color: AccentColor;
  last: { date: string; sets: SetEntry[] } | null;
  suggestion: ProgressionSuggestion;
  readOnly?: boolean;
  onOpenSet?: (setId: string) => void;
  onToggleSet?: (setId: string) => void;
  onAddSet?: () => void;
  onApplyWeight?: (weight: number, reps?: number) => void;
}

const PRIORITY_TONE = { wysoki: 'danger', średni: 'warn', niski: 'neutral' } as const;

export function ExerciseCard({ index, exercise: e, color, last, suggestion, readOnly, onOpenSet, onToggleSet, onAddSet, onApplyWeight }: Props) {
  const done = isExerciseDone(e);
  const pending = e.sets.filter((s) => !s.done);
  const canApply =
    !readOnly &&
    suggestion.suggestedWeight !== null &&
    (suggestion.kind === 'increase' || suggestion.kind === 'decrease') &&
    pending.some((s) => s.weight !== suggestion.suggestedWeight);

  return (
    <article className={`card exercise accent-${color}${done ? ' is-done' : ''}`}>
      <header className="exercise__head">
        <div className={`exercise__num${done ? ' is-done' : ''}`}>{done ? <IconCheck width={16} height={16} /> : index + 1}</div>
        <div className="exercise__titles">
          <h3 className="exercise__name">{e.name}</h3>
          <div className="exercise__muscle">
            {e.muscle}
            <span className={`chip chip--${PRIORITY_TONE[e.priority]} chip--sm`}>Priorytet: {e.priority}</span>
          </div>
        </div>
      </header>

      <div className="exercise__params">
        <Param label="Serie" value={String(e.targetSets)} />
        <Param label="Powt." value={rangeLabel(e.repMin, e.repMax)} />
        <Param label="RIR" value={rangeLabel(e.rirMin, e.rirMax)} />
        <Param label="Przerwa" value={formatRestShort(e.restSec)} icon={<IconClock width={12} height={12} />} />
      </div>

      {!readOnly && (
      <div className="exercise__last">
        <span className="exercise__last-label">Ostatnio{last ? ` · ${formatDateShort(last.date)}` : ''}</span>
        <span className="exercise__last-value">
          {last && last.sets.length > 0
            ? last.sets.map((s) => `${formatKg(s.weight)}×${s.reps}`).join('  ·  ')
            : 'brak danych'}
        </span>
      </div>
      )}

      <div className={`progression progression--${suggestion.kind}`}>
        <IconTrend width={16} height={16} />
        <div className="progression__text">
          <strong>{suggestion.title}</strong>
          <span>{suggestion.detail}</span>
        </div>
        {canApply && (
          <button className="btn btn--chip btn--chip-accent" onClick={() => onApplyWeight?.(suggestion.suggestedWeight!, suggestion.kind === 'increase' ? e.repMin : undefined)}>
            Zastosuj {formatKg(suggestion.suggestedWeight!)} kg
          </button>
        )}
      </div>

      <div className={`sets${e.sets.length === 0 ? ' sets--empty' : ''}`}>
        <div className="sets__header">
          <span>Seria</span>
          <span>kg</span>
          <span>Powt.</span>
          <span>RIR</span>
          <span />
        </div>
        {e.sets.map((s, i) => (
          <SetRow key={s.id} n={i + 1} set={s} exercise={e} readOnly={readOnly} onOpen={() => onOpenSet?.(s.id)} onToggle={() => onToggleSet?.(s.id)} />
        ))}
        {e.sets.length === 0 && <div className="sets__empty">Brak serii</div>}
        {!readOnly && (
          <button className="sets__add" onClick={onAddSet} disabled={e.sets.length >= 12}>
            <IconPlus width={16} height={16} /> Dodaj serię
          </button>
        )}
      </div>
    </article>
  );
}

function Param({ label, value, icon }: { label: string; value: string; icon?: ReactNode }) {
  return (
    <div className="param">
      <span className="param__label">
        {icon}
        {label}
      </span>
      <span className="param__value">{value}</span>
    </div>
  );
}

function SetRow({ n, set, exercise, readOnly, onOpen, onToggle }: { n: number; set: SetEntry; exercise: SessionExercise; readOnly?: boolean; onOpen: () => void; onToggle: () => void }) {
  const zone = repZone(set.reps, exercise);
  const rirOff = set.rir < exercise.rirMin || set.rir > exercise.rirMax;
  const content = (
    <>
      <span className="setrow__n">{n}</span>
      <span className="setrow__v">{formatKg(set.weight)}</span>
      <span className={`setrow__v zone-${set.done ? zone : 'plan'}`}>{set.reps}</span>
      <span className={`setrow__v${set.done && rirOff ? ' is-off' : ''}`}>{set.rir}</span>
    </>
  );
  return (
    <div className={`setrow${set.done ? ' is-done' : ''}`}>
      {readOnly ? (
        <div className="setrow__main">{content}</div>
      ) : (
        <button className="setrow__main" onClick={onOpen} aria-label={`Edytuj serię ${n}`}>
          {content}
        </button>
      )}
      {readOnly ? (
        <span className={`setrow__check${set.done ? ' is-on' : ''}`}>{set.done && <IconCheck width={16} height={16} />}</span>
      ) : (
        <button className={`setrow__check${set.done ? ' is-on' : ''}`} onClick={onToggle} aria-pressed={set.done} aria-label={set.done ? `Cofnij wykonanie serii ${n}` : `Oznacz serię ${n} jako wykonaną`}>
          <IconCheck width={16} height={16} />
        </button>
      )}
    </div>
  );
}
