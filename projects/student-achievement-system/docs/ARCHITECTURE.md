# SAMS — Component Architecture

## Overview

The **Student Achievement Management System (SAMS)** follows a unidirectional React data flow where `App.jsx` owns the `achievements` array via `useState` as the single source of truth.

```text
App.jsx (useState: achievements, user, filters, pagination, selectedDate)
 ├── LoginPage.jsx          (Authentication gate & demo login)
 ├── Sidebar.jsx            (Navigation, category counts, quick add, logout)
 ├── Navbar.jsx             (Search input, notifications, interactive profile menu)
 ├── DashboardStats.jsx     (Clickable Total / Academic / Technical / Sports cards)
 ├── AchievementChart.jsx   (Timeframe-driven bar chart)
 ├── CalendarWidget.jsx     (5-day date strip + live Verification Rate ring)
 ├── FullCalendarView.jsx   (Full-month Sun–Sat calendar & daily agenda)
 ├── StudentsDirectory.jsx  (75-student roster with search, sort, dept filter, pagination)
 ├── AnalyticsView.jsx      (Smooth SVG spline velocity graph + dept/category share)
 ├── SearchFilter.jsx       (Search, category pills, year filter, sort dropdown)
 ├── AchievementList.jsx    (Maps filtered records to AchievementCard)
 │    └── AchievementCard.jsx (Reusable card receiving achievement + onDelete props)
 ├── AchievementForm.jsx    (Controlled inputs, validation, ID generation, reset)
 ├── Pagination.jsx         (Reusable page & page-size controls)
 └── EmptyState.jsx         (Conditional empty-state & filter-reset UI)
```

## Key State Operations

- **Add Achievement**: `setAchievements((prev) => [newAchievement, ...prev])`
- **Delete Achievement**: `setAchievements((prev) => prev.filter((item) => item.id !== id))`
- **Derived Filtering & Sorting**: Computed from `achievements` using `.filter()` and `.sort()` without mutating the source state.
