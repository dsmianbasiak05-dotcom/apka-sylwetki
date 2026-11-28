import { useRef } from 'react';
import { useStore } from '../state/AppStore';
import type { Route } from '../hooks/useHashRoute';
import { activeSessionFor, completedSessions, sessionsForWorkout } from '../domain/session';
import { WorkoutCard } from '../components/WorkoutCard';
import { SessionListItem } from '../components/SessionListItem';
import { exportJson, importJson } from '../storage/repository';
import { useConfirm } from '../hooks/useConfirm';
import { IconDumbbell, IconHistory } from '../components/Icons';
import { plural } from '../domain/format';

interface Props {
  tab: 'trening' | 'historia';
  navigate: (r: Route, replace?: boolean) => void;
}

export function HomeScreen({ tab, navigate }: Props) {
  const { plan, data, startWorkout, dispatch, setNotice } = useStore();
  const { confirm, dialog } = useConfirm();
  const fileRef = useRef<HTMLInputElement>(null);
  const history = completedSessions(data.sessions);

  const open = (workoutId: string) => {
    const id = startWorkout(workoutId);
    if (id) navigate({ name: 'workout', sessionId: id });
    else setNotice('Nie znaleziono treningu w planie.');
  };

  const doExport = () => {
    const blob = new Blob([exportJson(data)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fullbody42-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const doImport = async (file: File) => {
    try {
      const { data: imported, rejected } = importJson(await file.text());
      const ok = await confirm({
        title: 'Zastąpić dane?',
        message: `Plik zawiera ${imported.sessions.length} sesji${rejected ? ` (${rejected} pominięto jako uszkodzone)` : ''}. Obecne dane zostaną zastąpione.`,
        confirmLabel: 'Importuj',
        danger: true,
      });
      if (ok) {
        dispatch({ type: 'data/replace', data: imported });
        setNotice('Zaimportowano dane.');
      }
    } catch {
      setNotice('Nie udało się wczytać pliku – nieprawidłowy format.');
    }
  };

  return (
    <div className="screen">
      <header className="home-head">
        <div className="brand">
          <span className="brand__mark">X</span>
          <span className="brand__text">
            FULL BODY 4.2 <span className="brand__sep">–</span> <span className="brand__accent">SYLWETKA X</span>
          </span>
        </div>
        <h1 className="home-head__title">Dziennik treningowy</h1>
        <nav className="tabs" role="tablist">
          <button role="tab" aria-selected={tab === 'trening'} className={`tabs__tab${tab === 'trening' ? ' is-active' : ''}`} onClick={() => navigate({ name: 'home', tab: 'trening' }, true)}>
            <IconDumbbell width={16} height={16} /> Trening
          </button>
          <button role="tab" aria-selected={tab === 'historia'} className={`tabs__tab${tab === 'historia' ? ' is-active' : ''}`} onClick={() => navigate({ name: 'home', tab: 'historia' }, true)}>
            <IconHistory width={16} height={16} /> Historia
          </button>
        </nav>
      </header>

      {tab === 'trening' ? (
        <>
          <section className="grid-workouts">
            {plan.workouts.map((w) => {
              const done = sessionsForWorkout(data.sessions, w.id);
              return (
                <WorkoutCard
                  key={w.id}
                  workout={w}
                  completedCount={done.length}
                  lastDate={done[0]?.finishedAt ?? done[0]?.startedAt ?? null}
                  active={activeSessionFor(data.sessions, w.id)}
                  onOpen={() => open(w.id)}
                />
              );
            })}
          </section>
          <section className="section">
            <div className="section__head">
              <h2>Ostatnie sesje</h2>
              {history.length > 0 && (
                <button className="link" onClick={() => navigate({ name: 'home', tab: 'historia' }, true)}>
                  Wszystkie
                </button>
              )}
            </div>
            {history.length === 0 ? (
              <EmptyState text="Nie masz jeszcze ukończonych treningów. Wybierz trening powyżej i zacznij pierwszą sesję." />
            ) : (
              <div className="list">
                {history.slice(0, 5).map((s) => (
                  <SessionListItem key={s.id} session={s} onOpen={() => navigate({ name: 'session', sessionId: s.id })} />
                ))}
              </div>
            )}
          </section>
        </>
      ) : (
        <section className="section">
          <div className="section__head">
            <h2>
              Historia <span className="muted">· {history.length} {plural(history.length, 'trening', 'treningi', 'treningów')}</span>
            </h2>
            <div className="section__tools">
              <button className="btn btn--chip" onClick={doExport} disabled={data.sessions.length === 0}>Eksport</button>
              <button className="btn btn--chip" onClick={() => fileRef.current?.click()}>Import</button>
              <input
                ref={fileRef}
                type="file"
                accept="application/json,.json"
                hidden
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = '';
                  if (f) void doImport(f);
                }}
              />
            </div>
          </div>
          {history.length === 0 ? (
            <EmptyState text="Historia jest pusta. Ukończone treningi pojawią się tutaj." />
          ) : (
            <div className="list">
              {history.map((s) => (
                <SessionListItem key={s.id} session={s} onOpen={() => navigate({ name: 'session', sessionId: s.id })} />
              ))}
            </div>
          )}
        </section>
      )}
      {dialog}
    </div>
  );
}

function EmptyState({ text }: { text: string }) {
  return <div className="card empty">{text}</div>;
}
