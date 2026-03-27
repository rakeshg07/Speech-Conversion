import React, { useState, useEffect } from 'react'
import { API_URL } from '../api/config'

export default function HistoryPanel() {
    const [history, setHistory] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(null)

    const fetchHistory = async () => {
        setLoading(true)
        try {
            const response = await fetch(`${API_URL}/api/history`)
            if (!response.ok) throw new Error('Failed to fetch history')
            const data = await response.json()
            setHistory(data)
            setError(null)
        } catch (err) {
            console.error('Error fetching history:', err)
            setError('Could not load history. Is the server running?')
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchHistory()
    }, [])

    const clearHistory = async () => {
        try {
            const response = await fetch(`${API_URL}/api/history/clear`, { method: 'POST' })
            if (response.ok) {
                setHistory([])
            }
        } catch (err) {
            console.error('Error clearing history:', err)
        }
    }

    const formatDate = (isoStr) => {
        const date = new Date(isoStr)
        return date.toLocaleString('en-US', {
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        })
    }

    return (
        <div className="history-page">
            <div className="section-header">
                <h2 className="section-title">🕒 Conversion History</h2>
                <p className="section-subtitle">
                    Keep track of your recent text-to-speech and speech-to-text activities
                </p>
                <div style={{ marginTop: '1rem', display: 'flex', gap: '1rem' }}>
                    <button onClick={fetchHistory} className="btn btn-secondary btn-sm" disabled={loading}>
                        {loading ? '🔄 Refreshing...' : '🔄 Refresh'}
                    </button>
                    {history.length > 0 && (
                        <button onClick={clearHistory} className="btn btn-danger btn-sm">
                            🗑️ Clear History
                        </button>
                    )}
                </div>
            </div>

            {error && (
                <div className="status-message error" style={{ margin: '1rem 0' }}>
                    {error}
                </div>
            )}

            {history.length === 0 && !loading ? (
                <div className="card" style={{ textAlign: 'center', padding: '4rem 2rem' }}>
                    <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📭</div>
                    <h3>No history yet</h3>
                    <p style={{ color: 'var(--text-tertiary)' }}>
                        Your recent conversions will appear here. Start by trying TTS or STT!
                    </p>
                </div>
            ) : (
                <div className="history-list">
                    {history.map((item) => (
                        <div key={item.id} className="history-item-card">
                            <div className="history-item-header">
                                <div className={`history-type-tag ${item.type.toLowerCase()}`}>
                                    {item.type === 'TTS' ? '🔊 TTS' : '🎤 STT'}
                                </div>
                                <div className="history-timestamp">{formatDate(item.timestamp)}</div>
                            </div>

                            <div className="history-item-body">
                                <div className="history-content-section">
                                    <div className="history-label">Content</div>
                                    <div className="history-text">{item.content}</div>
                                </div>
                                <div className="history-result-section">
                                    <div className="history-label">Result</div>
                                    <div className="history-text result">{item.result}</div>
                                </div>
                            </div>

                            {item.meta && (
                                <div className="history-item-footer">
                                    <span className="history-meta">
                                        <span className="meta-icon">⚙️</span>
                                        {item.meta}
                                    </span>
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            )}
        </div>
    )
}
