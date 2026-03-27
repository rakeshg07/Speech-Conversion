# 🎙️ VoxWave — Speech Conversion Studio

> A full-stack web application for **Text-to-Speech** and **Speech-to-Text** conversion with AI-powered audio processing, multi-language support, and a premium dark/light themed UI.

---

## 📸 Overview

VoxWave lets you:
- Convert any text into natural-sounding downloadable audio (MP3/WAV)
- Transcribe audio files or microphone recordings into text
- Choose from 16+ languages and 6 regional accents
- Adjust voice gender, pitch, speed, and volume
- Preview voices instantly in the browser

---

## 🏗️ Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | React 18 (Vite), Vanilla CSS |
| **Backend** | Python 3, FastAPI, Uvicorn |
| **TTS Engine** | Google TTS (`gTTS`) |
| **STT Engine** | Google Speech Recognition (`SpeechRecognition`) |
| **Audio Processing** | `pydub` + FFmpeg |
| **Font** | Inter, Space Grotesk (Google Fonts) |

---

## ✨ Features

### 🔊 Text to Speech (TTS)
- Convert text (up to 5,000 characters) into natural speech
- **16+ Languages** — English, Hindi, Kannada, Spanish, French, German, Chinese, Japanese, and more
- **6 Accents** — 🇺🇸 American, 🇬🇧 British, 🇮🇳 Indian, 🇦🇺 Australian, 🇨🇦 Canadian, 🇿🇦 South African
- **Voice Gender** — Female (default) / Male (pitch-shifted via FFmpeg)
- **Speed Control** — Slow 🐢 / Normal 🏃 / Fast ⚡
- **Pitch & Volume** sliders for fine-tuned audio
- **Speaking Styles** — Formal, Casual, Conversational, News Anchor, Story Narrator, and more
- **Browser Preview** — Instant preview using the Web Speech API (no backend needed)
- **Download** as MP3 or WAV

### 🎤 Speech to Text (STT)
- Upload audio files (MP3, WAV, OGG, FLAC, etc.) for transcription
- Live **microphone recording** with real-time transcription
- **19+ Languages** supported
- Displays word count and character count

### 📜 History
- Automatically logs last 50 TTS/STT conversions
- Shows timestamp, content preview, and metadata

### 🌙 Theme Toggle
- Smooth **Dark / Light** mode switch in the navbar
- Preference persisted in `localStorage`

---

## 📁 Project Structure

```
Audio/
├── backend/
│   ├── main.py              # FastAPI server — TTS, STT, History API
│   ├── requirements.txt     # Python dependencies
│   ├── history.json         # Auto-generated conversion history
│   ├── outputs/             # Generated audio files
│   └── uploads/             # Temp uploaded audio files
│
└── frontend/
    ├── index.html
    └── src/
        ├── App.jsx                    # Root — theme state, tab routing
        ├── index.css                  # Design system & global styles
        ├── api/
        │   └── config.js              # API base URL config
        ├── components/
        │   ├── Navbar.jsx             # Dark/Light theme toggle
        │   ├── TabNavigation.jsx      # TTS / STT / History tabs
        │   ├── TextToSpeechPanel.jsx  # Full TTS UI
        │   ├── SpeechToTextPanel.jsx  # Full STT UI
        │   └── HistoryPanel.jsx       # Conversion history
        └── constants/
            └── common.js              # Languages, accents, speaking styles
```

---

## 🚀 Getting Started

### Prerequisites
- **Node.js** v18+
- **Python** 3.10+
- **FFmpeg** (optional — required for Male voice, WAV format, pitch/speed effects)

### 1. Clone the Repository
```bash
git clone https://github.com/your-username/voxwave.git
cd voxwave
```

### 2. Backend Setup
```bash
cd backend
pip install -r requirements.txt
python main.py
```

The backend API will start at `http://localhost:8000`

### 3. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```

The frontend will start at `http://localhost:5173`

---

## 🔌 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/tts/generate` | Generate speech audio from text |
| `POST` | `/api/stt/transcribe` | Transcribe an uploaded audio file |
| `GET` | `/api/history` | Get conversion history |
| `POST` | `/api/history/clear` | Clear all history |
| `GET` | `/api/status` | Check FFmpeg availability |

### TTS Request Parameters
| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `text` | string | required | Text to convert |
| `lang` | string | `en` | Language code |
| `accent` | string | `com` | TLD accent (e.g. `co.uk`, `co.in`) |
| `gender` | string | `female` | `female` or `male` |
| `pitch` | float | `0.0` | Pitch shift in semitones |
| `volume` | float | `0.0` | Volume change in dB |
| `speed` | float | `1.0` | Playback speed |
| `format` | string | `mp3` | Output format: `mp3` or `wav` |

---

## ⚙️ FFmpeg (Optional)

FFmpeg is required for:
- 👦 **Male voice** (pitch shifting)
- 🎚️ **Pitch / Speed / Volume** adjustments
- 📁 **WAV** output format

**Install FFmpeg:**

- **Windows:** Download from [ffmpeg.org](https://ffmpeg.org/download.html) and add to PATH
- **macOS:** `brew install ffmpeg`
- **Linux:** `sudo apt install ffmpeg`

If FFmpeg is not installed, VoxWave still works for Female voice in MP3 format.

---

## 🌐 Supported Languages

| Code | Language |
|------|----------|
| `en` | English |
| `hi` | Hindi |
| `kn` | Kannada |
| `es` | Spanish |
| `fr` | French |
| `de` | German |
| `zh-CN` | Chinese |
| `ja` | Japanese |
| `pt` | Portuguese |
| `it` | Italian |
| `ko` | Korean |
| `ru` | Russian |
| `ar` | Arabic |
| `nl` | Dutch |
| `sv` | Swedish |
| `tr` | Turkish |

---

## 🎨 Design System

VoxWave uses a **Cosmic Aurora** dark theme with:
- Rich purple (`#7c3aed`) and cyan (`#06b6d4`) accent palette
- Glassmorphism cards with backdrop blur
- Smooth micro-animations and hover effects
- Inter + Space Grotesk typography
- Full **Light Mode** support

---

## 📄 License

This project is open-source. Feel free to use and modify it.

---

<p align="center">Made with ❤️ by Rakesh G</p>
