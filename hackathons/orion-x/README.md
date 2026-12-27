# Orion-X: seismic detection across the solar system

<!-- uc-header:start -->

<p align="center">
  <img src="https://img.shields.io/badge/Hackathon-NASA%20Space%20Apps%202024%20%C2%B7%205th%2C%20state%20round-6b3fa0?style=flat-square" alt="Hackathon: NASA Space Apps 2024 · 5th, state round">
  <img src="https://img.shields.io/badge/Team-Orion--X-15131a?style=flat-square" alt="Team Orion-X">
  <img src="https://img.shields.io/badge/Status-Runs%20locally-5b5650?style=flat-square" alt="Status: Runs locally">
  <img src="https://img.shields.io/badge/Python-30363d?style=flat-square" alt="Python">
  <img src="https://img.shields.io/badge/ObsPy-30363d?style=flat-square" alt="ObsPy">
  <img src="https://img.shields.io/badge/scikit--learn-30363d?style=flat-square" alt="scikit-learn">
</p>

<p align="center"><a href="docs">Slides</a> · <a href="../README.md">All hackathon projects</a></p>

<p align="center"><img src="outputs/figures/fig-09.png" width="100%" alt="orion-x screenshot"></p>

<!-- uc-header:end -->

<p align="center"><a href="https://chronicles-demos.vercel.app/orion-x/"><b>▶ Watch the demo video</b></a></p>


**NASA Space Apps Challenge 2024** · challenge: *Seismic Detection Across the Solar System* (advanced) · team **Orion-X**

Our hackathon notebook finds moonquakes and marsquakes in real NASA data: Apollo 12 seismometer records from the Moon and InSight records from Mars. It tries two things: a short-term/long-term average (STA/LTA) trigger that marks where a quake starts in a noisy trace, and a small classifier for the quake type in the Apollo catalogue.

## The team

| Member | |
|---|---|
| Sasanka Sekhar Kundu (Zoro) | [ZoroDev0](https://github.com/ZoroDev0) |
| Bhavesh Dutta | [bhaveshdutta12](https://github.com/bhaveshdutta12) |
| Suparna | |
| Purvesh | |
| Johnson | |
| Aryan | |

The original repository is [bhaveshdutta12/Orion-X](https://github.com/bhaveshdutta12/Orion-X) (October 2024). This folder keeps our work as it was and adds what is needed to run it today.

## What is in this folder

| Path | What it is |
|---|---|
| `notebooks/orion-x-2024-original.ipynb` | The notebook exactly as we submitted it in 2024 (written for Google Colab) |
| `notebooks/orion-x.ipynb` | The same notebook, adapted to run locally, **with the outputs of a full run** |
| `outputs/` | Every chart (`figures/`) and CSV that the run produced |
| `docs/Orion-X-presentation.pptx` | The slides we presented |
| `scripts/get_data.py` | Downloads the part of the official NASA data pack the notebook needs |
| `requirements.txt` | The library versions used for the run |

## Results of the run (December 2026)

| Step | Result |
|---|---|
| Quake-type classifier, Random Forest | **93.8%** accuracy on 16 held-out Apollo 12 events |
| Quake-type classifier, Logistic Regression | 87.5% accuracy |
| STA/LTA on the catalogue | 24 candidate events above a ratio of 1.5 (`outputs/detected_events_sta_lta.csv`) |
| STA/LTA trigger on a waveform | Picks the onset of Apollo 12 event evid00192 (4 May 1975) |
| Mars InSight | Detections in both training traces (`outputs/mars_detection_catalog.csv`) |

These match the numbers in our 2024 notebook.

| Figure | Shows |
|---|---|
| `fig-01` | How many impact, deep and shallow moonquakes the Apollo 12 catalogue has |
| `fig-02`, `fig-03` | Confusion matrices: Random Forest and Logistic Regression |
| `fig-04` | STA/LTA ratio over the catalogue, with the 1.5 threshold |
| `fig-05`, `fig-06` | An Apollo 12 trace with the catalogued arrival, in relative and absolute time |
| `fig-07` | The same trace band-pass filtered (0.5 to 1 Hz) with its spectrogram |
| `fig-08`, `fig-09` | ObsPy's STA/LTA characteristic function and the trigger on and off points |
| `fig-10`, `fig-11` | The two Mars InSight traces with the first detection marked |

## Run it

```bash
cd hackathons/orion-x
python -m venv .venv && .venv/Scripts/activate      # macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
python scripts/get_data.py                           # about 420 MB download, 720 MB on disk, into data/
pip install jupyterlab && jupyter lab notebooks/orion-x.ipynb   # or open it in VS Code
```

`data/` is git-ignored. The data is the official challenge pack from NASA Space Apps 2024
([space_apps_2024_seismic_detection.zip](https://wufs.wustl.edu/SpaceApps/data/space_apps_2024_seismic_detection.zip), 2.3 GB);
the script downloads only the Apollo 12 catalogue and traces, the ten Apollo 15 test files and the Mars InSight training set.
`python scripts/get_data.py --all` downloads the whole pack.

## What changed from the 2024 notebook

- Paths point to `data/` instead of our Google Drive, and the `pip install` and Drive-mount cells are gone.
- Charts and CSVs are saved to `outputs/` as well as shown. Two cells used to write into the data folder (one overwrote the official Mars catalogue); they now write to `outputs/`.
- One crash fixed: the plotting cells used `tr_times` and `tr_data` before they were defined.
- Accuracy was printed as a fraction with a `%` sign (0.94%); it now prints as a percentage (93.8%).
- Libraries updated: pandas 3, scikit-learn 1.9, Matplotlib 3.11, SciPy 1.17. ObsPy is 1.4.1, the newest release whose compiled parts run on this Windows machine (Application Control blocks the 1.5 build); on other machines 1.5 should also work.

## Notes

- The classifier learns from catalogue fields (time of day, date, relative time), not from the waveforms, and the test set is 16 events, so treat the accuracy as a hackathon result.
- The first STA/LTA chart runs over the catalogue's relative times; the waveform STA/LTA (figures 8 and 9) is the one that actually finds a quake onset.

<!-- uc-footer:start -->

---

<p align="center"><a href="../README.md">← All hackathon projects</a> · <a href="../../README.md">University Chronicles</a> · Made by <a href="https://github.com/ZoroDev0">Zoro</a></p>

<!-- uc-footer:end -->
