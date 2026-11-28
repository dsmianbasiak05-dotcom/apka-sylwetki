import { useCallback, useEffect, useState } from 'react';
import { useStore } from '../state/AppStore';
import type { Route } from '../hooks/useHashRoute';
import type { Session } from '../domain/types';
import { lastPerformance, sessionProgress, sessionStats } from '../domain/session';
import { suggestProgression } from '../domain/progression';
import { formatDateLong } from '../domain/format';
import { ExerciseCard } from '../components/ExerciseCard';
import { SetEditorSheet, type SetRef } from '../components/SetEditorSheet';
import { RestTimer } from '../components/RestTimer';
import { ProgressBar } from '../components/ui';
import { IconBack } from '../components/Icons';
import { useConfirm } from '../hooks/useConfirm';

interface Props {
  sessionId: string;
  navigate: (r: Route, replace?: boolean) => void;
}

export function WorkoutScreen({ sessionId, navigate }: Props) {
  const { data } = useStore();
  const session = data.sessions.find((s) => s.id === sessionId);

  useEffect(() => {
    if (!session) navigate({ name: 'home', tab: 'trening' }, true);
    else if (session.status === 'completed') navigate({ name: 'session', sessionId }, true);
  }, [session, sessionId, navigate]);

  if (!session || session.status !== 'in_progress') return null;
  return <ActiveWorkout session={session} navigate={navigate} />;
}

