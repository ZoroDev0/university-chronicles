# How to use this repo

The branch to use is `main`. The folder to work in is `D:\Collage\university-chronicles`. It is the only copy of your college work: code, reports and installed packages all live here, and GitHub holds the same code.

## Make every project run

Run this once after cloning, and again after a project gets new packages:

```powershell
cd D:\Collage\university-chronicles
.\setup.ps1
```

It installs each project's packages from its own list (`package-lock.json`, `requirements.txt` or Maven's `pom.xml`), so you get the exact same versions as GitHub. The installed folders (`node_modules`, `.venv`) stay on your computer only. Add `-Only cardify` to set up one project.

What stays on your computer only, and never goes to GitHub:

| What | Where |
|---|---|
| Installed packages | `node_modules`, `.venv` inside each project |
| Passwords and keys | `.env` files inside each project |
| Training data and big videos | the folders each project's `.gitignore` lists |
| Private notes and keepsakes | `_local\` |

Back these up yourself (for example on a pen drive), because GitHub does not have them.

## Every time you add or change something

1. Put your files in the right folder (see the table below).
2. Open PowerShell and run these one by one:

```powershell
cd D:\Collage\university-chronicles
git pull
git add .
git status
git commit -m "Add my new project"
git push
```

`git status` lists what is about to go public, so read it before you commit. Change the message in quotes to say what you added. After `git push`, refresh the GitHub page and your work is there.

## Where things go

| What you have | Put it in |
|---|---|
| A new project | `projects\project-name` |
| A hackathon project | `hackathons\project-name` (and a line in `hackathons\README.md`) |
| Its report | `projects\project-name\docs` |
| Class notes, assignments, practice code | `learning\1st-year` to `learning\4th-year` |
| A certificate | `learning\3rd-year\certificates` (pick your year) |
| A LeetCode solution | `challenges\leetcode` |
| Any other challenge | `challenges\folder-name` |

Use small letters and dashes in new folder names, such as `my-new-project`.

## Start a new project

Create its folder inside `projects` and write your code there. Do not run `git init` inside it, because this repo already tracks it.

Then add one line for it in `projects\README.md`, so it shows up in the project list.

## Bring in a project you already made elsewhere

Copy it with this command, after changing both folder names. It leaves out the old Git history and installed packages. Then run `.\setup.ps1 -Only my-project` to install its packages here, and delete the old folder so there is only one copy.

```powershell
robocopy "C:\Somewhere\My Project" "D:\Collage\university-chronicles\projects\my-project" /E /XD .git node_modules .venv venv .next build dist
```

Leaving out `.git` matters. If it is copied too, GitHub shows an empty folder instead of your code. Its `.env` file comes along, and Git keeps ignoring it.

## Before you push

- This repo is public. Never add passwords, API keys, `.env` files or someone else's personal details. The `.gitignore` file blocks the common ones, but it cannot spot a key typed inside your code.
- GitHub refuses any file over 100 MB.
- BinBot, Fraud-Ring and LawLoop are live on Railway from `main`, so a push can restart them. If you change the code in those folders, the live site changes too.

## Put a project online

| Project type | Use |
|---|---|
| Website, React, Next.js | Vercel |
| Backend, database, Python or Java server | Railway |
| C, C++, Java desktop apps | They run on a computer, so add screenshots instead |

Connect this repo in Vercel or Railway, then set **Root Directory** to the project's folder, such as `projects/student-achievement-system`. Without it, the host tries to build the whole repo and fails.

On Railway, also set **Watch Paths** to that folder, such as `/projects/BinBot/**`. Then only changes to that project restart it.

## If something goes wrong

| Message | What to do |
|---|---|
| `rejected` or `fetch first` | Run `git pull`, then `git push` again |
| `nothing to commit` | Nothing changed, or the file is not saved in this folder |
| `not a git repository` | Run `cd D:\Collage\university-chronicles` first |

To undo a `git add` before you commit, run `git restore --staged .` and your files stay as they are.

## On another computer

```powershell
git clone https://github.com/ZoroDev0/university-chronicles.git
cd university-chronicles
.\setup.ps1
```

Then copy your `.env` files and `_local` folder over from your backup.
