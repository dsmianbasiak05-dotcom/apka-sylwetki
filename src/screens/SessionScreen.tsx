import { useEffect } from 'react';
import { useStore } from '../state/AppStore';
import type { Route } from '../hooks/useHashRoute';
import { activeSessionFor, sessionStats } from '../domain/session';
import { formatDateLong, formatDuration, formatTime } from '../domain/format';
import { formatKg, suggestProgression } from '../domain/progression';
import { ExerciseCard } from '../components/ExerciseCard';
import { IconBack } from '../components/Icons';
import { useConfirm } from '../hooks/useConfirm';

/** Szczegóły ukończonej sesji (tylko do odczytu, z opcją edycji lub usunięcia). */
export function SessionScreen({ sessionId, navigate }: { sessionId: string; navigate: (r: Route, replace?: boolean) => void }) {
  const { data, dispatch, setNotice } = useStore();
  const { confirm, dialog } = useConfirm();
  const session = data.sessions.find((s) => s.id === sessionId);

  useEffect(() => {
    if (!session) navigate({ name: 'home', tab: 'historia' }, true);
    else if (session.status === 'in_progress') navigate({ name: 'workout', sessionId }, true);
  }, [session, sessionId, navigate]);

  if (!session || session.status !== 'completed') return null;
  const st = sessionStats(session);
  const dur = formatDuration(session.startedAt, session.finishedAt);

  const remove = async () => {
    const ok = await confirm({ title: 'Usunąć sesję z historii?', message: 'Tej operacji nie można cofnąć.', confirmLabel: 'Usuń', danger: true });
    if (ok) {
      dispatch({ type: 'session/delete', sessionId });
      setNotice('Sesja usunięta.');
      navigate({ name: 'home', tab: 'historia' }, true);
    }
  };

  const reopen = async () => {
    if (activeSessionFor(data.sessions, session.workoutId)) {
      setNotice(`Najpierw zakończ lub porzuć trwający ${session.workoutName}.`);
      return;
    }
    const ok = await confirm({ title: 'Edytować sesję?', message: 'Sesja wróci do trybu treningu. Po poprawkach zakończ ją ponownie.', confirmLabel: 'Edytuj' });
    if (ok) {
      dispatch({ type: 'session/reopen', sessionId });
      navigate({ name: 'workout', sessionId }, true);
    }
  };

  return (
    <div className="screen">
      <header className={`whead whead--static accent-${session.color}`}>
        <div className="whead__row">
          <button className="icon-btn" onClick={() => navigate({ name: 'home', tab: 'historia' })} aria-label="Wróć">
            <IconBack />
          </button>
          <div className="whead__titles">
            <h1>
              {session.workoutName} <span className="muted">#{session.sessionNumber}</span>
            </h1>
            <span>
              {formatDateLong(session.finishedAt ?? session.startedAt)} · {formatTime(session.startedAt)}
            </span>
          </div>
        </div>
      </header>

      <div className="stats">
        <Stat label="Serie" value={String(st.doneSets)} />
        <Stat label="Ćwiczenia" value={`${st.exercisesWithWork}/${session.exercises.length}`} />
        <Stat label="Objętość" value={`${formatKg(st.volume)} kg`} />
        <Stat label="Czas" value={dur ?? '—'} />
      </div>

      <div className="exercise-list">
        {session.exercises.map((e, i) => {
          const done = e.sets.filter((s) => s.done);
          const sug = suggestProgression(e, done);
          const suggestion =
            done.length === 0
              ? { ...sug, title: 'Ćwiczenie nie zostało wykonane', detail: 'Brak wykonanych serii w tej sesji.' }
              : { ...sug, title: `Na następny trening: ${sug.title.charAt(0).toLowerCase()}${sug.title.slice(1)}` };
          return (
            <ExerciseCard
              key={e.exerciseId}
              index={i}
              exercise={{ ...e, sets: done }}
              color={session.color}
              last={null}
              suggestion={suggestion}
              readOnly
            />
          );
        })}
      </div>

      <div className="detail-actions">
        <button className="btn btn--secondary" onClick={reopen}>Edytuj sesję</button>
        <button className="btn btn--danger-ghost" onClick={remove}>Usuń z historii</button>
      </div>
      {dialog}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="card stat">
      <span className="stat__value">{value}</span>
      <span className="stat__label">{label}</span>
    </div>
  );
}
