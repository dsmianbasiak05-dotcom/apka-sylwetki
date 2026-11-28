import { describe, expect, it } from 'vitest';
import { suggestProgression, repZone, formatKg } from './progression';
import { createSession, lastPerformance, sessionProgress, sessionStats } from './session';
import { parseAppData, sanitizeSetValues } from './validation';
import { PLAN } from './plan';
import { reducer } from '../state/reducer';
import type { AppData, SetEntry } from './types';
import { LocalStorageRepository, STORAGE_KEY } from '../storage/repository';

const target = { repMin: 6, repMax: 10, rirMin: 1, rirMax: 2, increment: 2.5, targetSets: 3 };
const sets = (...v: [number, number, number][]): SetEntry[] =>
  v.map(([weight, reps, rir], i) => ({ id: `s${i}`, weight, reps, rir, done: true }));

describe('progresja', () => {
  it('brak historii → pierwszy trening', () => {
    expect(suggestProgression(target, null).kind).toBe('first');
  });

  it('10 powt. we wszystkich seriach przy RIR 1–2 → zwiększ ciężar', () => {
    const s = suggestProgression(target, sets([80, 10, 2], [80, 10, 1], [80, 10, 1]));
    expect(s.kind).toBe('increase');
    expect(s.suggestedWeight).toBe(82.5);
  });

  it('górny zakres nieosiągnięty → zostań przy ciężarze', () => {
    const s = suggestProgression(target, sets([80, 10, 2], [80, 9, 1], [80, 8, 1]));
    expect(s.kind).toBe('keep');
    expect(s.suggestedWeight).toBe(80);
    expect(s.detail).toContain('3 powt');
  });

  it('górny zakres przy RIR 0 (poniżej celu) → utrwal', () => {
    expect(suggestProgression(target, sets([80, 10, 0], [80, 10, 0], [80, 10, 0])).kind).toBe('consolidate');
  });

  it('za mało serii nie daje progresji', () => {
    expect(suggestProgression(target, sets([80, 10, 2], [80, 10, 2])).kind).toBe('keep');
  });

  it('większość serii poniżej zakresu przy niskim RIR → rozważ zmniejszenie', () => {
    const s = suggestProgression(target, sets([100, 5, 0], [100, 4, 0], [100, 6, 1]));
    expect(s.kind).toBe('decrease');
    expect(s.suggestedWeight).toBe(95);
  });

  it('ignoruje niewykonane serie', () => {
    const s = sets([80, 10, 2], [80, 10, 2], [80, 10, 2]);
    s[2].done = false;
    expect(suggestProgression(target, s).kind).toBe('keep');
  });

  it('strefy i formatowanie', () => {
    expect(repZone(5, target)).toBe('below');
    expect(repZone(10, target)).toBe('top');
    expect(formatKg(82.5)).toBe('82,5');
    expect(formatKg(1.25)).toBe('1,25');
  });
});

describe('sesje', () => {
  const w = PLAN.workouts[0];

  it('tworzy sesję z numerem i prefilluje ostatnim wynikiem', () => {
    const s1 = createSession(w, []);
    expect(s1.sessionNumber).toBe(1);
    expect(s1.exercises).toHaveLength(w.exercises.length);
    let data: AppData = { schemaVersion: 1, sessions: [s1] };
    const ex = s1.exercises[0];
    data = reducer(data, { type: 'set/update', sessionId: s1.id, exerciseId: ex.exerciseId, setId: ex.sets[0].id, patch: { weight: 60, reps: 9, rir: 1, done: true } });
    data = reducer(data, { type: 'session/finish', sessionId: s1.id, at: new Date().toISOString() });
    const s2 = createSession(w, data.sessions);
    expect(s2.sessionNumber).toBe(2);
    expect(s2.exercises[0].sets[0]).toMatchObject({ weight: 60, reps: 9, rir: 1, done: false });
    expect(lastPerformance(data.sessions, ex.exerciseId)?.session.id).toBe(s1.id);
  });

  it('postęp, dodawanie i usuwanie serii', () => {
    const s = createSession(w, []);
    let data: AppData = { schemaVersion: 1, sessions: [s] };
    const ex = s.exercises[0];
    for (const set of ex.sets) data = reducer(data, { type: 'set/update', sessionId: s.id, exerciseId: ex.exerciseId, setId: set.id, patch: { done: true } });
    expect(sessionProgress(data.sessions[0]).done).toBe(1);
    data = reducer(data, { type: 'set/add', sessionId: s.id, exerciseId: ex.exerciseId });
    expect(data.sessions[0].exercises[0].sets).toHaveLength(ex.sets.length + 1);
    expect(sessionProgress(data.sessions[0]).done).toBe(0);
    const added = data.sessions[0].exercises[0].sets.at(-1)!;
    data = reducer(data, { type: 'set/delete', sessionId: s.id, exerciseId: ex.exerciseId, setId: added.id });
    expect(sessionProgress(data.sessions[0]).done).toBe(1);
    expect(sessionStats(data.sessions[0]).doneSets).toBe(ex.sets.length);
  });

  it('zastosowanie ciężaru zmienia tylko niewykonane serie', () => {
    const s = createSession(w, []);
    const ex = s.exercises[0];
    let data: AppData = { schemaVersion: 1, sessions: [s] };
    data = reducer(data, { type: 'set/update', sessionId: s.id, exerciseId: ex.exerciseId, setId: ex.sets[0].id, patch: { weight: 50, done: true } });
    data = reducer(data, { type: 'exercise/applyWeight', sessionId: s.id, exerciseId: ex.exerciseId, weight: 55 });
    expect(data.sessions[0].exercises[0].sets.map((x) => x.weight)).toEqual([50, 55, 55]);
  });

  it('jedna aktywna sesja na trening', () => {
    const a = createSession(w, []);
    const b = createSession(w, []);
    const data = reducer(reducer({ schemaVersion: 1, sessions: [] }, { type: 'session/add', session: a }), { type: 'session/add', session: b });
    expect(data.sessions).toHaveLength(1);
  });
});

describe('walidacja i zapis', () => {
  it('normalizuje wartości serii', () => {
    expect(sanitizeSetValues({ weight: -5, reps: 7.6, rir: 99 })).toEqual({ weight: 0, reps: 8, rir: 10 });
    expect(sanitizeSetValues({ weight: NaN, reps: 3, rir: 1 }).weight).toBe(0);
  });

  it('odrzuca uszkodzone sesje i nieznany format', () => {
    const good = createSession(PLAN.workouts[1], []);
    const r = parseAppData({ schemaVersion: 1, sessions: [good, { id: 1 }] });
    expect(r.data.sessions).toHaveLength(1);
    expect(r.rejected).toBe(1);
    expect(() => parseAppData({ foo: 1 })).toThrow();
  });

  it('zapisuje i odczytuje z localStorage, chroni uszkodzone dane', () => {
    localStorage.clear();
    const repo = new LocalStorageRepository(localStorage);
    const s = createSession(PLAN.workouts[2], []);
    repo.save({ schemaVersion: 1, sessions: [s] });
    expect(repo.load().data.sessions[0].id).toBe(s.id);
    localStorage.setItem(STORAGE_KEY, '{zepsute');
    const res = repo.load();
    expect(res.data.sessions).toHaveLength(0);
    expect(res.warning).toBeTruthy();
    expect(localStorage.getItem('fullbody42.data.corrupt-backup')).toBe('{zepsute');
  });
});
