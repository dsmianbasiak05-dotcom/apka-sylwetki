/**
 * Modele domenowe aplikacji. Plan (szablon) jest oddzielony od sesji (zapisu wykonania),
 * a sesja przechowuje kopię (snapshot) parametrów ćwiczenia – dzięki temu historia
 * zachowuje poprzednie wyniki nawet po zmianie planu.
 */

export type Priority = 'wysoki' | 'średni' | 'niski';

export type AccentColor = 'blue' | 'green' | 'orange' | 'red';

export interface ExerciseTemplate {
  /** Stabilny identyfikator – używany do łączenia historii z planem. */
  id: string;
  name: string;
  muscle: string;
  priority: Priority;
  sets: number;
  repMin: number;
  repMax: number;
  rirMin: number;
  rirMax: number;
  /** Przerwa między seriami w sekundach. */
  restSec: number;
  /** Krok zwiększania ciężaru (kg) przy progresji. */
  increment: number;
  note?: string;
}

export interface WorkoutTemplate {
  id: string;
  day: string;
  name: string;
  /** Krótka etykieta, np. „A”. */
  letter: string;
  color: AccentColor;
  focus: string;
  exercises: ExerciseTemplate[];
}

export interface TrainingPlan {
  id: string;
  name: string;
  version: string;
  workouts: WorkoutTemplate[];
}

export interface SetEntry {
  id: string;
  weight: number;
  reps: number;
  rir: number;
  done: boolean;
}

/** Ćwiczenie w sesji – snapshot szablonu + wykonane serie. */
export interface SessionExercise {
  exerciseId: string;
  name: string;
  muscle: string;
  priority: Priority;
  repMin: number;
  repMax: number;
  rirMin: number;
  rirMax: number;
  restSec: number;
  increment: number;
  targetSets: number;
  sets: SetEntry[];
}

export type SessionStatus = 'in_progress' | 'completed';

export interface Session {
  id: string;
  workoutId: string;
  workoutName: string;
  workoutLetter: string;
  color: AccentColor;
  sessionNumber: number;
  status: SessionStatus;
  /** ISO 8601 */
  startedAt: string;
  finishedAt: string | null;
  updatedAt: string;
  exercises: SessionExercise[];
}

export interface AppData {
  schemaVersion: 1;
  sessions: Session[];
}
