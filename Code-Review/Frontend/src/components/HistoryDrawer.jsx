import { useState } from 'react'

function formatTimestamp(isoString) {
  if (!isoString) return ''
  try {
    return new Date(isoString).toLocaleString([], {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  } catch {
    return ''
  }
}

export default function HistoryDrawer({
  isOpen,
  history,
  isBusy,
  onClose,
  onSelect,
  onDeleteOne,
  onClear,
}) {
  const [searchTerm, setSearchTerm] = useState('')
  if (!isOpen) return null

  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <aside
        className="history-drawer"
        onClick={(e) => e.stopPropagation()}
        aria-label="MongoDB audit history"
      >
        <div className="drawer-header">
          <div>
            <span className="eyebrow-tag">MONGODB // REVIEWS COLLECTION</span>
            <h2>Saved Code Audits</h2>
          </div>
          <div className="drawer-header-actions">
            {history.length > 0 && (
              <button
                type="button"
                className="ghost-btn danger-text"
                onClick={onClear}
                disabled={isBusy}
              >
                Clear DB
              </button>
            )}
            <button type="button" className="ghost-btn" onClick={onClose}>
              Close ✕
            </button>
          </div>
        </div>

        {history.length === 0 ? (
          <div className="drawer-empty">
            <p>No reviews stored in MongoDB for your account yet.</p>
            <span>
              Every audit you run is automatically persisted to MongoDB and tied
              to your user profile.
            </span>
          </div>
        ) : (
          <>
            <input
              type="text"
              placeholder="Search by title or language..."
              className="field-input"
              onChange={(e) => setSearchTerm(e.target.value)}
              value={searchTerm}
            />
            <ul className="history-list">
            {history
              .filter((item) => {
                if (!searchTerm) return true
                const query = searchTerm.toLowerCase()
                return (
                  String(item.title || '').toLowerCase().includes(query) ||
                  String(item.language || '').toLowerCase().includes(query)
                )
              })
              .map((item) => {
                const id = item._id || item.id
                const durationSec = item.durationMs
                  ? (item.durationMs / 1000).toFixed(1)
                  : '—'
                return (
                  <li key={id} className="history-row">
                    <div
                      role="button"
                      tabIndex={0}
                      className="history-card"
                      onClick={() => {
                        onSelect(item)
                        onClose()
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault()
                          onSelect(item)
                          onClose()
                        }
                      }}
                    >
                      <div className="history-card-top">
                        <div className="history-card-meta">
                          <span className="lang-pill">{item.language}</span>
                          <span>{durationSec}s</span>
                          <span>{formatTimestamp(item.createdAt)}</span>
                        </div>
                        <button
                          type="button"
                          className="history-delete-btn"
                          title="Delete from MongoDB"
                          disabled={isBusy}
                          onClick={(e) => {
                            e.stopPropagation()
                            onDeleteOne(id)
                          }}
                        >
                          Delete
                        </button>
                      </div>
                      {item.title && (
                        <div className="history-title">{item.title}</div>
                      )}
                      <pre className="history-snippet">
                        {String(item.code || '').slice(0, 180)}
                      </pre>
                    </div>
                  </li>
                )
              })}
            </ul>
          </>
        )}
      </aside>
    </div>
  )
}
