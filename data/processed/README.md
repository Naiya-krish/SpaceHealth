# data/processed

Derived, reproducible outputs of the notebooks in `notebooks/`. Every file here
must be regenerable from `data/raw/` by re-running a notebook.

- Name files `<source>_<step>_<version>.csv` (e.g. `synthetic_clean_v1.csv`).
- Record the producing notebook and its inputs in `docs/DATA_CARD.md`.
- The `.gitignore` excludes everything here except this README; commit a
  processed file only if it is small, synthetic and needed for the demo.

Current contents: none.
