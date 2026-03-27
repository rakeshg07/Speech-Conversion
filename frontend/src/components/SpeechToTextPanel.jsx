import React, { useState, useRef, useCallback, useEffect } from 'react'
import { API_URL } from '../api/config'
import { STT_LANGUAGES } from '../constants/common'

export default function SpeechToTextPanel() {
    const [transcription, setTranscription] = useState('')
    const [isRecording, setIsRecording] = useState(false)
    const [isTranscribing, setIsTranscribing] = useState(false)
    const [recordingTime, setRecordingTime] = useState(0)
    const [uploadedFile, setUploadedFile] = useState(null)
    const [language, setLanguage] = useState('en-US')
    const [status, setStatus] = useState(null)
    const [isLiveMode, setIsLiveMode] = useState(false)
    const [liveTranscript, setLiveTranscript] = useState('')
    const [dragActive, setDragActive] = useState(false)

    const mediaRecorderRef = useRef(null)
    const chunksRef = useRef([])
    const timerRef = useRef(null)
    const fileInputRef = useRef(null)
    const recognitionRef = useRef(null)

    // Cleanup on unmount
    useEffect(() => {
        return () => {
            if (timerRef.current) clearInterval(timerRef.current)
            if (recognitionRef.current) recognitionRef.current.stop()
        }
    }, [])

    // Format time
    const formatTime = (seconds) => {
        const mins = Math.floor(seconds / 60)
        const secs = seconds % 60
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
    }

    // Start live transcription (Web Speech API)
    const startLiveTranscription = () => {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition

        if (!SpeechRecognition) {
            setStatus({ type: 'warning', message: '⚠️ Live transcription is not supported in this browser. Try Chrome.' })
            return
        }

        const recognition = new SpeechRecognition()
        recognition.continuous = true
        recognition.interimResults = true
        recognition.lang = language

        recognition.onstart = () => {
            setIsLiveMode(true)
            setStatus({ type: 'info', message: '🎤 Listening... Speak now' })
        }

        recognition.onresult = (event) => {
            let interimTranscript = ''
            let finalTranscript = ''

            for (let i = event.resultIndex; i < event.results.length; i++) {
                const transcript = event.results[i][0].transcript
                if (event.results[i].isFinal) {
                    finalTranscript += transcript + ' '
                } else {
                    interimTranscript += transcript
                }
            }

            if (finalTranscript) {
                setTranscription(prev => prev + finalTranscript)
            }
            setLiveTranscript(interimTranscript)
        }

        recognition.onerror = (event) => {
            console.error('Speech recognition error:', event.error)
            if (event.error !== 'no-speech') {
                setStatus({ type: 'error', message: `❌ Recognition error: ${event.error}` })
            }
        }

        recognition.onend = () => {
            if (isLiveMode) {
                // Restart if still in live mode
                try { recognition.start() } catch (e) { /* ignore */ }
            }
        }

        recognitionRef.current = recognition
        recognition.start()
    }

    const stopLiveTranscription = () => {
        setIsLiveMode(false)
        if (recognitionRef.current) {
            recognitionRef.current.stop()
            recognitionRef.current = null
        }
        setLiveTranscript('')
        setStatus({ type: 'success', message: '✅ Live transcription stopped' })
    }

    // Start recording
    const startRecording = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
            const mediaRecorder = new MediaRecorder(stream, {
                mimeType: MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : 'audio/mp4'
            })

            chunksRef.current = []

            mediaRecorder.ondataavailable = (e) => {
                if (e.data.size > 0) {
                    chunksRef.current.push(e.data)
                }
            }

            mediaRecorder.onstop = async () => {
                const blob = new Blob(chunksRef.current, { type: mediaRecorder.mimeType })
                stream.getTracks().forEach(track => track.stop())

                // Send to backend for transcription
                await transcribeAudio(blob, 'recording.webm')
            }

            mediaRecorderRef.current = mediaRecorder
            mediaRecorder.start(1000) // Collect chunks every second

            setIsRecording(true)
            setRecordingTime(0)
            setStatus({ type: 'info', message: '🔴 Recording... Click stop when done' })

            timerRef.current = setInterval(() => {
                setRecordingTime(prev => prev + 1)
            }, 1000)

        } catch (error) {
            console.error('Microphone error:', error)
            setStatus({ type: 'error', message: '❌ Could not access microphone. Please check permissions.' })
        }
    }

    // Stop recording
    const stopRecording = () => {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
            mediaRecorderRef.current.stop()
        }
        setIsRecording(false)
        if (timerRef.current) {
            clearInterval(timerRef.current)
            timerRef.current = null
        }
    }

    // Handle file upload
    const handleFileUpload = (e) => {
        const file = e.target.files[0]
        if (file) {
            processFile(file)
        }
    }

    const processFile = (file) => {
        const allowedTypes = ['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/wave', 'audio/ogg', 'audio/m4a', 'audio/mp4', 'audio/x-m4a', 'audio/webm']
        const allowedExtensions = ['.mp3', '.wav', '.ogg', '.m4a', '.webm']
        const ext = '.' + file.name.split('.').pop().toLowerCase()

        if (!allowedTypes.includes(file.type) && !allowedExtensions.includes(ext)) {
            setStatus({ type: 'error', message: '❌ Unsupported file format. Please use MP3, WAV, M4A, or OGG.' })
            return
        }

        if (file.size > 50 * 1024 * 1024) {
            setStatus({ type: 'error', message: '❌ File too large. Maximum size is 50MB.' })
            return
        }

        setUploadedFile(file)
        setStatus({ type: 'success', message: `📎 File loaded: ${file.name} (${(file.size / 1024 / 1024).toFixed(2)} MB)` })
    }

    // Drag and drop
    const handleDrag = (e) => {
        e.preventDefault()
        e.stopPropagation()
        if (e.type === 'dragenter' || e.type === 'dragover') {
            setDragActive(true)
        } else if (e.type === 'dragleave') {
            setDragActive(false)
        }
    }

    const handleDrop = (e) => {
        e.preventDefault()
        e.stopPropagation()
        setDragActive(false)
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            processFile(e.dataTransfer.files[0])
        }
    }

    // Transcribe audio
    const transcribeAudio = async (blob, filename) => {
        setIsTranscribing(true)
        setStatus({ type: 'info', message: '🔄 Transcribing audio... This may take a moment.' })

        try {
            const formData = new FormData()
            formData.append('audio', blob, filename)
            formData.append('lang', language)

            const response = await fetch(`${API_URL}/api/stt/transcribe`, {
                method: 'POST',
                body: formData,
            })

            if (!response.ok) {
                const error = await response.json()
                throw new Error(error.detail || 'Transcription failed')
            }

            const data = await response.json()

            if (data.success) {
                setTranscription(prev => prev ? prev + '\n\n' + data.text : data.text)
                setStatus({
                    type: 'success',
                    message: `✅ Transcription complete! ${data.word_count} words, ${data.char_count} characters`
                })
            } else {
                setStatus({ type: 'warning', message: `⚠️ ${data.message}` })
            }
        } catch (error) {
            console.error('Transcription error:', error)
            setStatus({ type: 'error', message: `❌ ${error.message}` })
        } finally {
            setIsTranscribing(false)
        }
    }

    // Transcribe uploaded file
    const handleTranscribeFile = () => {
        if (!uploadedFile) {
            setStatus({ type: 'warning', message: 'Please upload an audio file first' })
            return
        }
        transcribeAudio(uploadedFile, uploadedFile.name)
    }

    // Download transcription
    const downloadTranscription = (format) => {
        if (!transcription.trim()) {
            setStatus({ type: 'warning', message: 'No transcription to download' })
            return
        }

        if (format === 'txt') {
            const blob = new Blob([transcription], { type: 'text/plain' })
            downloadBlob(blob, 'voxwave_transcription.txt')
        } else if (format === 'doc') {
            // Simple HTML-based DOC
            const htmlContent = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>VoxWave Transcription</title></head><body><h1>VoxWave Transcription</h1><p>${transcription.replace(/\n/g, '<br/>')}</p><hr/><p style="color:gray;font-size:12px;">Generated by VoxWave Speech Conversion Studio</p></body></html>`
            const blob = new Blob([htmlContent], { type: 'application/msword' })
            downloadBlob(blob, 'voxwave_transcription.doc')
        } else if (format === 'pdf') {
            // Use jsPDF if available, otherwise simple text
            try {
                import('jspdf').then(({ jsPDF }) => {
                    const doc = new jsPDF()
                    doc.setFontSize(16)
                    doc.text('VoxWave Transcription', 20, 20)
                    doc.setFontSize(11)

                    const lines = doc.splitTextToSize(transcription, 170)
                    doc.text(lines, 20, 35)

                    doc.setFontSize(8)
                    doc.setTextColor(150)
                    doc.text('Generated by VoxWave Speech Conversion Studio', 20, 285)

                    doc.save('voxwave_transcription.pdf')
                    setStatus({ type: 'success', message: '✅ PDF downloaded!' })
                })
            } catch {
                // Fallback to text
                const blob = new Blob([transcription], { type: 'text/plain' })
                downloadBlob(blob, 'voxwave_transcription.txt')
            }
        }
    }

    const downloadBlob = (blob, filename) => {
        const url = URL.createObjectURL(blob)
        const link = document.createElement('a')
        link.href = url
        link.download = filename
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
        URL.revokeObjectURL(url)
        setStatus({ type: 'success', message: `✅ Downloaded ${filename}` })
    }

    // Clear transcription
    const clearTranscription = () => {
        setTranscription('')
        setLiveTranscript('')
        setUploadedFile(null)
        setStatus(null)
    }

    const wordCount = transcription.trim() ? transcription.trim().split(/\s+/).length : 0
    const charCount = transcription.length

    return (
        <div>
            <div className="section-header">
                <h2 className="section-title">🎤 Speech to Text</h2>
                <p className="section-subtitle">
                    Convert spoken audio into accurate written text with real-time transcription
                </p>
            </div>

            <div className="panel-grid">
                {/* Left Column - Input Methods */}
                <div>
                    {/* Language Selection */}
                    <div className="card">
                        <div className="card-title">
                            <span className="card-icon cyan">🌐</span>
                            Language
                        </div>
                        <div className="form-group">
                            <label className="form-label">Recognition Language</label>
                            <select
                                className="form-select"
                                id="stt-language"
                                value={language}
                                onChange={(e) => setLanguage(e.target.value)}
                            >
                                {STT_LANGUAGES.map(lang => (
                                    <option key={lang.code} value={lang.code}>{lang.name}</option>
                                ))}
                            </select>
                        </div>
                    </div>

                    {/* Upload Audio */}
                    <div className="card" style={{ marginTop: '1rem' }}>
                        <div className="card-title">
                            <span className="card-icon purple">📁</span>
                            Upload Audio File
                        </div>
                        <div
                            className={`upload-zone ${dragActive ? 'active' : ''} ${uploadedFile ? 'has-file' : ''}`}
                            onDragEnter={handleDrag}
                            onDragLeave={handleDrag}
                            onDragOver={handleDrag}
                            onDrop={handleDrop}
                            onClick={() => fileInputRef.current?.click()}
                            id="stt-upload-zone"
                        >
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept="audio/*,.mp3,.wav,.ogg,.m4a,.webm"
                                onChange={handleFileUpload}
                                style={{ display: 'none' }}
                                id="stt-file-input"
                            />
                            <div className="upload-icon">
                                {uploadedFile ? '✅' : '📤'}
                            </div>
                            <div className="upload-title">
                                {uploadedFile ? uploadedFile.name : 'Drop audio file here or click to browse'}
                            </div>
                            <div className="upload-subtitle">
                                {uploadedFile
                                    ? `${(uploadedFile.size / 1024 / 1024).toFixed(2)} MB`
                                    : 'Supports MP3, WAV, M4A, OGG, WEBM'
                                }
                            </div>
                            <div className="upload-formats">
                                <span className="format-badge">MP3</span>
                                <span className="format-badge">WAV</span>
                                <span className="format-badge">M4A</span>
                                <span className="format-badge">OGG</span>
                                <span className="format-badge">WEBM</span>
                            </div>
                        </div>

                        {uploadedFile && (
                            <div style={{ marginTop: '1rem' }}>
                                <button
                                    className="btn btn-primary"
                                    onClick={handleTranscribeFile}
                                    disabled={isTranscribing}
                                    id="stt-transcribe-btn"
                                    style={{ width: '100%' }}
                                >
                                    {isTranscribing ? (
                                        <>
                                            <span className="spinner" style={{ width: 18, height: 18, borderWidth: 2 }}></span>
                                            Transcribing...
                                        </>
                                    ) : (
                                        <>📝 Transcribe File</>
                                    )}
                                </button>
                            </div>
                        )}
                    </div>

                    {/* Microphone Recording */}
                    <div className="card" style={{ marginTop: '1rem' }}>
                        <div className="card-title">
                            <span className="card-icon pink">🎤</span>
                            Record & Transcribe
                        </div>

                        <div className="divider">Record Audio</div>

                        <div className="record-section">
                            <button
                                className={`record-btn ${isRecording ? 'recording' : ''}`}
                                onClick={isRecording ? stopRecording : startRecording}
                                disabled={isTranscribing}
                                id="stt-record-btn"
                            >
                                {isRecording ? '⏹️' : '🎤'}
                            </button>
                            <span className="record-label">
                                {isRecording ? 'Recording... Click to stop' : 'Click to start recording'}
                            </span>
                            {isRecording && (
                                <span className="record-timer">{formatTime(recordingTime)}</span>
                            )}
                        </div>

                        <div className="divider">Live Transcription</div>

                        <div style={{ textAlign: 'center' }}>
                            <button
                                className={`btn ${isLiveMode ? 'btn-danger' : 'btn-accent'}`}
                                onClick={isLiveMode ? stopLiveTranscription : startLiveTranscription}
                                id="stt-live-btn"
                                style={{ width: '100%' }}
                            >
                                {isLiveMode ? '⏹️ Stop Live Transcription' : '🎙️ Start Live Transcription'}
                            </button>
                            <p style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', marginTop: '0.5rem' }}>
                                Uses browser speech recognition for real-time results
                            </p>
                        </div>
                    </div>
                </div>

                {/* Right Column - Output */}
                <div>
                    {/* Status */}
                    {status && (
                        <div className={`status-message ${status.type}`}>
                            {status.message}
                        </div>
                    )}

                    {/* Transcription Output */}
                    <div className="card">
                        <div className="card-title">
                            <span className="card-icon green">📄</span>
                            Transcription Output
                            {transcription && (
                                <button
                                    className="btn btn-sm btn-secondary"
                                    onClick={clearTranscription}
                                    style={{ marginLeft: 'auto' }}
                                    id="stt-clear-btn"
                                >
                                    🗑️ Clear
                                </button>
                            )}
                        </div>

                        <div className={`transcription-output ${!transcription && !liveTranscript ? 'empty' : ''}`}>
                            {transcription || liveTranscript ? (
                                <>
                                    {transcription}
                                    {liveTranscript && (
                                        <span style={{ color: 'var(--text-tertiary)', fontStyle: 'italic' }}>
                                            {liveTranscript}
                                        </span>
                                    )}
                                </>
                            ) : (
                                <span>Your transcription will appear here...</span>
                            )}
                        </div>

                        {transcription && (
                            <div className="transcription-stats">
                                <div className="stat-item">
                                    <span className="stat-label">Words:</span>
                                    <span className="stat-value">{wordCount}</span>
                                </div>
                                <div className="stat-item">
                                    <span className="stat-label">Characters:</span>
                                    <span className="stat-value">{charCount}</span>
                                </div>
                                <div className="stat-item">
                                    <span className="stat-label">Language:</span>
                                    <span className="stat-value">{language}</span>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Download Transcription */}
                    {transcription && (
                        <div className="card" style={{ marginTop: '1rem' }}>
                            <div className="card-title">
                                <span className="card-icon purple">📥</span>
                                Download Transcription
                            </div>
                            <div className="download-options">
                                <button className="download-btn" onClick={() => downloadTranscription('txt')} id="stt-download-txt">
                                    📄 Download <span className="download-format">TXT</span>
                                </button>
                                <button className="download-btn" onClick={() => downloadTranscription('doc')} id="stt-download-doc">
                                    📝 Download <span className="download-format">DOC</span>
                                </button>
                                <button className="download-btn" onClick={() => downloadTranscription('pdf')} id="stt-download-pdf">
                                    📕 Download <span className="download-format">PDF</span>
                                </button>
                            </div>
                        </div>
                    )}

                    {/* Copy to Clipboard */}
                    {transcription && (
                        <div className="card" style={{ marginTop: '1rem' }}>
                            <button
                                className="btn btn-secondary"
                                onClick={() => {
                                    navigator.clipboard.writeText(transcription)
                                    setStatus({ type: 'success', message: '📋 Copied to clipboard!' })
                                }}
                                style={{ width: '100%' }}
                                id="stt-copy-btn"
                            >
                                📋 Copy to Clipboard
                            </button>
                        </div>
                    )}

                    {/* Features */}
                    <div className="card" style={{ marginTop: '1rem' }}>
                        <div className="card-title">
                            <span className="card-icon cyan">✨</span>
                            Features
                        </div>
                        <div className="feature-grid" style={{ gridTemplateColumns: '1fr' }}>
                            <div className="feature-item">
                                <div className="feature-icon" style={{ background: 'rgba(244,63,94,0.15)', color: 'var(--accent-tertiary)' }}>🎤</div>
                                <div className="feature-info">
                                    <h4>Live Transcription</h4>
                                    <p>Real-time speech recognition as you speak</p>
                                </div>
                            </div>
                            <div className="feature-item">
                                <div className="feature-icon" style={{ background: 'rgba(124,58,237,0.15)', color: 'var(--accent-primary)' }}>📁</div>
                                <div className="feature-info">
                                    <h4>File Upload</h4>
                                    <p>Upload MP3, WAV, M4A, OGG files for transcription</p>
                                </div>
                            </div>
                            <div className="feature-item">
                                <div className="feature-icon" style={{ background: 'rgba(16,185,129,0.15)', color: 'var(--accent-success)' }}>📥</div>
                                <div className="feature-info">
                                    <h4>Multiple Export Formats</h4>
                                    <p>Download as TXT, DOC, or PDF</p>
                                </div>
                            </div>
                            <div className="feature-item">
                                <div className="feature-icon" style={{ background: 'rgba(6,182,212,0.15)', color: 'var(--accent-secondary)' }}>🔇</div>
                                <div className="feature-info">
                                    <h4>Noise Handling</h4>
                                    <p>Audio normalization for better recognition</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}
