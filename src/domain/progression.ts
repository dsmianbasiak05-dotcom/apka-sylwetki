import type { SessionExercise, SetEntry } from './types';

/**
 * Logika progresji – podwójna progresja (double progression) z kontrolą RIR.
 *
 *  1. Wszystkie serie robocze na górnej granicy zakresu powtórzeń i RIR nie niższy niż cel
 *     → zwiększ ciężar o krok ćwiczenia w następnym treningu.
 *  2. Górna granica osiągnięta, ale RIR poniżej celu (seria „wyciśnięta” za mocno)
 *     → zostań przy ciężarze i powtórz wynik z właściwym RIR.
 *  3. Większość serii poniżej dolnej granicy przy niskim RIR → rozważ zmniejszenie ciężaru.
 *  4. W pozostałych przypadkach → zostań przy ciężarze i dokładaj powtórzenia.
 *
 * Funkcje są czyste – nic nie zmieniają w danych. Zmiana ciężaru następuje dopiero po
 * akceptacji użytkownika (przycisk „Zastosuj” na karcie ćwiczenia).
 */

export type SuggestionKind = 'first' | 'increase' | 'keep' | 'consolidate' | 'decrease';

export interface ProgressionSuggestion {
  kind: SuggestionKind;
  title: string;
  detail: string;
  /** Ciężar proponowany na kolejny trening (jeśli dotyczy). */
  suggestedWeight: number | null;
  /** Ciężar odniesienia z ostatniego treningu. */
  referenceWeight: number | null;
}

export type ExerciseTarget = Pick<
  SessionExercise,
  'repMin' | 'repMax' | 'rirMin' | 'rirMax' | 'increment' | 'targetSets'
>;

export function roundWeight(value: number): number {
  return Math.round(value * 4) / 4;
}

export function formatKg(value: number): string {
  const rounded = roundWeight(value);
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2).replace(/0$/, '').replace('.', ',');
}

export type SetZone = 'below' | 'in' | 'top' | 'above';

/** Klasyfikacja pojedynczej serii względem zakresu powtórzeń. */
export function repZone(reps: number, target: Pick<ExerciseTarget, 'repMin' | 'repMax'>): SetZone {
  if (reps < target.repMin) return 'below';
  if (reps > target.repMax) return 'above';
  if (reps === target.repMax) return 'top';
  return 'in';
}

export function suggestProgression(
  target: ExerciseTarget,
  lastSets: SetEntry[] | null,
): ProgressionSuggestion {
  const rirLabel = rangeLabel(target.rirMin, target.rirMax);
  const repLabel = rangeLabel(target.repMin, target.repMax);
  const work = (lastSets ?? []).filter((s) => s.done);

  if (work.length === 0) {
    return {
      kind: 'first',
      title: 'Pierwszy trening',
      detail: `Dobierz ciężar, z którym zrobisz ${repLabel} powt. przy RIR ${rirLabel}.`,
      suggestedWeight: null,
      referenceWeight: null,
    };
  }

  const refWeight = Math.max(...work.map((s) => s.weight));
  const kg = formatKg(refWeight);
  const allTop = work.length >= target.targetSets && work.every((s) => s.reps >= target.repMax);
  const rirOk = work.every((s) => s.rir >= target.rirMin);
  const belowCount = work.filter((s) => s.reps < target.repMin).length;

  if (allTop && rirOk) {
    const next = roundWeight(refWeight + target.increment);
    return {
      kind: 'increase',
      title: `Zwiększ ciężar do ${formatKg(next)} kg`,
      detail: `Ostatnio ${target.repMax}+ powt. we wszystkich seriach przy RIR ≥ ${target.rirMin}. Zacznij od ${target.repMin} powt. na nowym ciężarze.`,
      suggestedWeight: next,
      referenceWeight: refWeight,
    };
  }

  if (allTop && !rirOk) {
    return {
      kind: 'consolidate',
      title: `Zostań przy ${kg} kg`,
      detail: `Górny zakres osiągnięty, ale RIR był poniżej celu (${rirLabel}). Powtórz wynik z zapasem, potem zwiększ ciężar.`,
      suggestedWeight: refWeight,
      referenceWeight: refWeight,
    };
  }

  const lowRir = work.every((s) => s.rir <= target.rirMin);
  if (belowCount > work.length / 2 && lowRir && refWeight > 0) {
    const reduced = roundWeight(Math.max(0, refWeight - Math.max(target.increment, refWeight * 0.05)));
    return {
      kind: 'decrease',
      title: `Rozważ ${formatKg(reduced)} kg`,
      detail: `Większość serii poniżej ${target.repMin} powt. przy niskim RIR. Lżejszy ciężar pozwoli wrócić do zakresu ${repLabel}.`,
      suggestedWeight: reduced,
      referenceWeight: refWeight,
    };
  }

  const missing = work.reduce((acc, s) => acc + Math.max(0, target.repMax - s.reps), 0);
  const tooEasy = work.every((s) => s.rir > target.rirMax);
  const missingSets = Math.max(0, target.targetSets - work.length);
  const extra = [
    missing > 0 ? `Do górnej granicy brakuje łącznie ${missing} powt.` : null,
    missingSets > 0 ? `Wykonaj wszystkie ${target.targetSets} serie.` : null,
    tooEasy ? `RIR był wyższy niż cel – możesz pracować bliżej upadku.` : null,
  ]
    .filter(Boolean)
    .join(' ');

  return {
    kind: 'keep',
    title: refWeight > 0 ? `Zostań przy ${kg} kg i dodaj powtórzenia` : 'Dodaj powtórzenia',
    detail: extra || `Celuj w ${target.repMax} powt. w każdej serii przy RIR ${rirLabel}.`,
    suggestedWeight: refWeight,
    referenceWeight: refWeight,
  };
}

export function rangeLabel(min: number, max: number): string {
  return min === max ? String(min) : `${min}–${max}`;
}
