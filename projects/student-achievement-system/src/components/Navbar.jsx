import { useEffect, useRef, useState } from 'react';

function Navbar({
  title,
  searchQuery,
  onSearchChange,
  onToggleSidebar,
  user,
  onNotifyClick,
  onNavigate,
  onLogout,
  totalRecords,
  totalStudents,
}) {
  const [profileOpen, setProfileOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!profileOpen) return undefined;
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setProfileOpen(false);
      }
    };
    const handleKey = (event) => {
      if (event.key === 'Escape') setProfileOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, [profileOpen]);

  const initials = user?.name
    ? user.name
        .split(' ')
        .filter((part) => !part.endsWith('.'))
        .slice(0, 2)
        .map((part) => part[0])
        .join('')
    : 'AR';

  return (
    <header className="navbar">
      <div className="navbar-left">
        <button
          type="button"
          className="menu-toggle"
          onClick={onToggleSidebar}
          aria-label="Toggle navigation menu"
        >
          ☰
        </button>
        <h1 className="navbar-title">{title}</h1>
      </div>

      <div className="navbar-right">
        <div className="navbar-search">
          <span className="search-glyph" aria-hidden="true">
            🔍
          </span>
          <label htmlFor="navbar-search-input" className="sr-only">
            Search students or achievements
          </label>
          <input
            id="navbar-search-input"
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search..."
          />
        </div>

        <button
          type="button"
          className="icon-circle-btn"
          onClick={onNotifyClick}
          aria-label="Notifications"
          title="Recent activity"
        >
          🔔
        </button>

        <div className="profile-menu-wrap" ref={menuRef}>
          <button
            type="button"
            className="avatar-pill"
            onClick={() => setProfileOpen((prev) => !prev)}
            aria-expanded={profileOpen}
            aria-haspopup="menu"
            title={`${user?.name || 'Coordinator'} (${user?.role || 'Admin'})`}
          >
            {initials}
          </button>

          {profileOpen && (
            <div className="profile-dropdown" role="menu">
              <div className="profile-dropdown-header">
                <div className="avatar-pill large">{initials}</div>
                <div>
                  <strong>{user?.name || 'Dr. Ananya Rao'}</strong>
                  <span>{user?.role || 'Academic Coordinator'}</span>
                  <span className="profile-email">
                    {user?.email || 'coordinator@sams.edu'}
                  </span>
                </div>
              </div>

              <div className="profile-dropdown-stats">
                <div>
                  <strong>{totalStudents}</strong>
                  <span>Students</span>
                </div>
                <div>
                  <strong>{totalRecords}</strong>
                  <span>Records</span>
                </div>
              </div>

              <div className="profile-dropdown-actions">
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onNavigate('analytics');
                    setProfileOpen(false);
                  }}
                >
                  📊 Analytics &amp; Insights
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onNavigate('settings');
                    setProfileOpen(false);
                  }}
                >
                  ⚙ Workspace Settings
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onNavigate('about');
                    setProfileOpen(false);
                  }}
                >
                  ? Help Center
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className="logout-action"
                  onClick={() => {
                    setProfileOpen(false);
                    onLogout();
                  }}
                >
                  ↪ Log out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

export default Navbar;
