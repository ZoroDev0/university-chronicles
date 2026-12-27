import { useEffect, useState } from 'react';
import {
  INITIAL_STUDENTS,
  INITIAL_ACHIEVEMENTS,
  CALENDAR_EVENTS,
} from './data/studentsData.js';
import LoginPage from './components/LoginPage.jsx';
import Sidebar from './components/Sidebar.jsx';
import Navbar from './components/Navbar.jsx';
import DashboardStats from './components/DashboardStats.jsx';
import AchievementChart from './components/AchievementChart.jsx';
import CalendarWidget from './components/CalendarWidget.jsx';
import FullCalendarView from './components/FullCalendarView.jsx';
import SearchFilter from './components/SearchFilter.jsx';
import AchievementList from './components/AchievementList.jsx';
import AchievementForm from './components/AchievementForm.jsx';
import StudentsDirectory from './components/StudentsDirectory.jsx';
import AnalyticsView from './components/AnalyticsView.jsx';
import Pagination from './components/Pagination.jsx';
import EmptyState from './components/EmptyState.jsx';
import './App.css';

const TIMEFRAMES = ['Day', 'Week', 'Month', 'Year'];
const STATUS_CYCLE = ['Verified', 'Featured', 'Pending'];

const VIEW_TITLES = {
  dashboard: 'Dashboard',
  students: 'Students Directory',
  all: 'All Achievements',
  Academic: 'Academic Achievements',
  Technical: 'Technical Achievements',
  Sports: 'Sports Achievements',
  analytics: 'Analytics & Insights',
  calendar: 'Academic Calendar',
  settings: 'Settings',
  about: 'Help Center & System Info',
};