function ActiveWorkout({ session, navigate }: { session: Session; navigate: Props['navigate'] }) {
  const { data, dispatch, setNotice } = useStore();
  const { confirm, dialog } = useConfirm();
  const [editing, setEditing] = useState<SetRef | null>(null);
  const [rest, setRest] = useState<{ endsAt: number; total: number } | null>(null);
  const progress = sessionProgress(session);
  const sid = session.id;

  const history = session.exercises.map((e) => {
        const last = lastPerformance(data.sessions, e.exerciseId, sid);
        const sets = last ? last.exercise.sets.filter((s) => s.done) : null;
        return {
          last: last ? { date: last.session.finishedAt ?? last.session.startedAt, sets: sets! } : null,
          suggestion: suggestProgression(e, sets),
        };
      });

  const toggle = (exerciseId: string, setId: string) => {
    const ex = session.exercises.find((e) => e.exerciseId === exerciseId);
    const set = ex?.sets.find((s) => s.id === setId);
    if (!ex || !set) return;
    dispatch({ type: 'set/update', sessionId: sid, exerciseId, setId, patch: { done: !set.done } });
    if (!set.done) setRest({ endsAt: Date.now() + ex.restSec * 1000, total: ex.restSec });
  };

  const nextOf = useCallback(
    (ref: SetRef): SetRef | null => {
      const ei = session.exercises.findIndex((e) => e.exerciseId === ref.exerciseId);
      const ex = session.exercises[ei];
      if (!ex) return null;
      const si = ex.sets.findIndex((s) => s.id === ref.setId);
      if (si >= 0 && si < ex.sets.length - 1) return { exerciseId: ex.exerciseId, setId: ex.sets[si + 1].id };
      for (let i = ei + 1; i < session.exercises.length; i++) {
        const s = session.exercises[i].sets.find((x) => !x.done);
        if (s) return { exerciseId: session.exercises[i].exerciseId, setId: s.id };
      }
      return null;
    },
    [session],
  );

  const finish = async () => {
    const st = sessionStats(session);
    if (st.doneSets === 0) {
      const ok = await confirm({
        title: 'Brak wykonanych serii',
        message: 'Nie oznaczono żadnej serii jako wykonanej. Czy porzucić ten trening? Nie trafi on do historii.',
        confirmLabel: 'Porzuć trening',
        danger: true,
      });
      if (ok) {
        dispatch({ type: 'session/delete', sessionId: sid });
        navigate({ name: 'home', tab: 'trening' }, true);
      }
      return;
    }
    if (progress.done < progress.total) {
      const ok = await confirm({
        title: 'Zakończyć trening?',
        message: `Ukończono ${progress.done} z ${progress.total} ćwiczeń. Niewykonane serie nie będą liczone w historii i progresji.`,
        confirmLabel: 'Zakończ',
      });
      if (!ok) return;
    }
    dispatch({ type: 'session/finish', sessionId: sid, at: new Date().toISOString() });
    setNotice('Trening zapisany w historii 💪');
    navigate({ name: 'session', sessionId: sid }, true);
  };

  const discard = async () => {
    const ok = await confirm({
      title: 'Porzucić trening?',
      message: 'Wszystkie wpisane serie z tej sesji zostaną usunięte.',
      confirmLabel: 'Porzuć',
      danger: true,
    });
    if (ok) {
      dispatch({ type: 'session/delete', sessionId: sid });
      navigate({ name: 'home', tab: 'trening' }, true);
    }
  };

  const deleteSet = async (ref: SetRef) => {
    const ok = await confirm({ title: 'Usunąć serię?', message: 'Tej operacji nie można cofnąć.', confirmLabel: 'Usuń', danger: true });
    if (ok) {
      dispatch({ type: 'set/delete', sessionId: sid, ...ref });
      setEditing(null);
    }
  };

  return (
    <div className="screen screen--workout">
      <header className={`whead accent-${session.color}`}>
        <div className="whead__row">
          <button className="icon-btn" onClick={() => navigate({ name: 'home', tab: 'trening' })} aria-label="Wróć">
            <IconBack />
          </button>
          <div className="whead__titles">
            <h1>{session.workoutName}</h1>
            <span>
              Sesja #{session.sessionNumber} · {formatDateLong(session.startedAt)}
            </span>
          </div>
          <button className="btn btn--chip btn--chip-danger" onClick={discard}>Porzuć</button>
        </div>
        <div className="whead__progress">
          <ProgressBar value={progress.ratio} color={session.color} label="Postęp treningu" />
          <span className="whead__count">
            <b>{progress.done}</b>/{progress.total} ćwiczeń
          </span>
        </div>
      </header>

      <div className="exercise-list">
        {session.exercises.map((e, i) => (
          <ExerciseCard
            key={e.exerciseId}
            index={i}
            exercise={e}
            color={session.color}
            last={history[i]?.last ?? null}
            suggestion={history[i]?.suggestion ?? suggestProgression(e, null)}
            onOpenSet={(setId) => setEditing({ exerciseId: e.exerciseId, setId })}
            onToggleSet={(setId) => toggle(e.exerciseId, setId)}
            onAddSet={() => dispatch({ type: 'set/add', sessionId: sid, exerciseId: e.exerciseId })}
            onApplyWeight={(weight, reps) => dispatch({ type: 'exercise/applyWeight', sessionId: sid, exerciseId: e.exerciseId, weight, reps })}
          />
        ))}
      </div>

      <div className="finish-bar">
        <button className={`btn btn--block btn--primary btn--lg accent-${session.color}`} onClick={finish}>
          Zakończ trening
        </button>
      </div>

      {rest && (
        <RestTimer
          endsAt={rest.endsAt}
          total={rest.total}
          onDone={() => setRest(null)}
          onAdjust={(d) => setRest((r) => (r ? { ...r, endsAt: Math.max(Date.now(), r.endsAt + d * 1000), total: Math.max(1, r.total + d) } : r))}
        />
      )}

      <SetEditorSheet
        session={session}
        target={editing}
        onClose={() => setEditing(null)}
        onSave={(ref, v) => {
          const prevDone = session.exercises.find((e) => e.exerciseId === ref.exerciseId)?.sets.find((s) => s.id === ref.setId)?.done;
          dispatch({ type: 'set/update', sessionId: sid, ...ref, patch: v });
          const ex = session.exercises.find((e) => e.exerciseId === ref.exerciseId);
          if (v.done && !prevDone && ex) setRest({ endsAt: Date.now() + ex.restSec * 1000, total: ex.restSec });
        }}
        onDelete={deleteSet}
        nextOf={nextOf}
        onNavigate={setEditing}
      />
      {dialog}
    </div>
  );
}
