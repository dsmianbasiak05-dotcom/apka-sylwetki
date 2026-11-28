import type { AppData, Session, SessionExercise, SetEntry } from './types';

export const LIMITS = {
  weight: { min: 0, max: 500, step: 0.25 },
  reps: { min: 0, max: 100 },
  rir: { min: 0, max: 10 },
} as const;

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/** Normalizuje wartości serii do dozwolonych zakresów. */
export function sanitizeSetValues(v: { weight: number; reps: number; rir: number }) {
  const num = (x: unknown) => (typeof x === 'number' && Number.isFinite(x) ? x : 0);
  return {
    weight: clamp(Math.round(num(v.weight) / LIMITS.weight.step) * LIMITS.weight.step, LIMITS.weight.min, LIMITS.weight.max),
    reps: clamp(Math.round(num(v.reps)), LIMITS.reps.min, LIMITS.reps.max),
    rir: clamp(Math.round(num(v.rir)), LIMITS.rir.min, LIMITS.rir.max),
  };
}

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const isStr = (x: unknown): x is string => typeof x === 'string';
const isNum = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
const isDate = (x: unknown): x is string => isStr(x) && !Number.isNaN(Date.parse(x));

function parseSet(x: unknown): SetEntry | null {
  if (!isObj(x) || !isStr(x.id)) return null;
  const v = sanitizeSetValues({ weight: x.weight as number, reps: x.reps as number, rir: x.rir as number });
  return { id: x.id, ...v, done: x.done === true };
}

function parseExercise(x: unknown): SessionExercise | null {
  if (!isObj(x) || !isStr(x.exerciseId) || !isStr(x.name) || !Array.isArray(x.sets)) return null;
  const nums = ['repMin', 'repMax', 'rirMin', 'rirMax', 'restSec', 'increment', 'targetSets'] as const;
  if (!nums.every((k) => isNum(x[k]))) return null;
  const sets = x.sets.map(parseSet);
  if (sets.some((s) => s === null)) return null;
  return {
    exerciseId: x.exerciseId,
    name: x.name,
    muscle: isStr(x.muscle) ? x.muscle : '',
    priority: x.priority === 'wysoki' || x.priority === 'niski' ? x.priority : 'średni',
    repMin: x.repMin as number,
    repMax: x.repMax as number,
    rirMin: x.rirMin as number,
    rirMax: x.rirMax as number,
    restSec: x.restSec as number,
    increment: x.increment as number,
    targetSets: x.targetSets as number,
    sets: sets as SetEntry[],
  };
}

export function parseSession(x: unknown): Session | null {
  if (!isObj(x)) return null;
  if (!isStr(x.id) || !isStr(x.workoutId) || !isStr(x.workoutName)) return null;
  if (!isNum(x.sessionNumber) || !isDate(x.startedAt)) return null;
  if (x.status !== 'in_progress' && x.status !== 'completed') return null;
  if (!Array.isArray(x.exercises)) return null;
  const exercises = x.exercises.map(parseExercise);
  if (exercises.some((e) => e === null)) return null;
  const color = x.color === 'green' || x.color === 'orange' || x.color === 'red' ? x.color : 'blue';
  return {
    id: x.id,
    workoutId: x.workoutId,
    workoutName: x.workoutName,
    workoutLetter: isStr(x.workoutLetter) ? x.workoutLetter : '',
    color,
    sessionNumber: x.sessionNumber,
    status: x.status,
    startedAt: x.startedAt,
    finishedAt: isDate(x.finishedAt) ? x.finishedAt : null,
    updatedAt: isDate(x.updatedAt) ? x.updatedAt : x.startedAt,
    exercises: exercises as SessionExercise[],
  };
}

export interface ParseResult {
  data: AppData;
  /** Liczba odrzuconych (uszkodzonych) sesji. */
  rejected: number;
}

/** Waliduje dane wczytane z pamięci lub z pliku importu. Rzuca błąd, gdy format jest nieznany. */
export function parseAppData(raw: unknown): ParseResult {
  if (!isObj(raw) || raw.schemaVersion !== 1 || !Array.isArray(raw.sessions)) {
    throw new Error('Nieprawidłowy format danych');
  }
  const sessions: Session[] = [];
  let rejected = 0;
  for (const s of raw.sessions) {
    const parsed = parseSession(s);
    if (parsed) sessions.push(parsed);
    else rejected++;
  }
  return { data: { schemaVersion: 1, sessions }, rejected };
}
