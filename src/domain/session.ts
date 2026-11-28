import type { Session, SessionExercise, SetEntry, WorkoutTemplate } from './types';
import { sanitizeSetValues } from './validation';

export function newId(prefix = 'id'): string {
  const c = globalThis.crypto;
  if (c && typeof c.randomUUID === 'function') return `${prefix}_${c.randomUUID()}`;
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

export const completedSessions = (sessions: Session[]) =>
  sessions
    .filter((s) => s.status === 'completed')
    .sort((a, b) => (b.finishedAt ?? b.startedAt).localeCompare(a.finishedAt ?? a.startedAt));

export function sessionsForWorkout(sessions: Session[], workoutId: string) {
  return completedSessions(sessions).filter((s) => s.workoutId === workoutId);
}

export function activeSessionFor(sessions: Session[], workoutId: string) {
  return sessions.find((s) => s.workoutId === workoutId && s.status === 'in_progress') ?? null;
}

/**
 * Ostatni ukończony wynik danego ćwiczenia (z pominięciem wskazanej sesji).
 * Szuka po identyfikatorze ćwiczenia, więc działa niezależnie od zmian kolejności w planie.
 */
export function lastPerformance(
  sessions: Session[],
  exerciseId: string,
  excludeSessionId?: string,
): { session: Session; exercise: SessionExercise } | null {
  for (const s of completedSessions(sessions)) {
    if (s.id === excludeSessionId) continue;
    const e = s.exercises.find((x) => x.exerciseId === exerciseId);
    if (e && e.sets.some((set) => set.done)) return { session: s, exercise: e };
  }
  return null;
}

function makeSet(v: { weight: number; reps: number; rir: number }): SetEntry {
  return { id: newId('set'), ...sanitizeSetValues(v), done: false };
}

/** Tworzy nową sesję na podstawie szablonu. Serie są wstępnie wypełnione ostatnim wynikiem. */
export function createSession(workout: WorkoutTemplate, sessions: Session[], now = new Date()): Session {
  const number = sessionsForWorkout(sessions, workout.id).length + 1;
  const iso = now.toISOString();
  return {
    id: newId('ses'),
    workoutId: workout.id,
    workoutName: workout.name,
    workoutLetter: workout.letter,
    color: workout.color,
    sessionNumber: number,
    status: 'in_progress',
    startedAt: iso,
    finishedAt: null,
    updatedAt: iso,
    exercises: workout.exercises.map((t) => {
      const last = lastPerformance(sessions, t.id)?.exercise.sets.filter((s) => s.done) ?? [];
      const sets = Array.from({ length: t.sets }, (_, i) => {
        const src = last[i] ?? last[last.length - 1];
        return makeSet(src ? src : { weight: 0, reps: t.repMin, rir: t.rirMax });
      });
      return {
        exerciseId: t.id,
        name: t.name,
        muscle: t.muscle,
        priority: t.priority,
        repMin: t.repMin,
        repMax: t.repMax,
        rirMin: t.rirMin,
        rirMax: t.rirMax,
        restSec: t.restSec,
        increment: t.increment,
        targetSets: t.sets,
        sets,
      };
    }),
  };
}

/** Nowa seria dodawana ręcznie – kopiuje wartości z ostatniej serii ćwiczenia. */
export function createExtraSet(exercise: SessionExercise): SetEntry {
  const prev = exercise.sets[exercise.sets.length - 1];
  return makeSet(prev ?? { weight: 0, reps: exercise.repMin, rir: exercise.rirMax });
}

export const isExerciseDone = (e: SessionExercise) => e.sets.length > 0 && e.sets.every((s) => s.done);

export function sessionProgress(s: Session) {
  const total = s.exercises.length;
  const done = s.exercises.filter(isExerciseDone).length;
  return { done, total, ratio: total === 0 ? 0 : done / total };
}

export function sessionStats(s: Session) {
  let doneSets = 0;
  let volume = 0;
  let exercisesWithWork = 0;
  for (const e of s.exercises) {
    const d = e.sets.filter((x) => x.done);
    doneSets += d.length;
    if (d.length > 0) exercisesWithWork++;
    volume += d.reduce((acc, x) => acc + x.weight * x.reps, 0);
  }
  return { doneSets, exercisesWithWork, volume: Math.round(volume) };
}

export function updateSet(s: Session, exerciseId: string, setId: string, patch: Partial<Omit<SetEntry, 'id'>>): Session {
  return mapExercise(s, exerciseId, (e) => ({
    ...e,
    sets: e.sets.map((x) => {
      if (x.id !== setId) return x;
      const merged = { ...x, ...patch };
      return { ...merged, ...sanitizeSetValues(merged) };
    }),
  }));
}

export function mapExercise(s: Session, exerciseId: string, fn: (e: SessionExercise) => SessionExercise): Session {
  return { ...s, exercises: s.exercises.map((e) => (e.exerciseId === exerciseId ? fn(e) : e)) };
}
