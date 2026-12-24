import { useState } from 'react'
import { loginUser, registerUser } from '../services/reviewApi'

export default function AuthScreen({ health, onRefreshHealth, onAuthenticated }) {
  const [mode, setMode] = useState('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')

  const isHealthy = health.apiOnline && health.dbConnected

  const switchMode = (nextMode) => {
    setMode(nextMode)
    setError('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (isSubmitting) return

    if (mode === 'register' && name.trim().length < 2) {
      setError('Please enter your name (at least 2 characters).')
      return
    }
    if (!email.trim()) {
      setError('Please enter your email address.')
      return
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.')
      return
    }

    setIsSubmitting(true)
    setError('')

    try {
      const user =
        mode === 'register'
          ? await registerUser({
              name: name.trim(),
              email: email.trim(),
              password,
            })
          : await loginUser({
              email: email.trim(),
              password,
            })

      onAuthenticated(user)
    } catch (err) {
      setError(err.message || 'Authentication failed.')
      onRefreshHealth()
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="auth-shell">
      <div className="auth-layout">
        <section className="auth-brief">
          <div className="auth-topbar">
            <div className="brand-cluster">
              <span className="brand-mark" aria-hidden="true" />
              <div>
                <div className="brand-title">Verdict</div>
                <div className="brand-sub">SYS // MERN CODE AUDIT CONSOLE</div>
              </div>
            </div>

            <button
              type="button"
              className={`health-badge ${
                isHealthy
                  ? 'is-online'
                  : health.apiOnline === false
                    ? 'is-offline'
                    : ''
              }`}
              onClick={onRefreshHealth}
              title="Click to re-check API and MongoDB status"
            >
              <span className="status-dot" />
              <span>
                {isHealthy
                  ? 'MONGODB: CONNECTED'
                  : health.apiOnline
                    ? 'MONGODB: DISCONNECTED'
                    : 'API: OFFLINE'}
              </span>
            </button>
          </div>

          <div className="auth-hero-copy">
            <span className="eyebrow-tag">AUTHENTICATED WORKSPACE</span>
            <h1>Senior-Grade AI Code Reviews, Persisted in MongoDB.</h1>
            <p>
              Sign in to audit code for logic bugs, security flaws, and O(n²)
              bottlenecks. Every account, active session, draft snippet, and
              review report is stored exclusively in MongoDB.
            </p>
          </div>

          <div className="auth-pillars">
            <div className="matrix-card">
              <span className="matrix-num">01 // DATABASE PERSISTENCE</span>
              <strong>100% MongoDB Storage</strong>
              <p>
                Users, revocable login sessions, active code buffers, and full
                markdown audit histories live in MongoDB collections.
              </p>
            </div>
            <div className="matrix-card">
              <span className="matrix-num">02 // DEEP DIAGNOSTICS</span>
              <strong>Gemini Senior Code Auditor</strong>
              <p>
                Actionable vulnerability checks, complexity analysis, and
                copy-ready refactored snippets across 6 languages.
              </p>
            </div>
          </div>
        </section>

        <section className="auth-card" aria-label="Authentication form">
          <div className="auth-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              className={`auth-tab ${mode === 'login' ? 'is-active' : ''}`}
              onClick={() => switchMode('login')}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              className={`auth-tab ${mode === 'register' ? 'is-active' : ''}`}
              onClick={() => switchMode('register')}
            >
              Create Account
            </button>
          </div>

          <div className="auth-card-heading">
            <h2>
              {mode === 'login'
                ? 'Access Your Audit Console'
                : 'Initialize Engineer Account'}
            </h2>
            <p>
              {mode === 'login'
                ? 'Enter your credentials to load your MongoDB workspace and review history.'
                : 'Create an account to persist your code audits and workspace state in MongoDB.'}
            </p>
          </div>

          {error && (
            <div className="fault-box auth-fault" role="alert">
              <div className="fault-title">Authentication Fault</div>
              <p>{error}</p>
            </div>
          )}

          <form className="auth-form" onSubmit={handleSubmit}>
            {mode === 'register' && (
              <label className="field-group">
                <span className="field-label">Full Name</span>
                <input
                  type="text"
                  className="field-input"
                  placeholder="Ayush Mahajan"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="name"
                  required
                />
              </label>
            )}

            <label className="field-group">
              <span className="field-label">Email Address</span>
              <input
                type="email"
                className="field-input"
                placeholder="ayush@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
            </label>

            <label className="field-group">
              <span className="field-label">Password</span>
              <div className="password-wrap">
                <input
                  type={showPassword ? 'text' : 'password'}
                  className="field-input"
                  placeholder="Minimum 6 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete={
                    mode === 'login' ? 'current-password' : 'new-password'
                  }
                  required
                />
                <button
                  type="button"
                  className="pwd-toggle"
                  onClick={() => setShowPassword((v) => !v)}
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </label>

            <button
              type="submit"
              className="audit-trigger-btn auth-submit-btn"
              disabled={isSubmitting}
            >
              <span>
                {isSubmitting
                  ? mode === 'login'
                    ? 'Verifying Session...'
                    : 'Creating Account...'
                  : mode === 'login'
                    ? 'Sign In to Workbench'
                    : 'Create Account & Enter'}
              </span>
              <span aria-hidden="true">{isSubmitting ? '⟳' : '↵'}</span>
            </button>
          </form>
        </section>
      </div>
    </div>
  )
}
