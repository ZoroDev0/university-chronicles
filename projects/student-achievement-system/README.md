# Student Achievement Management System (SAMS)

<!-- uc-header:start -->

<p align="center">
  <img src="https://img.shields.io/badge/College%20project-15131a?style=flat-square" alt="College project">
  <img src="https://img.shields.io/badge/Status-Live-2f8f5b?style=flat-square" alt="Status: Live">
  <img src="https://img.shields.io/badge/React-30363d?style=flat-square" alt="React">
  <img src="https://img.shields.io/badge/Vite-30363d?style=flat-square" alt="Vite">
</p>

<p align="center"><a href="https://student-achievements-three.vercel.app/"><b>Open the live site</b></a> · <a href="docs/SAMS_Project_Report.docx">Report</a> · <a href="../README.md">All projects</a></p>

<!-- uc-header:end -->


**Student Excellence & Achievement Portal** — A modern, component-based React JS web application built with Vite for managing **75+ students** and their achievements across **Academic**, **Technical**, and **Sports** categories (2025–2026).

> **Note:** This project uses React `useState` for temporary in-memory achievement management and does not require a backend server or external database.

---

## Live Preview

![SAMS Dashboard Screenshot](docs/screenshots/dashboard.jpg)

---

## Problem Statement

Develop a React application to maintain records of student achievements in academic, technical, and sports activities that satisfies these six core requirements:

1. Create an achievement form with **Student Name**, **Achievement Title**, and **Achievement Category**.
2. Create a reusable `AchievementCard` component to display achievement details using `props`.
3. Use `useState` to store and manage achievement records.
4. Provide **Add Achievement** and **Delete Achievement** functionality.
5. Display all achievement records dynamically.
6. Show an appropriate empty-state message when no achievements are available.

---

## Features

- **Institutional Login Page**: Clean split-panel login screen with email/password validation, one-click **Quick Demo Access**, and working **Log out** flow.
- **75+ Students & 2025–2026 Dataset**: Pre-populated with 75 students across `CSE`, `IT`, `ECE`, `AI & DS`, and `MECH` departments and 75 achievement records spanning **Jan 2025 – Nov 2026**.
- **Interactive Stat Cards**: Real-time summary cards for Total, Academic, Technical, and Sports achievements—clicking any card filters the records list directly.
- **Charts & Analytics & Insights**:
  - Interactive monthly/timeframe bar chart on the Dashboard (`Day`, `Week`, `Month`, `Year`).
  - Smooth cubic-bezier SVG spline velocity graph in **Analytics & Insights** with floating value badges and scope toggles (`2026 (Till Nov)`, `2025 Full Year`, `Weekly (Mon–Sun)`), plus department performance and category share breakdowns.
- **Real Date-Driven Calendar**:
  - 5-day interactive calendar strip on the Dashboard with activity indicators and `+ Add` on any date.
  - Full-month `Sun–Sat` calendar grid with daily agenda and `+ Add on Date`.
  - Live SVG **Verification Rate** ring updated when records are added, deleted, or status-cycled (`Verified` / `Featured` / `Pending`).
- **Search, Sort, Filter & Pagination**:
  - Case-insensitive search across student name, student ID, achievement title, and date.
  - Category pills (`All`, `Academic`, `Technical`, `Sports`), Year filter (`All Years (2025–2026)`, `2026`, `2025`), and multi-option sorting (`Newest`, `Oldest`, `Student A–Z/Z–A`, `Title A–Z`, `Category`).
  - Reusable `Pagination` component across both **Recent Achievements** (Table View & Card Grid) and **Students Directory**.
- **Working Profile Menu & Settings**: Interactive `AR` profile popover with coordinator info, live counts, quick navigation, and a Settings view to clear all records and demonstrate the empty state anytime.

---

## Technologies Used

- **React 19** (Functional Components & Hooks)
- **JavaScript (ES6+)**
- **Vite 6**
- **HTML5 & CSS3** (Custom responsive Bento/Dashboard layout & SVG charts, no external UI/state libraries)

---

## Project Structure

```text
Accivement/
├── docs/
│   └── screenshots/
│       └── dashboard.jpg
├── index.html
├── package.json
├── vite.config.js
├── README.md
└── src/
    ├── components/
    │   ├── AchievementCard.jsx
    │   ├── AchievementChart.jsx
    │   ├── AchievementForm.jsx
    │   ├── AchievementList.jsx
    │   ├── AnalyticsView.jsx
    │   ├── CalendarWidget.jsx
    │   ├── DashboardStats.jsx
    │   ├── EmptyState.jsx
    │   ├── FullCalendarView.jsx
    │   ├── LoginPage.jsx
    │   ├── Navbar.jsx
    │   ├── Pagination.jsx
    │   ├── SearchFilter.jsx
    │   ├── Sidebar.jsx
    │   └── StudentsDirectory.jsx
    ├── data/
    │   └── studentsData.js
    ├── App.jsx
    ├── App.css
    ├── index.css
    └── main.jsx
```

---

## Installation & Running Locally

1. **Install dependencies:**

   ```bash
   npm install
   ```

2. **Start the development server:**

   ```bash
   npm run dev
   ```

3. **Build for production:**

   ```bash
   npm run build
   ```

---

## React Concepts Demonstrated

- **`useState`**: Manages `achievements`, `user` session, controlled form inputs (`studentName`, `title`, `category`), search/sort/year/category filters, pagination, calendar selection, and modal/toast state.
- **Props & Component Composition**: `App` passes achievement data and callbacks down through `AchievementList` to `AchievementCard`, `AchievementForm`, `DashboardStats`, `CalendarWidget`, `Pagination`, and `Navbar`.
- **Controlled Inputs & Event Handling**: Form inputs bind `value` and `onChange` to React state, and `onSubmit` uses `event.preventDefault()` for client-side validation without page reloads.
- **`Array.map()`**: Dynamically renders achievement cards, table rows, paginated student rows, calendar cells, and chart data points with stable `key` props.
- **`Array.filter()` & `Array.sort()`**: Performs immutable record deletion (`prev.filter(item => item.id !== id)`) and derives filtered, sorted views without mutating the source `achievements` array.
- **Conditional Rendering**: Switches cleanly between `LoginPage`, Dashboard views, `<EmptyState />` vs `<AchievementList />`/Table, profile dropdown, and modals.

---

## Future Improvements

- Persist records across browser reloads using `localStorage`.
- Add edit/update capability for existing achievement records.
- Export achievement records to CSV or printable PDF reports.

<!-- uc-footer:start -->

---

<p align="center"><a href="../README.md">← All projects</a> · <a href="../../README.md">University Chronicles</a> · Made by <a href="https://github.com/ZoroDev0">Zoro</a></p>

<!-- uc-footer:end -->
