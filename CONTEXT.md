# Context

Read this first if you are new to this repo, whether you are a person or an AI assistant. It says what the repo is for, the rules to follow, and what is still open. Last updated 25 December 2026.

## What this repo is

One public home for all of Sasanka's B.Tech computer science work: projects with their reports, what was learned each year, and coding challenges. Projects that can run online should be hosted on Vercel or Railway, whichever suits them.

## Layout

| Path | What is there |
|---|---|
| [`projects/`](projects) | 28 projects, one folder each. [The project list](projects/README.md) has the tech, report and hosting for every one |
| [`hackathons/`](hackathons) | 5 hackathon projects: Orion-X, AgriNext, Ocean-X, KrishiOS, Shadow. [The hackathon list](hackathons/README.md) has the event and team for each |
| [`learning/`](learning) | `1st-year` to `4th-year`, each with its own `certificates` folder |
| [`challenges/`](challenges) | JavaScript challenges, and a `leetcode` folder |
| [`assets/`](assets) | The banner and project covers used on the front page |
| [`HOW-TO-USE.md`](HOW-TO-USE.md) | Daily steps for adding and pushing work |
| [`setup.ps1`](setup.ps1) | Installs every project's packages on this computer |

## Rules

1. Do not change, move or delete existing project code unless Sasanka asks for that change.
2. `D:\Collage\university-chronicles` is the only copy of the college work. The old `Projects`, `Learning` and `Challenges` folders were merged in and removed on 25 December 2026. Do not keep a second copy of a project anywhere.
3. This repo is public. Never add passwords, API keys, `.env` files or private keys. Some original folders contain them, so check every file you copy.
4. Ask before publishing another person's name, photo, CV or contact details.
5. Do not rename or move `BinBot`, `Fraud-Ring` or `LawLoop`. Their live sites deploy from those paths.
6. Every project must install from its own list: `package-lock.json` (or `pnpm-lock.yaml`), `requirements.txt`, or `pom.xml`. Commit the list, never the installed folders. `.\setup.ps1` installs them all.
7. Do not force-push. (History was rewritten once, on 25 December 2026, to remove an old email address and generated files.)
8. Files kept on this computer only: `.env` files, training data, big demo videos and the `_local/` folder. Git ignores them, so they need their own backup.
9. Contact details in this repo are zorodev.exe@gmail.com and zorodev.in. Do not use any other email, or the old studio name that came before Zorodev.

## How changes go live

`main` is the branch everyone sees. Since 29 December 2026 every Railway service built from this repo has Watch Paths, so a push rebuilds only the service whose own folder changed. Changes to `.md` files and `docs/` folders never rebuild anything.

| Railway service | Rebuilds when this changes |
|---|---|
| BinBot | `projects/BinBot/` |
| Fraud-Ring backend, frontend | `projects/Fraud-Ring/backend/`, `projects/Fraud-Ring/frontend/` |
| LawLoop api, web | `projects/LawLoop/apps/api/`, `projects/LawLoop/apps/web/` and their files in `infrastructure/` |
| Cinemora frontend, backend | `projects/cinemora/frontend/`, `projects/cinemora/backend/` |

A new project added here rebuilds nothing on Railway. When you connect a new Railway service to this repo, set its Watch Paths (Settings, Watch Paths) to its own folder, such as `/projects/<name>/**`, or every push will rebuild it. After a push that changed one of these folders, check that its site still opens.

AI assistants should put changes on a separate branch and let Sasanka merge them.

## Hosting

| Project | Status |
|---|---|
| BinBot, Fraud-Ring, LawLoop | Live on Railway |
| axion-motors, cardify, fruit-slice-arena, indian-odyssey, projectile-game, regex-forge | Live on Vercel |
| student-achievement-system, macos-portfolio | Build without errors, ready for Vercel |
| sentineliq | The `dashboard` folder builds without errors, ready for Vercel |
| furniroute | Builds without errors. Needs a database URL |
| ocean-x | Next.js front end fits Vercel; the FastAPI back end has a Dockerfile for Render. Ships a small data snapshot; `scripts/setup-data.py` fetches the full datasets |
| krishios | The website was live on Vercel from the old repo (still up, not updated). Firebase config files stay local (`flutterfire configure` makes new ones) |
| orion-x | A notebook, not a site. `scripts/get_data.py` fetches only the needed part of the 2.3 GB NASA data pack into `data/` (git-ignored); the run's figures and CSVs are committed in `outputs/` |
| shadow | Web app fits Vercel; the API has a `render.yaml` for Render. The Android app and browser extension are built from the same folder |
| chopper, cinemora | Not test-built. Each has several services, so Railway fits |
| agrinext-crop-disease-detection | Not test-built. Railway fits |
| quickbite-food-delivery-backend | Not test-built. Needs MongoDB and Firebase |
| spotify-clone | Only a starter, nothing to host yet |
| The other 11 | Desktop, console, script or database projects that run on a computer |

The live links are in [the project list](projects/README.md). When connecting this repo to a host, set the root directory to the project's own folder.

## Good to know

- Many folders were renamed when they were copied in. Old names, for reference:

| Old folder name | Folder here |
|---|---|
| Accivement | student-achievement-system |
| Automobile-Brand-Website | axion-motors |
| BinBot-1 | BinBot |
| DB File  Management | db-file-manager |
| Encription-Decription | aes-encryption |
| Food Delivery Backend Development Project | quickbite-food-delivery-backend |
| fruit-ninja | fruit-slice-arena |
| Handloom Weaver Cooperative Order Book | handloom-weaver-order-book |
| Local Furniture Dielivery Pool | furniroute |
| Movie | cinemora |
| Old Projects\Crop_Disease_Detection | agrinext-crop-disease-detection |
| onlineExam | online-exam-system |
| Railyway-System | railway-system |
| regex-tester | regex-forge |
| SMS- Scholorship Managemnt System | scholarship-management-system |
| Travel-Website-Using-Bootstrap | indian-odyssey |

## Still open

- [ ] Put student-achievement-system and the sentineliq dashboard on Vercel
- [ ] Fix the furniroute type errors, then host it
- [ ] Test-build and host chopper, cinemora, quickbite and agrinext
- [ ] Set up LeetCode sync into `challenges/leetcode`
- [ ] Add certificates for each year
- [ ] Add third-year and fourth-year work

Update this file when a project goes live, a rule changes or an open item is finished.
