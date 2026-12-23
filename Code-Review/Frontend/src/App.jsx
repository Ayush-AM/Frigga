import { useState, useEffect, useMemo, useCallback } from 'react'
import prism from 'prismjs'
import 'prismjs/themes/prism-tomorrow.css'
import 'prismjs/components/prism-typescript'
import 'prismjs/components/prism-jsx'
import 'prismjs/components/prism-python'
import 'prismjs/components/prism-java'
import 'prismjs/components/prism-sql'
import 'highlight.js/styles/github-dark.css'
import Editor from 'react-simple-code-editor'

import { LANGUAGES, CODE_PRESETS } from './constants/presets'
import { requestCodeReview, checkBackendHealth } from './services/reviewApi'
import MarkdownViewer from './components/MarkdownViewer'
import HistoryDrawer from './components/HistoryDrawer'
import './App.css'

const CodeEditor = Editor.default || Editor
const HISTORY_STORAGE_KEY = 'verdict_audit_history_v1'

function loadSavedHistory() {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

export default function App() {
  const [language, setLanguage] = useState(CODE_PRESETS[0].language)
  const [activePresetId, setActivePresetId] = useState(CODE_PRESETS[0].id)
  const [code, setCode] = useState(CODE_PRESETS[0].code)

  const [review, setReview] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [elapsedMs, setElapsedMs] = useState(0)
  const [lastDurationSec, setLastDurationSec] = useState(null)

  const [apiOnline, setApiOnline] = useState(null)
  const [copiedCode, setCopiedCode] = useState(false)
  const [copiedReview, setCopiedReview] = useState(false)
  const [history, setHistory] = useState(loadSavedHistory)
  const [isHistoryOpen, setIsHistoryOpen] = useState(false)

  const refreshHealth = useCallback(async () => {
    const ok = await checkBackendHealth()
    setApiOnline(ok)
  }, [])

  useEffect(() => {
    let cancelled = false
    checkBackendHealth().then((ok) => {
      if (!cancelled) setApiOnline(ok)
    })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!isLoading) return undefined
    const startedAt = performance.now()
    const timer = setInterval(() => {
      setElapsedMs(performance.now() - startedAt)
    }, 100)
    return () => clearInterval(timer)
  }, [isLoading])

  const lineCount = useMemo(() => Math.max(1, code.split('\n').length), [code])
  const currentLangMeta = useMemo(
    () => LANGUAGES.find((l) => l.id === language) || LANGUAGES[0],
    [language]
  )

  const runReview = useCallback(async () => {
    const trimmed = code.trim()
    if (!trimmed) {
      setError('Source buffer is empty. Paste or write a code snippet before running an audit.')
      return
    }
    if (isLoading) return

    setIsLoading(true)
    setError('')
    setElapsedMs(0)
    const startedAt = performance.now()

    try {
      const resultText = await requestCodeReview(code)
      const durationSec = ((performance.now() - startedAt) / 1000).toFixed(1)

      setReview(resultText)
      setLastDurationSec(durationSec)
      setApiOnline(true)

      const entry = {
        id: `${Date.now()}`,
        language,
        code,
        review: resultText,
        durationSec,
        preview: trimmed.slice(0, 180),
        timestamp: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
      }

      setHistory((prev) => {
        const updated = [entry, ...prev].slice(0, 15)
        try {
          localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(updated))
        } catch {
          // Ignore storage quota errors
        }
        return updated
      })
    } catch (err) {
      setError(err.message || 'Unexpected error while requesting code review.')
      refreshHealth()
    } finally {
      setIsLoading(false)
    }
  }, [code, isLoading, language, refreshHealth])

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault()
        runReview()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [runReview])

  const handleSelectPreset = (preset) => {
    setActivePresetId(preset.id)
    setLanguage(preset.language)
    setCode(preset.code)
    setError('')
  }

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(code)
      setCopiedCode(true)
      setTimeout(() => setCopiedCode(false), 1600)
    } catch {
      // Ignore clipboard failure
    }
  }

  const handleCopyReview = async () => {
    if (!review) return
    try {
      await navigator.clipboard.writeText(review)
      setCopiedReview(true)
      setTimeout(() => setCopiedReview(false), 1600)
    } catch {
      // Ignore clipboard failure
    }
  }

  const handleClearHistory = () => {
    setHistory([])
    try {
      localStorage.removeItem(HISTORY_STORAGE_KEY)
    } catch {
      // Ignore
    }
  }

  const highlightCode = (input) => {
    const grammar = prism.languages[language] || prism.languages.javascript
    return prism.highlight(input, grammar, language)
  }

  const liveSeconds = (elapsedMs / 1000).toFixed(1)

  return (
    <div className="workbench-shell">
      <header className="topbar">
        <div className="brand-cluster">
          <span className="brand-mark" aria-hidden="true" />
          <div>
            <div className="brand-title">Verdict</div>
            <div className="brand-sub">SYS // AI CODE AUDIT WORKBENCH</div>
          </div>
        </div>

        <nav className="preset-strip" aria-label="Sample code presets">
          <span className="preset-label">SAMPLES:</span>
          {CODE_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              className={`preset-chip ${activePresetId === preset.id ? 'is-active' : ''}`}
              onClick={() => handleSelectPreset(preset)}
            >
              {preset.label}
            </button>
          ))}
        </nav>

        <div className="topbar-actions">
          <button
            type="button"
            className={`health-badge ${
              apiOnline === true
                ? 'is-online'
                : apiOnline === false
                  ? 'is-offline'
                  : ''
            }`}
            onClick={refreshHealth}
            title="Click to re-check Express backend connection on port 3000"
          >
            <span className="status-dot" />
            <span>
              {apiOnline === true
                ? 'API: ONLINE'
                : apiOnline === false
                  ? 'API: OFFLINE'
                  : 'API: CHECKING'}
            </span>
          </button>

          <button
            type="button"
            className="ghost-btn"
            onClick={() => setIsHistoryOpen(true)}
          >
            History
            {history.length > 0 && (
              <span className="count-pill">{history.length}</span>
            )}
          </button>
        </div>
      </header>

      <main className="workbench-grid">
        {/* Left Pane: Source Buffer */}
        <section className="pane pane-source" aria-label="Source code editor">
          <div className="pane-header">
            <div className="pane-title-group">
              <span className="pane-index">01</span>
              <h2 className="pane-heading">Source Buffer</h2>
              <span className="file-tab">snippet.{currentLangMeta.ext}</span>
            </div>

            <div className="pane-controls">
              <select
                aria-label="Programming language"
                className="lang-select"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
              >
                {LANGUAGES.map((lang) => (
                  <option key={lang.id} value={lang.id}>
                    {lang.label}
                  </option>
                ))}
              </select>

              <button
                type="button"
                className="ghost-btn"
                onClick={handleCopyCode}
                disabled={!code}
              >
                {copiedCode ? 'Copied' : 'Copy'}
              </button>

              <button
                type="button"
                className="ghost-btn danger-text"
                onClick={() => {
                  setCode('')
                  setActivePresetId('')
                }}
                disabled={!code}
              >
                Clear
              </button>
            </div>
          </div>

          <div className="editor-scroll">
            <div className="line-gutter" aria-hidden="true">
              {Array.from({ length: lineCount }, (_, idx) => (
                <div key={idx + 1}>{idx + 1}</div>
              ))}
            </div>

            <div className="editor-surface">
              <CodeEditor
                value={code}
                onValueChange={(nextCode) => {
                  setCode(nextCode)
                  if (error) setError('')
                }}
                highlight={highlightCode}
                padding={16}
                className="code-editor-instance"
                textareaId="source-code-textarea"
                placeholder="// Paste or write code here for architectural, security, and bug analysis..."
              />
            </div>
          </div>

          <div className="pane-footer">
            <div className="telemetry-readout">
              <span>{lineCount} LN</span>
              <span>{code.length} CH</span>
              <span className="kbd-hint">
                <kbd>Ctrl</kbd>+<kbd>Enter</kbd> to run
              </span>
            </div>

            <button
              type="button"
              className="audit-trigger-btn"
              onClick={runReview}
              disabled={isLoading}
            >
              <span>
                {isLoading ? `Scanning · ${liveSeconds}s` : 'Run Code Audit'}
              </span>
              <span aria-hidden="true">{isLoading ? '⟳' : '↵'}</span>
            </button>
          </div>
        </section>

        {/* Right Pane: AI Verdict */}
        <section className="pane pane-verdict" aria-label="AI code review output">
          <div className="pane-header">
            <div className="pane-title-group">
              <span className="pane-index">02</span>
              <h2 className="pane-heading">Senior Review Verdict</h2>
              <span
                className={`verdict-status-tag ${
                  isLoading
                    ? 'is-running'
                    : review
                      ? 'is-complete'
                      : ''
                }`}
              >
                {isLoading
                  ? `ANALYZING (${liveSeconds}s)`
                  : review
                    ? `COMPLETED${lastDurationSec ? ` · ${lastDurationSec}s` : ''}`
                    : 'STANDBY'}
              </span>
            </div>

            <div className="pane-controls">
              {review && (
                <button
                  type="button"
                  className="ghost-btn"
                  onClick={handleCopyReview}
                >
                  {copiedReview ? 'Copied Report' : 'Copy Report'}
                </button>
              )}
            </div>
          </div>

          <div className="verdict-scroll">
            {error && (
              <div className="fault-box" role="alert">
                <div className="fault-title">Diagnostic Fault</div>
                <p>{error}</p>
                <div className="fault-actions">
                  <button
                    type="button"
                    className="ghost-btn"
                    onClick={runReview}
                  >
                    Retry Audit
                  </button>
                  <button
                    type="button"
                    className="ghost-btn"
                    onClick={() => setError('')}
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            )}

            {isLoading ? (
              <div className="scan-state" aria-live="polite">
                <div className="scan-header">
                  <span>INSPECTING AST, LOGIC FLOW & SECURITY SURFACE...</span>
                  <span>{liveSeconds}s</span>
                </div>
                <div className="scan-bar-track">
                  <div className="scan-bar-fill" />
                </div>
                <div className="skeleton-stack">
                  <div className="skeleton-line" style={{ width: '44%' }} />
                  <div className="skeleton-line" style={{ width: '88%' }} />
                  <div className="skeleton-line" style={{ width: '76%' }} />
                  <div className="skeleton-block" />
                  <div className="skeleton-line" style={{ width: '52%' }} />
                  <div className="skeleton-line" style={{ width: '81%' }} />
                </div>
              </div>
            ) : review ? (
              <MarkdownViewer content={review} />
            ) : (
              !error && (
                <div className="empty-schematic">
                  <div>
                    <span className="eyebrow-tag">DIAGNOSTIC READY</span>
                    <h1>Precision Code Review & Refactoring</h1>
                  </div>
                  <p className="empty-lead">
                    Submit a function, API handler, query, or component in the
                    source buffer. Verdict analyzes failure modes and returns
                    production-ready fixes.
                  </p>
                  <div className="inspection-matrix">
                    <div className="matrix-card">
                      <span className="matrix-num">01 // CORRECTNESS</span>
                      <strong>Bugs & Async Pitfalls</strong>
                      <p>
                        Catches unhandled promises, race conditions, null edge
                        cases, and state mutations.
                      </p>
                    </div>
                    <div className="matrix-card">
                      <span className="matrix-num">02 // SECURITY</span>
                      <strong>Injection & Auth Risks</strong>
                      <p>
                        Flags SQL/XSS vectors, leaked secrets, and unsafe input
                        handling.
                      </p>
                    </div>
                    <div className="matrix-card">
                      <span className="matrix-num">03 // PERFORMANCE</span>
                      <strong>Algorithmic Bottlenecks</strong>
                      <p>
                        Identifies O(n²) loops, redundant renders, and costly
                        I/O patterns.
                      </p>
                    </div>
                    <div className="matrix-card">
                      <span className="matrix-num">04 // CRAFT</span>
                      <strong>Clean Refactored Code</strong>
                      <p>
                        Delivers copy-ready replacements following SOLID and DRY
                        conventions.
                      </p>
                    </div>
                  </div>
                </div>
              )
            )}
          </div>
        </section>
      </main>

      <HistoryDrawer
        isOpen={isHistoryOpen}
        history={history}
        onClose={() => setIsHistoryOpen(false)}
        onSelect={(item) => {
          setLanguage(item.language)
          setCode(item.code)
          setReview(item.review)
          setLastDurationSec(item.durationSec)
          setActivePresetId('')
          setError('')
        }}
        onClear={handleClearHistory}
      />
    </div>
  )
}
