import React, { useState, useRef, useEffect, useCallback } from 'react'
import { API_URL } from '../api/config'
import { LANGUAGES, ACCENTS, SPEAKING_STYLES } from '../constants/common'

export default function TextToSpeechPanel() {
    const [text, setText] = useState('')
    const [language, setLanguage] = useState('en')
    const [accent, setAccent] = useState('com')
    const [speed, setSpeed] = useState('normal')
    const [rate, setRate] = useState(1)
    const [pitch, setPitch] = useState(1)
    const [volume, setVolume] = useState(1)
    const [gender, setGender] = useState('female')
    const [outputFormat, setOutputFormat] = useState('mp3')
    const [speakingStyle, setSpeakingStyle] = useState('Conversational')
    const [isGenerating, setIsGenerating] = useState(false)
    const [isSpeaking, setIsSpeaking] = useState(false)
    const [audioUrl, setAudioUrl] = useState(null)
    const [audioBlob, setAudioBlob] = useState(null)
    const [status, setStatus] = useState(null)
    const [selectedVoice, setSelectedVoice] = useState(null)
    const [availableVoices, setAvailableVoices] = useState([])
    const [isFFmpegAvailable, setIsFFmpegAvailable] = useState(true)

    const SPEED_RATES = { slow: 0.75, normal: 1.0, fast: 1.5 }

    const handleSpeedChange = (newSpeed) => {
        setSpeed(newSpeed)
        setRate(SPEED_RATES[newSpeed])
    }

    const audioRef = useRef(null)
    const synthRef = useRef(window.speechSynthesis)

    // Load browser voices and check system status
    useEffect(() => {
        const checkStatus = async () => {
            try {
                const response = await fetch(`${API_URL}/api/status`)
                const data = await response.json()
                setIsFFmpegAvailable(data.ffmpeg_available)
            } catch (error) {
                console.error('Failed to check backend status:', error)
            }
        }

        const loadVoices = () => {
            const voices = synthRef.current.getVoices()
            setAvailableVoices(voices)
            if (voices.length > 0 && !selectedVoice) {
                const defaultVoice = voices.find(v => v.lang.startsWith('en')) || voices[0]
                setSelectedVoice(defaultVoice)
            }
        }

        checkStatus()
        loadVoices()
        synthRef.current.onvoiceschanged = loadVoices
    }, [])

    // Browser TTS preview
    const handlePreview = useCallback(() => {
        if (!text.trim()) {
            setStatus({ type: 'warning', message: 'Please enter some text first' })
            return
        }

        synthRef.current.cancel()

        const utterance = new SpeechSynthesisUtterance(text.substring(0, 200))
        utterance.rate = rate
        utterance.pitch = pitch
        utterance.volume = volume

        if (selectedVoice) {
            utterance.voice = selectedVoice
        }

        utterance.onstart = () => setIsSpeaking(true)
        utterance.onend = () => setIsSpeaking(false)
        utterance.onerror = () => setIsSpeaking(false)

        synthRef.current.speak(utterance)
    }, [text, rate, pitch, volume, selectedVoice])

    // Stop preview
    const handleStopPreview = () => {
        synthRef.current.cancel()
        setIsSpeaking(false)
    }

    // Generate downloadable audio via backend
    const handleGenerate = async () => {
        if (!text.trim()) {
            setStatus({ type: 'warning', message: 'Please enter some text to generate speech' })
            return
        }

        setIsGenerating(true)
        setStatus({ type: 'info', message: '🎵 Generating speech audio...' })

        try {
            const formData = new FormData()
            formData.append('text', text)
            formData.append('lang', language)
            formData.append('accent', accent)
            formData.append('pitch', (pitch - 1) * 2)
            formData.append('volume', (volume - 1) * 20) // Map 1.0 to 0.0 (unchanged)
            formData.append('speed', rate)
            formData.append('format', outputFormat)
            formData.append('gender', gender)

            const response = await fetch(`${API_URL}/api/tts/generate`, {
                method: 'POST',
                body: formData,
            })

            if (!response.ok) {
                const error = await response.json()
                throw new Error(error.detail || 'Generation failed')
            }

            const blob = await response.blob()
            const url = URL.createObjectURL(blob)

            setAudioBlob(blob)
            setAudioUrl(url)
            setStatus({ type: 'success', message: '✅ Speech generated successfully! You can play or download it.' })
        } catch (error) {
            console.error('TTS generation error:', error)
            setStatus({ type: 'error', message: `❌ ${error.message}` })
        } finally {
            setIsGenerating(false)
        }
    }

    // Download audio
    const handleDownload = (format) => {
        if (format === outputFormat && audioBlob) {
            const link = document.createElement('a')
            link.href = audioUrl
            link.download = `voxwave_speech.${format}`
            document.body.appendChild(link)
            link.click()
            document.body.removeChild(link)
        } else {
            // Re-generate in different format
            handleGenerateAndDownload(format)
        }
    }

    const handleGenerateAndDownload = async (format) => {
        if (!text.trim()) return

        setStatus({ type: 'info', message: `🔄 Converting to ${format.toUpperCase()}...` })

        try {
            const formData = new FormData()
            formData.append('text', text)
            formData.append('lang', language)
            formData.append('accent', accent)
            formData.append('pitch', (pitch - 1) * 2)
            formData.append('volume', (volume - 1) * 20)
            formData.append('speed', rate)
            formData.append('format', format)
            formData.append('gender', gender)

            const response = await fetch(`${API_URL}/api/tts/generate`, {
                method: 'POST',
                body: formData,
            })

            if (!response.ok) {
                const errorData = await response.json()
                throw new Error(errorData.detail || 'Generation failed')
            }

            const blob = await response.blob()
            const url = URL.createObjectURL(blob)

            const link = document.createElement('a')
            link.href = url
            link.download = `voxwave_speech.${format}`
            document.body.appendChild(link)
            link.click()
            document.body.removeChild(link)

            URL.revokeObjectURL(url)
            setStatus({ type: 'success', message: `✅ Downloaded as ${format.toUpperCase()}` })
        } catch (error) {
            setStatus({ type: 'error', message: `❌ Download failed: ${error.message}` })
        }
    }

    // Voice preview for voice selection
    const previewVoice = (voice) => {
        synthRef.current.cancel()
        const utterance = new SpeechSynthesisUtterance('Hello! This is how I sound.')
        utterance.voice = voice
        utterance.rate = rate
        utterance.pitch = pitch
        utterance.volume = volume
        synthRef.current.speak(utterance)
    }

    const charCount = text.length
    const charClass = charCount > 4500 ? 'danger' : charCount > 3500 ? 'warning' : ''

    return (
        <div>
            <div className="section-header">
                <h2 className="section-title">🔊 Text to Speech</h2>
                <p className="section-subtitle">
                    Convert your text into natural-sounding speech with customizable voices
                </p>
            </div>

            <div className="panel-grid">
                {/* Left Column - Input & Controls */}
                <div>
                    {/* Text Input Card */}
                    <div className="card">
                        <div className="card-title">
                            <span className="card-icon purple">📝</span>
                            Text Input
                        </div>
                        <div className="text-input-wrapper">
                            <textarea
                                className="text-input"
                                id="tts-text-input"
                                placeholder="Enter or paste your text here... 

You can type anything — from short sentences to full paragraphs. VoxWave will convert it into natural-sounding speech with your chosen voice settings.

Try: 'Welcome to VoxWave, your premium speech conversion studio.'"
                                value={text}
                                onChange={(e) => setText(e.target.value)}
                                maxLength={5000}
                            />
                            <span className={`char-counter ${charClass}`}>
                                {charCount} / 5,000
                            </span>
                        </div>
                    </div>

                    {/* Voice & Language Settings */}
                    <div className="card" style={{ marginTop: '1rem' }}>
                        <div className="card-title">
                            <span className="card-icon cyan">🎙️</span>
                            Voice Settings
                        </div>

                        <div className="controls-row">
                            <div className="form-group">
                                <label className="form-label">Language</label>
                                <select
                                    className="form-select"
                                    id="tts-language"
                                    value={language}
                                    onChange={(e) => setLanguage(e.target.value)}
                                >
                                    {LANGUAGES.map(lang => (
                                        <option key={lang.code} value={lang.code}>{lang.name}</option>
                                    ))}
                                </select>
                            </div>

                            <div className="form-group">
                                <label className="form-label">Accent</label>
                                <select
                                    className="form-select"
                                    id="tts-accent"
                                    value={accent}
                                    onChange={(e) => setAccent(e.target.value)}
                                >
                                    {ACCENTS.map(acc => (
                                        <option key={acc.code} value={acc.code}>{acc.name}</option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <div className="controls-row">
                            <div className="form-group">
                                <label className="form-label">Speed</label>
                                <select
                                    className="form-select"
                                    id="tts-speed"
                                    value={speed}
                                    onChange={(e) => handleSpeedChange(e.target.value)}
                                >
                                    <option value="slow">🐢 Slow</option>
                                    <option value="normal">🏃 Normal</option>
                                    <option value="fast">⚡ Fast</option>
                                </select>
                            </div>

                            <div className="form-group">
                                <label className="form-label">Output Format</label>
                                <select
                                    className="form-select"
                                    id="tts-format"
                                    value={outputFormat}
                                    onChange={(e) => setOutputFormat(e.target.value)}
                                >
                                    <option value="mp3">MP3</option>
                                    <option value="wav">WAV</option>
                                </select>
                            </div>
                        </div>

                        <div className="controls-row">
                            <div className="form-group">
                                <label className="form-label">Voice Gender</label>
                                <select
                                    className="form-select"
                                    id="tts-gender"
                                    value={gender}
                                    onChange={(e) => setGender(e.target.value)}
                                >
                                    <option value="female">👧 Female (Default)</option>
                                    <option value="male" disabled={!isFFmpegAvailable}>
                                        👦 Male {!isFFmpegAvailable && '(Required FFmpeg)'}
                                    </option>
                                </select>
                                {!isFFmpegAvailable && (
                                    <div className="status-message warning" style={{ marginTop: '0.75rem', padding: '0.75rem', fontSize: '0.8rem' }}>
                                        ⚠️ Install FFmpeg on the server to enable Male voice & WAV.
                                    </div>
                                )}
                            </div>
                            
                            <div className="form-group">
                                <label className="form-label">Speaking Style</label>
                                <select
                                    className="form-select"
                                    id="tts-style"
                                    value={speakingStyle}
                                    onChange={(e) => setSpeakingStyle(e.target.value)}
                                >
                                    {SPEAKING_STYLES.map(style => (
                                        <option key={style} value={style}>{style}</option>
                                    ))}
                                </select>
                            </div>
                        </div>
                    </div>

                    {/* Speech Controls */}
                    <div className="card" style={{ marginTop: '1rem' }}>
                        <div className="card-title">
                            <span className="card-icon green">🎚️</span>
                            Speech Controls
                        </div>

                        <div className="slider-group">
                            <div className="slider-header">
                                <span className="slider-label">Speech Rate</span>
                                <span className="slider-value">{rate.toFixed(1)}x</span>
                            </div>
                            <input
                                type="range"
                                className="slider-input"
                                id="tts-rate"
                                min="0.5"
                                max="2"
                                step="0.1"
                                value={rate}
                                onChange={(e) => setRate(parseFloat(e.target.value))}
                            />
                        </div>

                        <div className="slider-group">
                            <div className="slider-header">
                                <span className="slider-label">Pitch</span>
                                <span className="slider-value">{pitch.toFixed(1)}</span>
                            </div>
                            <input
                                type="range"
                                className="slider-input"
                                id="tts-pitch"
                                min="0.5"
                                max="2"
                                step="0.1"
                                value={pitch}
                                onChange={(e) => setPitch(parseFloat(e.target.value))}
                            />
                        </div>

                        <div className="slider-group">
                            <div className="slider-header">
                                <span className="slider-label">Volume</span>
                                <span className="slider-value">{Math.round(volume * 100)}%</span>
                            </div>
                            <input
                                type="range"
                                className="slider-input"
                                id="tts-volume"
                                min="0"
                                max="1"
                                step="0.05"
                                value={volume}
                                onChange={(e) => setVolume(parseFloat(e.target.value))}
                            />
                        </div>
                    </div>
                </div>

                {/* Right Column - Voice Selection & Output */}
                <div>
                    {/* Browser Voice Selection */}
                    <div className="card">
                        <div className="card-title">
                            <span className="card-icon purple">🗣️</span>
                            Voice Selection (Browser Preview)
                        </div>
                        <p style={{ fontSize: '0.8rem', color: 'var(--text-tertiary)', marginBottom: '0.75rem' }}>
                            Select a voice for instant browser preview. Click a voice to preview it.
                        </p>
                        <div style={{
                            maxHeight: '200px',
                            overflowY: 'auto',
                            display: 'flex',
                            flexWrap: 'wrap',
                            gap: '0.4rem'
                        }}>
                            {availableVoices.length > 0 ? (
                                availableVoices.slice(0, 30).map((voice, i) => (
                                    <button
                                        key={i}
                                        className={`voice-chip ${selectedVoice === voice ? 'selected' : ''}`}
                                        onClick={() => {
                                            setSelectedVoice(voice)
                                            previewVoice(voice)
                                        }}
                                        title={`${voice.name} (${voice.lang})`}
                                    >
                                        <span>🔈</span>
                                        <span>{voice.name.split(' ').slice(0, 2).join(' ')}</span>
                                    </button>
                                ))
                            ) : (
                                <p style={{ color: 'var(--text-tertiary)', fontSize: '0.85rem' }}>
                                    Loading voices...
                                </p>
                            )}
                        </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="card" style={{ marginTop: '1rem' }}>
                        <div className="card-title">
                            <span className="card-icon pink">🎬</span>
                            Actions
                        </div>

                        <div className="btn-group" style={{ marginBottom: '1rem' }}>
                            <button
                                className="btn btn-secondary"
                                onClick={isSpeaking ? handleStopPreview : handlePreview}
                                disabled={!text.trim()}
                                id="tts-preview-btn"
                            >
                                {isSpeaking ? '⏹️ Stop Preview' : '▶️ Preview (Browser)'}
                            </button>

                            <button
                                className="btn btn-primary btn-lg"
                                onClick={handleGenerate}
                                disabled={isGenerating || !text.trim()}
                                id="tts-generate-btn"
                                style={{ flex: 1 }}
                            >
                                {isGenerating ? (
                                    <>
                                        <span className="spinner" style={{ width: 18, height: 18, borderWidth: 2 }}></span>
                                        Generating...
                                    </>
                                ) : (
                                    <>🎵 Generate Speech</>
                                )}
                            </button>
                        </div>

                        {/* Status */}
                        {status && (
                            <div className={`status-message ${status.type}`}>
                                {status.message}
                            </div>
                        )}

                        {/* Audio Player */}
                        {audioUrl && (
                            <div className="audio-player">
                                <div className="audio-player-label">Generated Audio</div>
                                <div className="audio-visualizer">
                                    {Array.from({ length: 40 }, (_, i) => (
                                        <div
                                            key={i}
                                            className="visualizer-bar"
                                            style={{
                                                height: `${Math.random() * 40 + 8}px`,
                                                animationDelay: `${i * 0.05}s`,
                                                opacity: 0.6 + Math.random() * 0.4
                                            }}
                                        />
                                    ))}
                                </div>
                                <audio
                                    ref={audioRef}
                                    src={audioUrl}
                                    controls
                                    id="tts-audio-player"
                                />
                            </div>
                        )}

                        {/* Download Options */}
                        {audioUrl && (
                            <div>
                                <div style={{
                                    fontSize: '0.8rem',
                                    fontWeight: 600,
                                    color: 'var(--text-secondary)',
                                    marginBottom: '0.5rem',
                                    textTransform: 'uppercase',
                                    letterSpacing: '0.05em'
                                }}>
                                    Download Audio
                                </div>
                                <div className="download-options">
                                    <button className="download-btn" onClick={() => handleDownload('mp3')} id="tts-download-mp3">
                                        📥 Download <span className="download-format">MP3</span>
                                    </button>
                                    <button className="download-btn" onClick={() => handleDownload('wav')} id="tts-download-wav">
                                        📥 Download <span className="download-format">WAV</span>
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Features Info */}
                    <div className="card" style={{ marginTop: '1rem' }}>
                        <div className="card-title">
                            <span className="card-icon green">✨</span>
                            Features
                        </div>
                        <div className="feature-grid" style={{ gridTemplateColumns: '1fr' }}>
                            <div className="feature-item">
                                <div className="feature-icon" style={{ background: 'rgba(124,58,237,0.15)', color: 'var(--accent-primary)' }}>🌐</div>
                                <div className="feature-info">
                                    <h4>16+ Languages</h4>
                                    <p>English, Spanish, Hindi, Kannada, and more</p>
                                </div>
                            </div>
                            <div className="feature-item">
                                <div className="feature-icon" style={{ background: 'rgba(6,182,212,0.15)', color: 'var(--accent-secondary)' }}>🎭</div>
                                <div className="feature-info">
                                    <h4>Multiple Accents</h4>
                                    <p>American, British, Indian, Australian accents</p>
                                </div>
                            </div>
                            <div className="feature-item">
                                <div className="feature-icon" style={{ background: 'rgba(16,185,129,0.15)', color: 'var(--accent-success)' }}>📥</div>
                                <div className="feature-info">
                                    <h4>Download MP3 & WAV</h4>
                                    <p>High-quality downloadable audio files</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}
