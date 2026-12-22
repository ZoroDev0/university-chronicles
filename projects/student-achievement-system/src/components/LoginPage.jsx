import { useState } from 'react';

function LoginPage({ onLogin }) {
  const [email, setEmail] = useState('coordinator@sams.edu');
  const [password, setPassword] = useState('sams2026');
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState('');

  const handleSubmit = (event) => {
    event.preventDefault();
    const trimmedEmail = email.trim();
    const trimmedPassword = password.trim();

    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setError('Please enter a valid institutional email address.');
      return;
    }
    if (trimmedPassword.length < 4) {
      setError('Password must be at least 4 characters long.');
      return;
    }

    setError('');
    onLogin({
      name: 'Dr. Ananya Rao',
      role: 'Academic Coordinator',
      email: trimmedEmail,
      rememberMe,
    });
  };

  const handleDemoLogin = () => {
    onLogin({
      name: 'Dr. Ananya Rao',
      role: 'Academic Coordinator',
      email: 'coordinator@sams.edu',
      rememberMe: true,
    });
  };

  return (
    <div className="login-page">
      <div className="login-container">
        <div className="login-showcase">
          <div className="login-brand">
            <span className="brand-dot" aria-hidden="true" />
            <span>SAMS</span>
          </div>

          <div className="login-showcase-content">
            <span className="login-eyebrow">Student Excellence Portal</span>
            <h1>Manage 75+ student achievements with clarity.</h1>
            <p>
              Track academic honors, technical hackathon wins, and sports
              medals in one unified, real-time administrative dashboard.
            </p>

            <div className="login-preview-stats">
              <div className="login-preview-card dark">
                <span className="preview-label">Active Students</span>
                <strong>75+</strong>
                <span className="preview-trend">↗ Across 5 Departments</span>
              </div>
              <div className="login-preview-card">
                <span className="preview-label">Categories</span>
                <strong>3 Core</strong>
                <span className="preview-trend muted">Academic · Tech · Sports</span>
              </div>
            </div>
          </div>

          <p className="login-showcase-footer">
            B.Tech React JS Practical · Component-Based Architecture
          </p>
        </div>

        <div className="login-form-panel">
          <div className="login-form-header">
            <h2>Welcome back</h2>
            <p>Sign in to access the Student Achievement Dashboard</p>
          </div>

          <form className="login-form" onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <label htmlFor="login-email">Institutional Email</label>
              <input
                id="login-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="coordinator@sams.edu"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="login-password">Password</label>
              <input
                id="login-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                required
              />
            </div>

            <div className="login-options">
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                <span>Keep me signed in</span>
              </label>
              <span className="demo-hint">Demo pre-filled</span>
            </div>

            {error && (
              <p className="field-error" role="alert">
                {error}
              </p>
            )}

            <button type="submit" className="btn-obsidian btn-full">
              Sign In to Dashboard
            </button>

            <button
              type="button"
              className="btn-secondary btn-full"
              onClick={handleDemoLogin}
            >
              Quick Demo Access
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default LoginPage;
