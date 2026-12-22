import { useState } from 'react';

function Sidebar({
  activeNav,
  onSelectNav,
  onOpenForm,
  onLogout,
  isOpen,
  onClose,
  studentCount,
  counts,
}) {
  const [achievementsOpen, setAchievementsOpen] = useState(true);

  const handleNavClick = (id) => {
    onSelectNav(id);
    onClose();
  };

  return (
    <>
      {isOpen && (
        <div
          className="sidebar-backdrop"
          onClick={onClose}
          aria-hidden="true"
        />
      )}
      <aside
        className={`sidebar ${isOpen ? 'sidebar-open' : ''}`}
        aria-label="Primary Navigation"
      >
        <div className="sidebar-brand">
          <span className="brand-wordmark">SAMS</span>
        </div>

        <nav className="sidebar-nav">
          <button
            type="button"
            className={`nav-item ${activeNav === 'dashboard' ? 'nav-item-active' : ''}`}
            onClick={() => handleNavClick('dashboard')}
          >
            <span className="nav-icon" aria-hidden="true">⌂</span>
            <span className="nav-label">Dashboard</span>
          </button>

          <button
            type="button"
            className={`nav-item ${activeNav === 'students' ? 'nav-item-active' : ''}`}
            onClick={() => handleNavClick('students')}
          >
            <span className="nav-icon" aria-hidden="true">🎓</span>
            <span className="nav-label">Students</span>
            <span className="nav-count">{studentCount}</span>
          </button>

          <div className="nav-group">
            <button
              type="button"
              className="nav-item"
              onClick={() => setAchievementsOpen((prev) => !prev)}
              aria-expanded={achievementsOpen}
            >
              <span className="nav-icon" aria-hidden="true">🏅</span>
              <span className="nav-label">Achievements</span>
              <span className="nav-chevron">{achievementsOpen ? '⌄' : '›'}</span>
            </button>

            {achievementsOpen && (
              <div className="nav-submenu">
                {['all', 'Academic', 'Technical', 'Sports'].map((item) => (
                  <button
                    key={item}
                    type="button"
                    className={`nav-subitem ${activeNav === item ? 'nav-subitem-active' : ''}`}
                    onClick={() => handleNavClick(item)}
                  >
                    <span>{item === 'all' ? 'All Records' : item}</span>
                    <span className="nav-count">
                      {item === 'all' ? counts.total : counts[item]}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            className={`nav-item ${activeNav === 'analytics' ? 'nav-item-active' : ''}`}
            onClick={() => handleNavClick('analytics')}
          >
            <span className="nav-icon" aria-hidden="true">📊</span>
            <span className="nav-label">Analytics</span>
          </button>

          <button
            type="button"
            className={`nav-item ${activeNav === 'calendar' ? 'nav-item-active' : ''}`}
            onClick={() => handleNavClick('calendar')}
          >
            <span className="nav-icon" aria-hidden="true">📅</span>
            <span className="nav-label">Calendar</span>
          </button>
        </nav>

        <div className="sidebar-promo-card">
          <h4>New Achievement</h4>
          <p>Record student awards across Academic, Tech &amp; Sports.</p>
          <button
            type="button"
            className="promo-btn"
            onClick={() => {
              onOpenForm();
              onClose();
            }}
          >
            + Add Record
          </button>
        </div>

        <div className="sidebar-bottom-nav">
          <button
            type="button"
            className={`nav-item ${activeNav === 'settings' ? 'nav-item-active' : ''}`}
            onClick={() => handleNavClick('settings')}
          >
            <span className="nav-icon" aria-hidden="true">⚙</span>
            <span className="nav-label">Settings</span>
          </button>

          <button
            type="button"
            className={`nav-item ${activeNav === 'about' ? 'nav-item-active' : ''}`}
            onClick={() => handleNavClick('about')}
          >
            <span className="nav-icon" aria-hidden="true">?</span>
            <span className="nav-label">Help Center</span>
          </button>

          <button
            type="button"
            className="nav-item nav-item-logout"
            onClick={onLogout}
          >
            <span className="nav-icon" aria-hidden="true">↪</span>
            <span className="nav-label">Log out</span>
          </button>
        </div>
      </aside>
    </>
  );
}

export default Sidebar;
