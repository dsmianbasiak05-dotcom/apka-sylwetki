import type { Session, WorkoutTemplate } from '../domain/types';
import { daysAgo, formatDateShort, plural } from '../domain/format';
import { sessionProgress } from '../domain/session';
import { IconChevron, IconPlay } from './Icons';
import { ProgressBar } from './ui';

interface Props {
  workout: WorkoutTemplate;
  completedCount: number;
  lastDate: string | null;
  active: Session | null;
  onOpen: () => void;
}

export function WorkoutCard({ workout, completedCount, lastDate, active, onOpen }: Props) {
  const progress = active ? sessionProgress(active) : null;
  return (
    <article
      className={`card wcard accent-${workout.color}`}
      onClick={onOpen}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onOpen())}
      aria-label={`${workout.day}: ${workout.name}`}
    >
      <div className="wcard__top">
        <div className="wcard__badge">{workout.letter}</div>
        <div className="wcard__titles">
          <span className="wcard__day">{workout.day}</span>
          <h3 className="wcard__name">{workout.name}</h3>
        </div>
        <IconChevron className="wcard__chev" />
      </div>
      <div className="wcard__focus">
        <span className="wcard__focus-label">Priorytet</span>
        {workout.focus}
      </div>
      <div className="wcard__stats">
        <div>
          <span className="wcard__stat-value">{completedCount}</span>
          <span className="wcard__stat-label">{plural(completedCount, 'sesja', 'sesje', 'sesji')}</span>
        </div>
        <div>
          <span className="wcard__stat-value">{lastDate ? formatDateShort(lastDate) : '—'}</span>
          <span className="wcard__stat-label">{lastDate ? daysAgo(lastDate) : 'ostatni trening'}</span>
        </div>
        <div>
          <span className="wcard__stat-value">{workout.exercises.length}</span>
          <span className="wcard__stat-label">ćwiczeń</span>
        </div>
      </div>
      {progress && (
        <div className="wcard__progress">
          <ProgressBar value={progress.ratio} color={workout.color} label="Postęp trwającego treningu" />
          <span>
            W trakcie · {progress.done}/{progress.total}
          </span>
        </div>
      )}
      <button
        className={`btn btn--block wcard__cta ${active ? 'btn--accent-solid' : 'btn--accent-soft'}`}
        onClick={(e) => {
          e.stopPropagation();
          onOpen();
        }}
      >
        <IconPlay width={14} height={14} />
        {active ? 'Wznów trening' : 'Rozpocznij trening'}
      </button>
    </article>
  );
}
