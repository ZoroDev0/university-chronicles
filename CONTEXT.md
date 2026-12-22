# Context

Read this first if you are new to this repo, whether you are a person or an AI assistant. It says what the repo is for, the rules to follow, and what is still open. Last updated 22 December 2026.

## What this repo is

One public home for all of Sasanka's B.Tech computer science work: projects with their reports, what was learned each year, and coding challenges. Projects that can run online should be hosted on Vercel or Railway, whichever suits them.

## Layout

| Path | What is there |
|---|---|
| [`projects/`](projects) | 29 projects, one folder each. [The project list](projects/README.md) has the tech, report and hosting for every one |
| [`learning/`](learning) | `1st-year` to `4th-year`, each with its own `certificates` folder |
| [`challenges/`](challenges) | JavaScript challenges, and a `leetcode` folder |
| [`assets/`](assets) | The banner and project covers used on the front page |
| [`HOW-TO-USE.md`](HOW-TO-USE.md) | Daily steps for adding and pushing work |

## Rules

1. Do not change, move or delete existing project code unless Sasanka asks for that change.
2. The original folders (`Projects`, `Learning` and `Challenges` in `D:\Collage`) are read-only. Work in `D:\Collage\university-chronicles`, and copy things in.
3. This repo is public. Never add passwords, API keys, `.env` files or private keys. Some original folders contain them, so check every file you copy.
4. Ask before publishing another person's name, photo, CV or contact details.
5. Do not rename or move `BinBot`, `Fraud-Ring` or `LawLoop`. Their live sites deploy from those paths.
6. Leave out `.git`, `node_modules`, virtual environments and build output when copying a project in.
7. Keep the existing Git history. Do not force-push.

## How changes go live

`main` is the branch everyone sees. A push or merge to `main` can restart the BinBot, Fraud-Ring and LawLoop sites on Railway, even when their code did not change. After a merge, check that all three still open.

AI assistants should put changes on a separate branch and let Sasanka merge them.

## Hosting

| Project | Status |
|---|---|
| BinBot, Fraud-Ring, LawLoop | Live on Railway |
| axion-motors, cardify, fruit-slice-arena, indian-odyssey, projectile-game, regex-forge | Live on Vercel |
| student-achievement-system | Builds without errors, ready for Vercel |
| sentineliq | The `dashboard` folder builds without errors, ready for Vercel |
| furniroute | Not ready: type errors in `components/app` need fixing. Also needs a database URL |
| chopper, cinemora | Not test-built. Each has several services, so Railway fits |
| binbot-fullstack, agrinext-crop-disease-detection | Not test-built. Railway fits |
| quickbite-food-delivery-backend | Not test-built. Needs MongoDB and Firebase |
| spotify-clone | Only a starter, nothing to host yet |
| The other 11 | Desktop, console, script or database projects that run on a computer |

The live links are in [the project list](projects/README.md). When connecting this repo to a host, set the root directory to the project's own folder.

## Good to know

- `BinBot` and `binbot-fullstack` are two different builds of the same case study. `BinBot` is the live 3D one.
- Many folders were renamed when they were copied in. Check this list before adding a project, so it is not added twice.

| Original folder | Folder here |
|---|---|
| Accivement | student-achievement-system |
| Automobile-Brand-Website | axion-motors |
| BinBot | binbot-fullstack |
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
- [ ] Test-build and host chopper, cinemora, binbot-fullstack, quickbite and agrinext
- [ ] Set up LeetCode sync into `challenges/leetcode`
- [ ] Add certificates for each year
- [ ] Add third-year and fourth-year work

Update this file when a project goes live, a rule changes or an open item is finished.
