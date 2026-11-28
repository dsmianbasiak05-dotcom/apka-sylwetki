# FULL BODY 4.2 – SYLWETKA X

Dziennik treningowy dla 4-dniowego planu Full Body (A–D) z podwójną progresją opartą o RIR.

## Uruchomienie

```bash
npm install
npm run dev      # tryb deweloperski
npm test         # testy logiki (Vitest)
npm run build    # build produkcyjny do dist/
```

## Struktura

```
src/
  domain/      # logika niezależna od UI
    plan.ts         – plan treningowy (jedyne miejsce z danymi ćwiczeń)
    progression.ts  – sugestie progresji (ciężar / powtórzenia / RIR)
    session.ts      – tworzenie sesji, postęp, statystyki, ostatnie wyniki
    validation.ts   – walidacja i normalizacja danych
  storage/     # DataRepository + implementacja localStorage, eksport/import JSON
  state/       # reducer + context (AppStore)
  components/  # karty, WheelPicker, SetEditorSheet, RestTimer, dialogi
  screens/     # Home (Trening/Historia), Workout, Session (szczegóły)
```

## Zasady progresji

- wszystkie serie na górnej granicy zakresu i RIR ≥ minimum celu → **zwiększ ciężar** o krok ćwiczenia,
- górna granica, ale RIR poniżej celu → **zostań i utrwal**,
- większość serii poniżej dolnej granicy przy niskim RIR → **rozważ zmniejszenie**,
- w pozostałych przypadkach → **zostań przy ciężarze i dokładaj powtórzenia**.

Ciężar zmienia się tylko po kliknięciu „Zastosuj” na karcie ćwiczenia.

## Dane

Zapis w `localStorage` (`fullbody42.data.v1`), z walidacją przy odczycie i kopią uszkodzonych danych.
Sesje przechowują kopię parametrów ćwiczeń, więc zmiana planu nie zmienia historii.
Warstwa `DataRepository` pozwala później dodać synchronizację z serwerem.
