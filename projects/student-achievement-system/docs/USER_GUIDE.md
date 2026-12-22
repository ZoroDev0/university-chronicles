# SAMS — User Guide

![SAMS Dashboard](screenshots/dashboard.jpg)

## 1. Signing In
- Open the app (`npm run dev` → `http://localhost:5173/`).
- Use the pre-filled institutional credentials (`coordinator@sams.edu` / `sams2026`) or click **Quick Demo Access** to enter the dashboard.
- Click the **AR** profile avatar in the top-right corner (or **Log out** in the sidebar) to sign out anytime.

## 2. Dashboard Overview
- **Timeframe Pills (`Day`, `Week`, `Month`, `Year`)**: Switch the **Achievement Activity** bar chart between status breakdown, category breakdown, 6-month view, and 11-month view.
- **Interactive Stat Cards**: Click **Total Achievements**, **Academic Honors**, **Technical Awards**, or **Sports Medals** to filter the achievements list directly.
- **Calendar & Verification Rate**:
  - Use `‹` and `›` on the 5-day calendar strip to browse real dates, view scheduled events or awards, and click **+ Add** to log an achievement for that date.
  - The **Verification Rate** ring updates automatically as records are added, deleted, or status-cycled.

## 3. Managing Achievements
- **Add Achievement**: Click **+ Add Achievement** (or **+ Add Record** in the sidebar), fill in Student Name, Achievement Title, and Category (`Academic`, `Technical`, or `Sports`), and submit.
- **Table View vs. Card Grid**: Switch between the structured table and reusable `AchievementCard` grid.
- **Status Cycling**: In Table View, click any status pill (`Verified`, `Featured`, `Pending`) to cycle its status.
- **Delete**: Click **Delete** on any row or card to remove the record immediately.
- **Search, Filter, Sort & Pagination**: Search by student name, ID, title, or date; filter by category or year (`2025`, `2026`); sort by date, name, title, or category; and navigate pages with `Pagination`.

## 4. Demonstrating the Empty State
1. Open **Settings** from the left sidebar (or profile menu).
2. Click **Clear All Records (Test Empty State)**.
3. The dashboard displays *"No achievements available."* with an **+ Add Achievement** button.
4. Click **Restore 75 Sample Records** in Settings to repopulate the dataset.