const ACHIEVEMENTS_KEY = 'sams.achievements.v1';
const USER_KEY = 'sams.user';
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// "28 Dec 2026", the date format the achievement form expects
function todayLabel() {
  const d = new Date();
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

// Achievements are kept in this browser, so added or deleted items survive a reload.
function loadAchievements() {
  try {
    const saved = JSON.parse(localStorage.getItem(ACHIEVEMENTS_KEY));
    if (Array.isArray(saved)) return saved;
  } catch {
    // unreadable storage: fall back to the sample data
  }
  return INITIAL_ACHIEVEMENTS;
}

function loadUser() {
  try {
    return JSON.parse(sessionStorage.getItem(USER_KEY));
  } catch {
    return null;
  }
}

function App() {
  const [user, setUser] = useState(loadUser);
  const [achievements, setAchievements] = useState(loadAchievements);
  const [students] = useState(INITIAL_STUDENTS);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedYear, setSelectedYear] = useState('All');
  const [sortBy, setSortBy] = useState('newest');
  const [timeframe, setTimeframe] = useState('Month');
  const [selectedDate, setSelectedDate] = useState(() => new Date());
  const [viewMode, setViewMode] = useState('table'); // 'table' | 'cards'
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [activeNav, setActiveNav] = useState('dashboard');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [prefillStudent, setPrefillStudent] = useState('');
  const [prefillDate, setPrefillDate] = useState(todayLabel);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
  };

  useEffect(() => {
    try {
      localStorage.setItem(ACHIEVEMENTS_KEY, JSON.stringify(achievements));
    } catch {
      // storage full or blocked: the app still works for this visit
    }
  }, [achievements]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (!isModalOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isModalOpen]);

  const handleLogin = (loggedInUser) => {
    setUser(loggedInUser);
    try {
      sessionStorage.setItem(USER_KEY, JSON.stringify(loggedInUser));
    } catch {
      // ignore: login just won't survive a reload
    }
    showToast(`Welcome back, ${loggedInUser.name}!`, 'success');
  };

  const handleLogout = () => {
    setUser(null);
    sessionStorage.removeItem(USER_KEY);
    setActiveNav('dashboard');
    setIsSidebarOpen(false);
  };

  const openAddModal = (studentName = '', dateStr = todayLabel()) => {
    setPrefillStudent(studentName);
    setPrefillDate(dateStr);
    setIsModalOpen(true);
  };

  // Immutable state update to prepend a newly submitted achievement.
  const addAchievement = (newAchievement) => {
    setAchievements((prev) => [newAchievement, ...prev]);
    setIsModalOpen(false);
    setPrefillStudent('');
    setCurrentPage(1);
    if (activeNav === 'about' || activeNav === 'settings') {
      setActiveNav('dashboard');
    }
    showToast('Achievement added successfully.', 'success');
  };

  // Create a new array without the deleted achievement.
  const deleteAchievement = (id) => {
    setAchievements((prev) => prev.filter((item) => item.id !== id));
    showToast('Achievement deleted successfully.', 'info');
  };

  const cycleAchievementStatus = (id) => {
    setAchievements((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const currentIdx = STATUS_CYCLE.indexOf(item.status || 'Verified');
        const nextStatus = STATUS_CYCLE[(currentIdx + 1) % STATUS_CYCLE.length];
        return { ...item, status: nextStatus };
      })
    );
  };

  const handleSelectNav = (navId) => {
    setActiveNav(navId);
    setCurrentPage(1);
    if (navId === 'dashboard' || navId === 'all') {
      setSelectedCategory('All');
    } else if (
      navId === 'Academic' ||
      navId === 'Technical' ||
      navId === 'Sports'
    ) {
      setSelectedCategory(navId);
    }
  };

  const handleCategoryChange = (category) => {
    setSelectedCategory(category);
    setCurrentPage(1);
    if (category === 'All' && activeNav !== 'dashboard') {
      setActiveNav('all');
    } else if (category !== 'All' && activeNav !== 'dashboard') {
      setActiveNav(category);
    }
  };

  const handleSearchChange = (value) => {
    setSearchQuery(value);
    setCurrentPage(1);
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('All');
    setSelectedYear('All');
    setSortBy('newest');
    setCurrentPage(1);
    setActiveNav('dashboard');
  };

  if (!user) {
    return <LoginPage onLogin={handleLogin} />;
  }

  // Derive filtered & sorted records without mutating the source achievements state.
  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredAchievements = achievements
    .filter((item) => {
      const matchesCategory =
        selectedCategory === 'All' || item.category === selectedCategory;
      const matchesYear =
        selectedYear === 'All' || String(item.year) === selectedYear;
      const matchesSearch =
        !normalizedQuery ||
        item.studentName.toLowerCase().includes(normalizedQuery) ||
        item.title.toLowerCase().includes(normalizedQuery) ||
        (item.studentId && item.studentId.toLowerCase().includes(normalizedQuery)) ||
        (item.date && item.date.toLowerCase().includes(normalizedQuery));
      return matchesCategory && matchesYear && matchesSearch;
    })
    .sort((a, b) => {
      if (sortBy === 'oldest') return (a.timestamp || 0) - (b.timestamp || 0);
      if (sortBy === 'name-asc') return a.studentName.localeCompare(b.studentName);
      if (sortBy === 'name-desc') return b.studentName.localeCompare(a.studentName);
      if (sortBy === 'title-asc') return a.title.localeCompare(b.title);
      if (sortBy === 'category') return a.category.localeCompare(b.category);
      return (b.timestamp || 0) - (a.timestamp || 0); // 'newest'
    });

  const totalPages = Math.max(1, Math.ceil(filteredAchievements.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedAchievements = filteredAchievements.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  const categoryCounts = {
    total: achievements.length,
    Academic: achievements.filter((a) => a.category === 'Academic').length,
    Technical: achievements.filter((a) => a.category === 'Technical').length,
    Sports: achievements.filter((a) => a.category === 'Sports').length,
  };

  const isAchievementsView =
    activeNav === 'dashboard' ||
    activeNav === 'all' ||
    activeNav === 'Academic' ||
    activeNav === 'Technical' ||
    activeNav === 'Sports';

  const formattedRangeLabel = selectedDate.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <div className="dashboard-layout">
      <Sidebar
        activeNav={activeNav}
        onSelectNav={handleSelectNav}
        onOpenForm={() => openAddModal('')}
        onLogout={handleLogout}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        studentCount={students.length}
        counts={categoryCounts}
      />

      <div className="dashboard-body">
        <Navbar
          title={VIEW_TITLES[activeNav] || 'Dashboard'}
          searchQuery={searchQuery}
          onSearchChange={handleSearchChange}
          onToggleSidebar={() => setIsSidebarOpen((prev) => !prev)}
          user={user}
          totalRecords={achievements.length}
          totalStudents={students.length}
          onNavigate={handleSelectNav}
          onLogout={handleLogout}
          onNotifyClick={() =>
            showToast(
              `${achievements.length} total achievements (2025–2026) across ${students.length} students.`,
              'info'
            )
          }
        />

        <main className="main-content">
          {activeNav === 'dashboard' && (
            <>
              <div className="toolbar-row">
                <div className="timeframe-pills" role="group" aria-label="Timeframe">
                  {TIMEFRAMES.map((tf) => (
                    <button
                      key={tf}
                      type="button"
                      className={`tf-pill ${timeframe === tf ? 'tf-pill-active' : ''}`}
                      onClick={() => setTimeframe(tf)}
                    >
                      {tf}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  className="date-range-pill"
                  onClick={() => setActiveNav('calendar')}
                  title="Open full calendar"
                >
                  <span aria-hidden="true">📅</span>
                  <span>Selected: {formattedRangeLabel}</span>
                </button>
              </div>

              <DashboardStats
                achievements={achievements}
                studentCount={students.length}
                selectedCategory={selectedCategory}
                onSelectCategory={handleCategoryChange}
              />

              <div className="bento-row">
                <AchievementChart
                  achievements={achievements}
                  timeframe={timeframe}
                  onExpandAnalytics={() => setActiveNav('analytics')}
                  onBarSelectCategory={handleCategoryChange}
                />
                <CalendarWidget
                  achievements={achievements}
                  events={CALENDAR_EVENTS}
                  selectedDate={selectedDate}
                  onSelectDate={setSelectedDate}
                  onAddOnDate={(dateStr) => openAddModal('', dateStr)}
                />
              </div>
            </>
          )}

          {activeNav === 'students' && (
            <StudentsDirectory
              students={students}
              achievements={achievements}
              searchQuery={searchQuery}
              onQuickAddForStudent={(name) => openAddModal(name)}
            />
          )}

          {activeNav === 'analytics' && (
            <AnalyticsView achievements={achievements} students={students} />
          )}

          {activeNav === 'calendar' && (
            <FullCalendarView
              achievements={achievements}
              events={CALENDAR_EVENTS}
              selectedDate={selectedDate}
              onSelectDate={setSelectedDate}
              onAddOnDate={(dateStr) => openAddModal('', dateStr)}
            />
          )}

          {activeNav === 'settings' && (
            <section className="panel">
              <div className="panel-header">
                <div>
                  <h3>Workspace Settings &amp; Data Controls</h3>
                  <p className="panel-sub">
                    Manage in-memory sample records for B.Tech practical demonstration.
                  </p>
                </div>
              </div>
              <div className="settings-actions">
                <button
                  type="button"
                  className="btn-obsidian"
                  onClick={() => {
                    setAchievements(INITIAL_ACHIEVEMENTS);
                    setCurrentPage(1);
                    showToast('Restored 75 sample achievement records (2025–2026).', 'success');
                  }}
                >
                  Restore 75 Sample Records
                </button>
                <button
                  type="button"
                  className="btn-delete-outline"
                  onClick={() => {
                    setAchievements([]);
                    setCurrentPage(1);
                    showToast('All achievements cleared. Empty state is now active.', 'info');
                  }}
                >
                  Clear All Records (Test Empty State)
                </button>
              </div>
            </section>
          )}

          {activeNav === 'about' && (
            <section className="panel about-panel">
              <h3>About SAMS</h3>
              <p className="panel-sub">
                The <strong>Student Achievement Management System (SAMS)</strong> is a React JS practical application built with Vite and functional components to manage student accomplishments across Academic, Technical, and Sports categories.
              </p>
              <div className="about-grid">
                <div className="about-card">
                  <h4>React Concepts Demonstrated</h4>
                  <ul>
                    <li><code>useState</code> for single-source-of-truth records and controlled inputs</li>
                    <li>Reusable <code>AchievementCard</code> receiving data and callbacks via <code>props</code></li>
                    <li>Dynamic rendering with <code>Array.map()</code> and filtering/deletion via <code>Array.filter()</code></li>
                    <li>Conditional rendering for login, empty states, and modals</li>
                  </ul>
                </div>
                <div className="about-card">
                  <h4>Dataset &amp; Storage</h4>
                  <p>
                    Pre-loaded with 75 students and 75 achievement records spanning 2025–2026 in temporary React state. Use Settings to clear all records and demonstrate the empty state anytime.
                  </p>
                  <button
                    type="button"
                    className="btn-obsidian"
                    onClick={() => setActiveNav('dashboard')}
                  >
                    Back to Dashboard
                  </button>
                </div>
              </div>
            </section>
          )}

          {isAchievementsView && (
            <section className="panel records-panel">
              <div className="panel-header wrap">
                <div>
                  <h3>
                    {selectedCategory === 'All'
                      ? 'Recent Achievements'
                      : `${selectedCategory} Achievements`}
                  </h3>
                  <p className="panel-sub">
                    Showing {filteredAchievements.length} of {achievements.length} records (2025–2026)
                  </p>
                </div>

                <div className="view-toggle-group">
                  <button
                    type="button"
                    className={`filter-pill ${viewMode === 'table' ? 'filter-pill-active' : ''}`}
                    onClick={() => setViewMode('table')}
                  >
                    Table View
                  </button>
                  <button
                    type="button"
                    className={`filter-pill ${viewMode === 'cards' ? 'filter-pill-active' : ''}`}
                    onClick={() => setViewMode('cards')}
                  >
                    Card Grid
                  </button>
                </div>
              </div>

              <SearchFilter
                searchQuery={searchQuery}
                onSearchChange={handleSearchChange}
                selectedCategory={selectedCategory}
                onCategoryChange={handleCategoryChange}
                selectedYear={selectedYear}
                onYearChange={(yr) => {
                  setSelectedYear(yr);
                  setCurrentPage(1);
                }}
                sortBy={sortBy}
                onSortChange={(val) => {
                  setSortBy(val);
                  setCurrentPage(1);
                }}
                onOpenForm={() => openAddModal('')}
              />

              {filteredAchievements.length === 0 ? (
                <EmptyState
                  hasRecords={achievements.length > 0}
                  onAddClick={() => openAddModal('')}
                  onResetFilters={handleResetFilters}
                />
              ) : (
                <>
                  {viewMode === 'cards' ? (
                    <AchievementList
                      achievements={paginatedAchievements}
                      onDelete={deleteAchievement}
                    />
                  ) : (
                    <div className="table-scroll">
                      <table className="data-table">
                        <thead>
                          <tr>
                            <th>Achievement Title</th>
                            <th>Student Name</th>
                            <th>Student ID</th>
                            <th>Category</th>
                            <th>Date</th>
                            <th>Status</th>
                            <th>Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {paginatedAchievements.map((item) => (
                            <tr key={item.id}>
                              <td className="strong-cell">{item.title}</td>
                              <td>{item.studentName}</td>
                              <td className="mono-cell">{item.studentId || '—'}</td>
                              <td>
                                <span className={`category-badge badge-${item.category.toLowerCase()}`}>
                                  {item.category}
                                </span>
                              </td>
                              <td>{item.date || 'Nov 2026'}</td>
                              <td>
                                <button
                                  type="button"
                                  className={`status-pill status-btn status-${(item.status || 'Verified').toLowerCase()}`}
                                  onClick={() => cycleAchievementStatus(item.id)}
                                  title="Click to cycle status (Verified / Featured / Pending)"
                                >
                                  {item.status || 'Verified'}
                                </button>
                              </td>
                              <td>
                                <button
                                  type="button"
                                  className="btn-delete"
                                  onClick={() => deleteAchievement(item.id)}
                                >
                                  Delete
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  <Pagination
                    currentPage={safePage}
                    totalItems={filteredAchievements.length}
                    pageSize={pageSize}
                    onPageChange={setCurrentPage}
                    onPageSizeChange={(size) => {
                      setPageSize(size);
                      setCurrentPage(1);
                    }}
                  />
                </>
              )}
            </section>
          )}
        </main>
      </div>

      {isModalOpen && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setIsModalOpen(false);
            }
          }}
        >
          <div className="modal-panel">
            <div className="modal-header">
              <div>
                <h2 id="modal-title">Add Student Achievement</h2>
                <p>Enter student details for {prefillDate}.</p>
              </div>
              <button
                type="button"
                className="modal-close"
                onClick={() => setIsModalOpen(false)}
                aria-label="Close modal"
              >
                ✕
              </button>
            </div>
            <AchievementForm
              key={`${prefillStudent}-${prefillDate}`}
              initialStudentName={prefillStudent}
              initialDate={prefillDate}
              onAddAchievement={addAchievement}
              onCancel={() => setIsModalOpen(false)}
              onValidationError={(msg) => showToast(msg, 'error')}
            />
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast toast-${toast.type}`} role="status">
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}

export default App;
