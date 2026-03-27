import { useState, useEffect } from 'react'
import Navbar from './components/Navbar'
import TabNavigation from './components/TabNavigation'
import TextToSpeechPanel from './components/TextToSpeechPanel'
import SpeechToTextPanel from './components/SpeechToTextPanel'
import HistoryPanel from './components/HistoryPanel'
import './App.css'

function App() {
  const [activeTab, setActiveTab] = useState('tts')
  const [isDark, setIsDark] = useState(() => {
    const saved = localStorage.getItem('voxwave-theme')
    return saved ? saved === 'dark' : true // default dark
  })

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light')
    localStorage.setItem('voxwave-theme', isDark ? 'dark' : 'light')
  }, [isDark])

  return (
    <div className="app">
      <div className="app-background" />
      <Navbar isDark={isDark} onToggle={() => setIsDark(d => !d)} />
      <TabNavigation activeTab={activeTab} onTabChange={setActiveTab} />
      <main className="main-content">
        <div className="panel-container">
          {activeTab === 'tts' && <TextToSpeechPanel />}
          {activeTab === 'stt' && <SpeechToTextPanel />}
          {activeTab === 'history' && <HistoryPanel />}
        </div>
      </main>
      <footer className="footer">
        <p>🎙️ VoxWave &mdash; Premium Speech Conversion Powered by AI</p>
      </footer>
    </div>
  )
}

export default App
