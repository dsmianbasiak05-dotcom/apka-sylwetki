import { useMemo, useState } from 'react';
import type { Session } from '../domain/types';
import { formatKg, rangeLabel } from '../domain/progression';
import { LIMITS, sanitizeSetValues } from '../domain/validation';
import { BottomSheet } from './ui';
import { WheelPicker, range } from './WheelPicker';
import { IconTrash } from './Icons';

export interface SetRef {
  exerciseId: string;
  setId: string;
}

interface Props {
  session: Session;
  target: SetRef | null;
  onClose: () => void;
  onSave: (ref: SetRef, values: { weight: number; reps: number; rir: number; done: boolean }) => void;
  onDelete: (ref: SetRef) => void;
  /** Wyznacza kolejną serię po „Zapisz i dalej” (null = koniec). */
  nextOf: (ref: SetRef) => SetRef | null;
  onNavigate: (ref: SetRef | null) => void;
}

export function SetEditorSheet(props: Props) {
  const { session, target, onClose } = props;
  const exercise = target ? session.exercises.find((e) => e.exerciseId === target.exerciseId) : undefined;
  const set = exercise?.sets.find((s) => s.id === target?.setId);
  return (
    <BottomSheet open={!!(exercise && set)} onClose={onClose} labelledBy="sheet-title">
      {exercise && set && target && <Editor key={set.id} {...props} target={target} />}
    </BottomSheet>
  );
}

function Editor({ session, target, onClose, onSave, onDelete, nextOf, onNavigate }: Props & { target: SetRef }) {
  const exercise = session.exercises.find((e) => e.exerciseId === target.exerciseId)!;
  const index = exercise.sets.findIndex((s) => s.id === target.setId);
  const set = exercise.sets[index];
  const [draft, setDraft] = useState({ weight: set.weight, reps: set.reps, rir: set.rir });
  const [markDone, setMarkDone] = useState(true);

  const step = exercise.increment % 0.5 === 0 ? 0.5 : 0.25;
  const maxW = Math.min(LIMITS.weight.max, Math.max(300, Math.ceil((draft.weight + 50) / 50) * 50));
  const weights = useMemo(() => range(0, maxW, step), [maxW, step]);
  const reps = useMemo(() => range(0, 50), []);
  const rirs = useMemo(() => range(0, LIMITS.rir.max), []);

  const values = () => ({ ...sanitizeSetValues(draft), done: markDone });
  const bump = (d: number) => setDraft((v) => ({ ...v, weight: Math.min(maxW, Math.max(0, Math.round((v.weight + d) / step) * step)) }));

  const save = () => {
    onSave(target, values());
    onClose();
  };
  const saveNext = () => {
    onSave(target, values());
    onNavigate(nextOf(target));
  };

  return (
    <div className="editor">
      <div className="editor__head">
        <div className={`editor__workout text-${session.color}`}>{session.workoutName}</div>
        <h2 id="sheet-title" className="editor__title">{exercise.name}</h2>
        <div className="editor__meta">
          <span className="editor__setno">Seria {index + 1} z {exercise.sets.length}</span>
          <span className="chip chip--accent">Cel: {rangeLabel(exercise.repMin, exercise.repMax)} powt.</span>
          <span className="chip chip--neutral">RIR {rangeLabel(exercise.rirMin, exercise.rirMax)}</span>
        </div>
      </div>

      <div className="editor__wheels">
        <WheelPicker label="Ciężar" unit="kg" values={weights} value={draft.weight} format={formatKg} onChange={(weight) => setDraft((v) => ({ ...v, weight }))} />
        <WheelPicker label="Powtórzenia" unit="powt." values={reps} value={draft.reps} onChange={(r) => setDraft((v) => ({ ...v, reps: r }))} />
        <WheelPicker label="RIR" unit="w zapasie" values={rirs} value={draft.rir} onChange={(rir) => setDraft((v) => ({ ...v, rir }))} />
      </div>

      <div className="editor__bumps">
        <button className="btn btn--chip" onClick={() => bump(-exercise.increment)}>−{formatKg(exercise.increment)} kg</button>
        <span className="editor__summary">
          {formatKg(draft.weight)} kg × {draft.reps} @ RIR {draft.rir}
        </span>
        <button className="btn btn--chip" onClick={() => bump(exercise.increment)}>+{formatKg(exercise.increment)} kg</button>
      </div>

      <label className="editor__done">
        <input type="checkbox" checked={markDone} onChange={(e) => setMarkDone(e.target.checked)} />
        <span>Oznacz serię jako wykonaną</span>
      </label>

      <div className="editor__actions">
        <button className="btn btn--danger-ghost" onClick={() => onDelete(target)} aria-label="Usuń serię">
          <IconTrash width={18} height={18} /> Usuń
        </button>
        <button className="btn btn--secondary" onClick={save}>Zapisz</button>
        <button className="btn btn--primary" onClick={saveNext}>Zapisz i dalej</button>
      </div>
    </div>
  );
}
