import React from 'react'

export default function TabNavigation({ activeTab, onTabChange }) {
    return (
        <div className="tab-navigation">
            <button
                className={`tab-btn ${activeTab === 'tts' ? 'active' : ''}`}
                onClick={() => onTabChange('tts')}
                id="tab-tts"
            >
                <span className="tab-icon">🔊</span>
                <span className="tab-label">Text to Speech</span>
                <span className="tab-badge">TTS</span>
            </button>
            <button
                className={`tab-btn ${activeTab === 'stt' ? 'active' : ''}`}
                onClick={() => onTabChange('stt')}
                id="tab-stt"
            >
                <span className="tab-icon">🎤</span>
                <span className="tab-label">Speech to Text</span>
                <span className="tab-badge">STT</span>
            </button>
            <button
                className={`tab-btn ${activeTab === 'history' ? 'active' : ''}`}
                onClick={() => onTabChange('history')}
                id="tab-history"
            >
                <span className="tab-icon">🕒</span>
                <span className="tab-label">History</span>
                <span className="tab-badge">PRO</span>
            </button>
        </div>
    )
}
