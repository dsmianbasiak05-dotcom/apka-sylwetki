import type { AppData, Session, SetEntry } from '../domain/types';
import { createExtraSet, mapExercise, updateSet } from '../domain/session';

export type Action =
  | { type: 'session/add'; session: Session }
  | { type: 'set/update'; sessionId: string; exerciseId: string; setId: string; patch: Partial<Omit<SetEntry, 'id'>> }
  | { type: 'set/add'; sessionId: string; exerciseId: string }
  | { type: 'set/delete'; sessionId: string; exerciseId: string; setId: string }
  | { type: 'exercise/applyWeight'; sessionId: string; exerciseId: string; weight: number; reps?: number }
  | { type: 'session/finish'; sessionId: string; at: string }
  | { type: 'session/reopen'; sessionId: string }
  | { type: 'session/delete'; sessionId: string }
  | { type: 'data/replace'; data: AppData };

function patchSession(data: AppData, id: string, fn: (s: Session) => Session): AppData {
  let changed = false;
  const sessions = data.sessions.map((s) => {
    if (s.id !== id) return s;
    changed = true;
    return { ...fn(s), updatedAt: new Date().toISOString() };
  });
  return changed ? { ...data, sessions } : data;
}

export function reducer(data: AppData, action: Action): AppData {
  switch (action.type) {
    case 'session/add': {
      // Tylko jedna aktywna sesja na trening.
      if (data.sessions.some((s) => s.workoutId === action.session.workoutId && s.status === 'in_progress')) return data;
      return { ...data, sessions: [...data.sessions, action.session] };
    }
    case 'set/update':
      return patchSession(data, action.sessionId, (s) => updateSet(s, action.exerciseId, action.setId, action.patch));
    case 'set/add':
      return patchSession(data, action.sessionId, (s) =>
        mapExercise(s, action.exerciseId, (e) => (e.sets.length >= 12 ? e : { ...e, sets: [...e.sets, createExtraSet(e)] })),
      );
    case 'set/delete':
      return patchSession(data, action.sessionId, (s) =>
        mapExercise(s, action.exerciseId, (e) => ({ ...e, sets: e.sets.filter((x) => x.id !== action.setId) })),
      );
    case 'exercise/applyWeight':
      return patchSession(data, action.sessionId, (s) =>
        mapExercise(s, action.exerciseId, (e) => ({
          ...e,
          sets: e.sets.map((x) => (x.done ? x : { ...x, weight: action.weight, reps: action.reps ?? x.reps })),
        })),
      );
    case 'session/finish':
      return patchSession(data, action.sessionId, (s) => ({ ...s, status: 'completed', finishedAt: action.at }));
    case 'session/reopen': {
      const target = data.sessions.find((s) => s.id === action.sessionId);
      if (!target || data.sessions.some((s) => s.workoutId === target.workoutId && s.status === 'in_progress')) return data;
      return patchSession(data, action.sessionId, (s) => ({ ...s, status: 'in_progress', finishedAt: null }));
    }
    case 'session/delete':
      return { ...data, sessions: data.sessions.filter((s) => s.id !== action.sessionId) };
    case 'data/replace':
      return action.data;
  }
}
