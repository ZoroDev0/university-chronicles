# Reproducibility

1. **Data identity.** `results/split.json` stores the SHA-256 of `diabetes.csv`. `load_split()` refuses to run if the file changes, so you must re-run notebook 01 after changing the data.
2. **One split.** The 80:20 stratified split is created once (seed 42) and loaded by every notebook.
3. **Seeds.** `random_seed: 42` is passed to `StratifiedKFold`, `RandomizedSearchCV`, every estimator, calibration CV, bootstrap, LIME and SHAP background sampling.
4. **Pinned environment.** `ml-service/requirements.txt` (runtime) and `requirements-dev.txt` (Jupyter, nbconvert, pytest). Every artifact's `metadata.json` records the library versions used for training.
5. **Notebooks as code.** The notebook sources live in `ml-service/scripts/nbdefs/`. Run `python scripts/build_notebooks.py` to regenerate them and `python scripts/run_notebooks.py` to execute them in order. Execution fails loudly on the first error, and outputs are saved in the `.ipynb` files.
6. **Self-checks inside notebooks.**
   * Each model notebook reloads its saved artifact and asserts that it reproduces the test probabilities exactly.
   * SHAP additivity error is reported for each model.
   * Every mandatory graph needs at least two observations computed from the data; `training/reporting.py` enforces this.
7. **Order of execution.** Notebook 01 must run first. Notebooks 02–07 are independent of each other. Notebook 08 needs the results of 02–07 and reports any that are missing. Notebook 11 needs the artifacts. Notebook 12 needs the CDC file, `results/comparison.json` and `results/dataset_metadata.json`.
8. **Expected run time** on a 12-core laptop: about 10 minutes for all 12 notebooks. The slowest are KNN (~2 min, exact SHAP) and the CDC experiment.

## Determinism notes

* Results are deterministic on the same platform and library versions.
* Tiny floating-point differences across operating systems or BLAS builds are possible. Such differences can change a tie-break in a grid search.

## Environment note

On the development machine, Windows Application Control blocked one compiled module of SciPy 1.14.1. SciPy 1.15.3 is therefore pinned and works on Windows and in the Linux Docker image.
