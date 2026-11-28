import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from 'react';
import type { AppData, TrainingPlan } from '../domain/types';
import { PLAN, getWorkout } from '../domain/plan';
import { activeSessionFor, createSession } from '../domain/session';
import { LocalStorageRepository, type DataRepository } from '../storage/repository';
import { reducer, type Action } from './reducer';

interface Store {
  plan: TrainingPlan;
  data: AppData;
  dispatch: (a: Action) => void;
  /** Rozpoczyna trening lub zwraca id już trwającej sesji. */
  startWorkout: (workoutId: string) => string | null;
  notice: string | null;
  setNotice: (msg: string | null) => void;
}

const Ctx = createContext<Store | null>(null);

export function AppStoreProvider({ children, repository }: { children: ReactNode; repository?: DataRepository }) {
  const repo = useMemo(() => repository ?? new LocalStorageRepository(), [repository]);
  const initial = useMemo(() => repo.load(), [repo]);
  const [data, dispatch] = useReducer(reducer, initial.data);
  const [notice, setNotice] = useState<string | null>(initial.warning);
  const first = useRef(true);
  const dataRef = useRef(data);
  dataRef.current = data;

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    try {
      repo.save(data);
    } catch {
      setNotice('Nie udało się zapisać danych (brak miejsca w pamięci przeglądarki?). Wyeksportuj kopię w Historii.');
    }
  }, [data, repo]);

  // Synchronizacja między kartami przeglądarki.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key && e.key.startsWith('fullbody42.data') && e.newValue) {
        const { data: fresh } = repo.load();
        dispatch({ type: 'data/replace', data: fresh });
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [repo]);

  const startWorkout = useCallback(
    (workoutId: string) => {
      const current = dataRef.current;
      const existing = activeSessionFor(current.sessions, workoutId);
      if (existing) return existing.id;
      const workout = getWorkout(PLAN, workoutId);
      if (!workout) return null;
      const session = createSession(workout, current.sessions);
      dispatch({ type: 'session/add', session });
      return session.id;
    },
    [],
  );

  const value = useMemo(
    () => ({ plan: PLAN, data, dispatch, startWorkout, notice, setNotice }),
    [data, startWorkout, notice],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore poza AppStoreProvider');
  return s;
}
