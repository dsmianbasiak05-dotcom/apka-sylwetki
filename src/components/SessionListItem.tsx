import type { Session } from '../domain/types';
import { formatDateMedium, formatDuration, plural } from '../domain/format';
import { sessionStats } from '../domain/session';
import { IconChevron } from './Icons';

export function SessionListItem({ session, onOpen }: { session: Session; onOpen: () => void }) {
  const st = sessionStats(session);
  const dur = formatDuration(session.startedAt, session.finishedAt);
  return (
    <button className={`card sitem accent-${session.color}`} onClick={onOpen}>
      <span className="sitem__badge">{session.workoutLetter || session.workoutName.slice(-1)}</span>
      <span className="sitem__body">
        <span className="sitem__title">
          {session.workoutName} <span className="sitem__num">#{session.sessionNumber}</span>
        </span>
        <span className="sitem__date">
          {formatDateMedium(session.finishedAt ?? session.startedAt)}
          {dur ? ` · ${dur}` : ''}
        </span>
      </span>
      <span className="sitem__stats">
        <span>
          <b>{st.doneSets}</b> {plural(st.doneSets, 'seria', 'serie', 'serii')}
        </span>
        <span>
          <b>{st.exercisesWithWork}</b> {plural(st.exercisesWithWork, 'ćwiczenie', 'ćwiczenia', 'ćwiczeń')}
        </span>
      </span>
      <IconChevron className="sitem__chev" />
    </button>
  );
}
