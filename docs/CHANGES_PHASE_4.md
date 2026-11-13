# Changes - Phase 4: State and safe storage

Date: 2026-11-13
Status: **gate passed** (results in section 5)

Phase 4 was partly folded into Phase 5 (the store existed because the UI needed
state), but the export/import path, the tests and the privacy document were
missing. This phase completes it.

---

## 1. What the phase required

From `PROMPT.md`:

- Zustand store with persistence; every read/write in try/catch; start from
  labeled synthetic demo data when storage is empty or blocked.
- Optional IndexedDB via Dexie for longer histories.
- **JSON/CSV export and import** to protect against cleared browser data.
- Settings: crew member, environment mode, baseline reset.
- Gate: simulate storage failure; app still works; export/import round-trips.

## 2. Files created

| File                             | Purpose                                                                                                                                   |
| -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `src/store/export.ts`            | Export to JSON and CSV, import with full validation, `normaliseHistory`, `exportFileName`, `downloadFile`.                                |
| `src/components/DataSection.tsx` | Settings UI: export JSON/CSV, import file, reset personal baseline, retry storage.                                                        |
| `src/tests/store.test.ts`        | 41 tests: storage wrappers, **simulated storage failure**, export shapes, import validation, JSON and CSV round-trips, store integration. |
| `PRIVACY.md`                     | What data exists, where it lives, retention, what is sent to Earth, who sees it, risks.                                                   |
| `scripts/verify-phase4.mjs`      | The Phase 4 gate driven in a real browser.                                                                                                |
| `docs/CHANGES_PHASE_4.md`        | This file.                                                                                                                                |

## 3. Files changed

| File                               | Change                                                                                                                           |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `src/store/store.ts`               | Added `importHistory`, `resetBaseline`, `retryStorage`; `synthetic` is recomputed from the imported records.                     |
| `src/components/SettingsPanel.tsx` | Mounts `DataSection`; `Clear history` replaced by the confirmed "Reset personal baseline".                                       |
| `src/App.tsx`                      | **Bug fix:** Settings and Guide are now reachable when the history is empty. The no-data card also offers "Import a saved file". |
| `src/styles/cards.css`             | Styles for the data section, its messages and the danger action.                                                                 |
| `CHANGELOG.md`                     | Phase 4 entry.                                                                                                                   |

## 4. Design decisions

1. **Export is versioned.** The JSON carries `format: "astronaut-health"` and
   `version: 1`. An import of another version is refused with a clear message
   rather than guessed at.
2. **Imported files are untrusted.** Size-limited to 1 MB, at most 1,100
   records, every value range-checked against `plausibleRange`. Values outside
   the range are **dropped with a warning**, never clamped — a silent correction
   would change a crew member's data.
3. **Unknown fields are discarded,** so a crafted file cannot inject properties
   into state. A record with no valid reading at all is rejected instead of
   creating an empty day.
4. **Both shapes are accepted.** A JSON export nests readings under `values`; a
   CSV row carries them at the top level. Validation reads the nested form when
   present, otherwise the row. (This was a real bug: the first version of the
   import only understood CSV rows, and the JSON round-trip test caught it.)
5. **Reset baseline clears the history,** because a personal baseline is computed
   from the previous 14 records. There is nothing else to reset. The crew name,
   environment and display settings are kept, and the action is behind a
   confirmation.
6. **IndexedDB/Dexie is deferred.** It is marked optional in the prompt and adds
   a dependency for a longer history than a demo produces. It is listed in
   `docs/BACKLOG.md`.

## 5. Gate results (real output)

### Automated (Vitest)

```
npm run lint       -> pass, 0 problems
npm run typecheck  -> pass, 0 errors
npm test           -> 6 files, 258 tests passed
npm run build      -> pass, 72 modules
                      (index.html 1.18 kB, CSS 39.54 kB, JS 328.66 kB / 101.49 kB gzip)
```

The Phase 4 tests are the 41 in `src/tests/store.test.ts`, including:

- storage wrappers return `ok:false` and never throw when `getItem`, `setItem`,
  `removeItem` or the availability probe throws;
- **storage failure simulation:** every storage call throws, and the app still
  adds a check-in and records a readable error;
- JSON and CSV export shapes, quoting and escaping;
- import validation: bad days, impossible values dropped, unknown fields
  discarded, long notes capped, oversized files refused, future versions
  refused, too many records refused;
- **round-trips:** JSON export → import and CSV export → import both return the
  original records;
- `importHistory` loads records and recomputes the synthetic flag;
- `resetBaseline` clears history but keeps crew and settings;
- a stored history survives a persist/read cycle.

### In a real browser (`scripts/verify-phase4.mjs`)

```
{
  "pass": {
    "exported": true,                    // 94 records, format + version correct
    "resetClearedHistory": true,         // 0 records after reset
    "settingsReachableAfterReset": true, // fixed bug, see section 3
    "importRestoredEveryRecord": true,   // 94 of 94, "Imported 94 records."
    "blockedStorageStillWorks": true     // AppStorage blocked before load:
                                         // 4 KPI cards, body scanner present,
                                         // SYNTHETIC DEMO DATA label shown,
                                         // 0 app console errors
  }
}
```

Note on the browser run: Vite's HMR WebSocket is refused by local-network policy
in this sandbox. Those two messages are dev-server plumbing, not the app, and
are excluded from the error count by a documented filter in the script.

## 6. Bugs found and fixed

| Bug                                                                                                                                     | How it was found                                        | Fix                                                                                                |
| --------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Importing our own JSON failed — the importer only read metrics from the top level of a row                                              | The JSON round-trip test failed                         | Validation reads `values` when present, else the row                                               |
| A record whose values were all out of range was accepted as an empty day                                                                | A validation test failed                                | A record with no valid reading is now rejected                                                     |
| **Clearing the history made Import unreachable** — the shell fell through to the no-data card, so the file picker could never be opened | The browser gate could not find the input after a reset | Settings and Guide are reachable without a check-in; the no-data card offers "Import a saved file" |

## 7. Known gaps

- **IndexedDB (Dexie) is not implemented.** Optional in the prompt; recorded in
  `docs/BACKLOG.md`.
- **Import replaces rather than merges.** Merging two histories is not offered.
- **No encryption on the export file.** It is plain JSON/CSV; the crew member is
  expected to keep it on an encrypted device. Listed under residual risk in
  `PRIVACY.md`.
- The gate was run in Chromium. Firefox and Safari storage-quota behaviour has
  not been tested.

## 8. Next phase

Phase 6 (reminders, engagement, daily loop), then Phase 7 (offline PWA).
