export default function HistoryDrawer({
  isOpen,
  history,
  onClose,
  onSelect,
  onClear,
}) {
  if (!isOpen) return null

  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <aside
        className="history-drawer"
        onClick={(e) => e.stopPropagation()}
        aria-label="Recent audit history"
      >
        <div className="drawer-header">
          <div>
            <span className="eyebrow-tag">LOCAL SESSION LOG</span>
            <h2>Recent Code Audits</h2>
          </div>
          <div className="drawer-header-actions">
            {history.length > 0 && (
              <button
                type="button"
                className="ghost-btn danger-text"
                onClick={onClear}
              >
                Clear all
              </button>
            )}
            <button type="button" className="ghost-btn" onClick={onClose}>
              Close ✕
            </button>
          </div>
        </div>

        {history.length === 0 ? (
          <div className="drawer-empty">
            <p>No saved audits yet.</p>
            <span>
              Run your first review and it will be indexed here automatically
              for quick comparison.
            </span>
          </div>
        ) : (
          <ul className="history-list">
            {history.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  className="history-card"
                  onClick={() => {
                    onSelect(item)
                    onClose()
                  }}
                >
                  <div className="history-card-meta">
                    <span className="lang-pill">{item.language}</span>
                    <span>{item.durationSec}s</span>
                    <span>{item.timestamp}</span>
                  </div>
                  <pre className="history-snippet">{item.preview}</pre>
                </button>
              </li>
            ))}
          </ul>
        )}
      </aside>
    </div>
  )
}
