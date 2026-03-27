import React from 'react'

export default function Navbar({ isDark, onToggle }) {
    return (
        <nav className="navbar">
            <div className="navbar-brand">
                <div className="navbar-logo">V</div>
                <div>
                    <div className="navbar-title">VoxWave</div>
                    <div className="navbar-subtitle">Speech Conversion Studio</div>
                </div>
            </div>
            <div className="navbar-actions">
                <button
                    className="theme-toggle-btn"
                    onClick={onToggle}
                    title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                    aria-label="Toggle theme"
                >
                    <span className="toggle-track">
                        <span className="toggle-thumb">
                            <span className="toggle-icon">{isDark ? '🌙' : '☀️'}</span>
                        </span>
                    </span>
                    <span className="toggle-label">{isDark ? 'Dark' : 'Light'}</span>
                </button>
            </div>
        </nav>
    )
}
