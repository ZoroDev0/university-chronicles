# 🎓 Scholarship Management System

<!-- uc-header:start -->

<p align="center">
  <img src="https://img.shields.io/badge/College%20project-15131a?style=flat-square" alt="College project">
  <img src="https://img.shields.io/badge/Status-Runs%20locally-5b5650?style=flat-square" alt="Status: Runs locally">
  <img src="https://img.shields.io/badge/C%2B%2B17-30363d?style=flat-square" alt="C++17">
  <img src="https://img.shields.io/badge/Qt-30363d?style=flat-square" alt="Qt">
</p>

<p align="center"><a href="../README.md">All projects</a></p>

<!-- uc-header:end -->

A desktop app for running a college scholarship scheme. Students register, see which scholarships they qualify for and apply; an admin reviews the applications and approves or rejects them. Built with **C++17** and **Qt Widgets**, with all data kept in plain text files, so there is no database to install.

<p align="center"><a href="https://chronicles-demos.vercel.app/scholarship-management-system/"><b>▶ Watch the demo video</b></a></p>

## What it does

| For students | For the admin |
|---|---|
| Register with name, email, income and marks | Protected by an admin password, chosen on first use |
| See every scholarship with a live ✓ eligible / ✗ not eligible check | Approve, reject or delete applications |
| Apply in one click (applying twice is blocked) | Add scholarships with their own marks and income limits |
| Track each application: Pending, Approved, Rejected | Add students with an email and a temporary password |

**Eligibility rule:** a student qualifies when `marks ≥ minimum marks` **and** `family income ≤ maximum income`.

## Build and run

You need a C++17 compiler, CMake 3.16+ and Qt 6 (Qt 5.15 also works with the `.pro` file).

```bash
cd projects/scholarship-management-system
cmake -S . -B build
cmake --build build
./build/ScholarshipSystem          # Windows: build\Debug\ScholarshipSystem.exe
```

Run it from the project folder so it finds the `data/` folder. Prefer Qt Creator? Open `ScholarshipSystem.pro` and press Run.

<details>
<summary>Installing Qt</summary>

- **Ubuntu / Debian:** `sudo apt install build-essential cmake qt6-base-dev`
- **macOS:** `brew install cmake qt`, then add `-DCMAKE_PREFIX_PATH=$(brew --prefix qt)` to the first cmake command
- **Windows:** install Qt 6 with the [Qt online installer](https://www.qt.io/download-qt-installer-oss) and build from Qt Creator
</details>

## Try it

- **Student:** choose *Student Login* and sign in as `john.doe@email.com` with `password123`. All ten sample students use that password.
- **Admin:** choose *Admin Login*. The first time, the app asks you to pick an admin password (8+ characters); after that it asks for it every time.

## Security

- Passwords are never stored as plain text. Each one is saved as a salted SHA-256 hash (`sha256$salt$hash`).
- The sample students start with plain `password123` so the demo works out of the box; each one is switched to a hash the first time that student logs in.
- The admin password hash lives in `data/admin.txt`, which git ignores, so it never ends up in the repository.
- Names and passwords may not contain `|`, the separator used in the data files.

> This is a college project that stores data in local text files. It is a learning project, not a system for real student records.

## Data files

Everything lives in `data/`, one record per line, fields separated by `|`:

| File | Fields |
|---|---|
| `students.txt` | id, name, email, income, marks, password hash |
| `scholarships.txt` | id, name, minimum marks, maximum income, amount |
| `applications.txt` | id, student id, scholarship id, status, applied date |

## Project layout

```
models/     Student, Scholarship, Application
services/   FileManager (files and login), EligibilityService, Security (password hashing)
ui/         LoginWindow, StudentDashboard, AdminDashboard, StudentRegistrationWindow
data/       sample data
main.cpp    opens the windows and switches between them
```

<!-- uc-footer:start -->

---

<p align="center"><a href="../README.md">← All projects</a> · <a href="../../README.md">University Chronicles</a> · Made by <a href="https://github.com/ZoroDev0">Zoro</a></p>

<!-- uc-footer:end -->
