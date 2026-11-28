import type { ExerciseTemplate, TrainingPlan } from './types';

/**
 * Plan FULL BODY 4.2 – SYLWETKA X.
 * Dane planu są trzymane wyłącznie tutaj (a nie w komponentach), więc zmiana planu
 * to edycja tego pliku – historia sesji nie jest przez to naruszana.
 *
 * Założenie: dobór ćwiczeń pod sylwetkę „X” (szerokie barki i plecy, górna klatka,
 * mocne nogi), 4 dni full body z priorytetem innej partii w każdym dniu.
 */

const ex = (e: ExerciseTemplate): ExerciseTemplate => e;

export const PLAN: TrainingPlan = {
  id: 'full-body-4.2',
  name: 'FULL BODY 4.2 – SYLWETKA X',
  version: '4.2',
  workouts: [
    {
      id: 'fb-a',
      day: 'Poniedziałek',
      name: 'Full Body A',
      letter: 'A',
      color: 'blue',
      focus: 'Górna klatka i barki',
      exercises: [
        ex({ id: 'a-incline-smith', name: 'Wyciskanie na skosie dodatnim – Smith', muscle: 'Klatka (górna)', priority: 'wysoki', sets: 3, repMin: 6, repMax: 10, rirMin: 1, rirMax: 2, restSec: 150, increment: 2.5 }),
        ex({ id: 'a-lateral-db', name: 'Wznosy bokiem z hantlami', muscle: 'Barki (boczne)', priority: 'wysoki', sets: 3, repMin: 12, repMax: 15, rirMin: 0, rirMax: 1, restSec: 90, increment: 1 }),
        ex({ id: 'a-hack-squat', name: 'Hack squat', muscle: 'Czworogłowe', priority: 'średni', sets: 3, repMin: 8, repMax: 12, rirMin: 1, rirMax: 2, restSec: 150, increment: 5 }),
        ex({ id: 'a-lat-pulldown', name: 'Ściąganie drążka szeroko', muscle: 'Plecy (najszersze)', priority: 'średni', sets: 3, repMin: 8, repMax: 12, rirMin: 1, rirMax: 2, restSec: 120, increment: 2.5 }),
        ex({ id: 'a-rdl', name: 'Rumuński martwy ciąg', muscle: 'Dwugłowe uda', priority: 'średni', sets: 2, repMin: 8, repMax: 10, rirMin: 2, rirMax: 3, restSec: 150, increment: 2.5 }),
        ex({ id: 'a-triceps-cable', name: 'Prostowanie ramion na wyciągu', muscle: 'Triceps', priority: 'niski', sets: 2, repMin: 10, repMax: 15, rirMin: 0, rirMax: 1, restSec: 75, increment: 2.5 }),
      ],
    },
    {
      id: 'fb-b',
      day: 'Wtorek',
      name: 'Full Body B',
      letter: 'B',
      color: 'green',
      focus: 'Plecy – szerokość i grubość',
      exercises: [
        ex({ id: 'b-pullup', name: 'Podciąganie nachwytem', muscle: 'Plecy (najszersze)', priority: 'wysoki', sets: 3, repMin: 6, repMax: 10, rirMin: 1, rirMax: 2, restSec: 150, increment: 2.5, note: 'Ciężar = obciążenie dodatkowe' }),
        ex({ id: 'b-chest-row', name: 'Wiosłowanie z oparciem klatki', muscle: 'Plecy (środek)', priority: 'wysoki', sets: 3, repMin: 8, repMax: 12, rirMin: 1, rirMax: 2, restSec: 120, increment: 2.5 }),
        ex({ id: 'b-flat-db', name: 'Wyciskanie hantli na ławce płaskiej', muscle: 'Klatka', priority: 'średni', sets: 3, repMin: 8, repMax: 12, rirMin: 1, rirMax: 2, restSec: 120, increment: 2 }),
        ex({ id: 'b-leg-press', name: 'Wypychanie nogami na suwnicy', muscle: 'Czworogłowe', priority: 'średni', sets: 3, repMin: 10, repMax: 15, rirMin: 1, rirMax: 2, restSec: 120, increment: 10 }),
        ex({ id: 'b-rear-delt', name: 'Odwrotne rozpiętki na maszynie', muscle: 'Barki (tylne)', priority: 'średni', sets: 2, repMin: 12, repMax: 15, rirMin: 0, rirMax: 1, restSec: 75, increment: 2.5 }),
        ex({ id: 'b-curl', name: 'Uginanie ramion z hantlami', muscle: 'Biceps', priority: 'niski', sets: 2, repMin: 10, repMax: 12, rirMin: 0, rirMax: 1, restSec: 75, increment: 1 }),
      ],
    },
    {
      id: 'fb-c',
      day: 'Czwartek',
      name: 'Full Body C',
      letter: 'C',
      color: 'orange',
      focus: 'Barki i ramiona',
      exercises: [
        ex({ id: 'c-ohp-db', name: 'Wyciskanie hantli nad głowę siedząc', muscle: 'Barki (przednie)', priority: 'wysoki', sets: 3, repMin: 6, repMax: 10, rirMin: 1, rirMax: 2, restSec: 150, increment: 2 }),
        ex({ id: 'c-lateral-cable', name: 'Wznosy bokiem na wyciągu', muscle: 'Barki (boczne)', priority: 'wysoki', sets: 3, repMin: 12, repMax: 15, rirMin: 0, rirMax: 1, restSec: 75, increment: 1.25 }),
        ex({ id: 'c-close-pulldown', name: 'Ściąganie drążka wąsko', muscle: 'Plecy (najszersze)', priority: 'średni', sets: 3, repMin: 8, repMax: 12, rirMin: 1, rirMax: 2, restSec: 120, increment: 2.5 }),
        ex({ id: 'c-bulgarian', name: 'Przysiad bułgarski', muscle: 'Pośladki / czworogłowe', priority: 'średni', sets: 2, repMin: 8, repMax: 12, rirMin: 1, rirMax: 2, restSec: 120, increment: 2 }),
        ex({ id: 'c-overhead-ext', name: 'Prostowanie ramion nad głową', muscle: 'Triceps', priority: 'średni', sets: 3, repMin: 10, repMax: 12, rirMin: 0, rirMax: 1, restSec: 75, increment: 2.5 }),
        ex({ id: 'c-preacher', name: 'Uginanie na modlitewniku', muscle: 'Biceps', priority: 'średni', sets: 3, repMin: 10, repMax: 12, rirMin: 0, rirMax: 1, restSec: 75, increment: 2.5 }),
      ],
    },
    {
      id: 'fb-d',
      day: 'Piątek',
      name: 'Full Body D',
      letter: 'D',
      color: 'red',
      focus: 'Nogi i pośladki',
      exercises: [
        ex({ id: 'd-squat', name: 'Przysiad ze sztangą', muscle: 'Czworogłowe', priority: 'wysoki', sets: 3, repMin: 6, repMax: 8, rirMin: 1, rirMax: 2, restSec: 180, increment: 2.5 }),
        ex({ id: 'd-hip-thrust', name: 'Hip thrust', muscle: 'Pośladki', priority: 'wysoki', sets: 3, repMin: 8, repMax: 12, rirMin: 1, rirMax: 2, restSec: 120, increment: 5 }),
        ex({ id: 'd-leg-curl', name: 'Uginanie nóg siedząc', muscle: 'Dwugłowe uda', priority: 'wysoki', sets: 3, repMin: 10, repMax: 15, rirMin: 0, rirMax: 1, restSec: 90, increment: 2.5 }),
        ex({ id: 'd-incline-db', name: 'Wyciskanie hantli na skosie', muscle: 'Klatka (górna)', priority: 'średni', sets: 2, repMin: 8, repMax: 12, rirMin: 1, rirMax: 2, restSec: 120, increment: 2 }),
        ex({ id: 'd-cable-row', name: 'Wiosłowanie linką siedząc', muscle: 'Plecy (środek)', priority: 'średni', sets: 2, repMin: 10, repMax: 12, rirMin: 1, rirMax: 2, restSec: 90, increment: 2.5 }),
        ex({ id: 'd-calf', name: 'Wspięcia na palce stojąc', muscle: 'Łydki', priority: 'niski', sets: 3, repMin: 10, repMax: 15, rirMin: 0, rirMax: 1, restSec: 60, increment: 5 }),
      ],
    },
  ],
};

export function getWorkout(plan: TrainingPlan, workoutId: string) {
  return plan.workouts.find((w) => w.id === workoutId);
}
