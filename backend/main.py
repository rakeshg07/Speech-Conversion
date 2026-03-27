import os
import uuid
import math
import json
import shutil
import traceback
from datetime import datetime
from pathlib import Path
from typing import Optional, List
from contextlib import asynccontextmanager

from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from gtts import gTTS
from pydub import AudioSegment
import speech_recognition as sr

# Path setup
BASE_DIR = Path(__file__).parent
UPLOAD_DIR = BASE_DIR / "uploads"
OUTPUT_DIR = BASE_DIR / "outputs"
HISTORY_FILE = BASE_DIR / "history.json"

@asynccontextmanager
async def lifespan(app: FastAPI):
    UPLOAD_DIR.mkdir(exist_ok=True)
    OUTPUT_DIR.mkdir(exist_ok=True)
    yield

app = FastAPI(title="VoxWave Speech API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

def shift_pitch(audio: AudioSegment, semitones: float) -> AudioSegment:
    if semitones == 0: return audio
    new_sample_rate = int(audio.frame_rate * (2.0 ** (semitones / 12.0)))
    return audio._spawn(audio.raw_data, overrides={'frame_rate': new_sample_rate}).set_frame_rate(audio.frame_rate)

def add_to_history(type: str, content: str, result: str, meta: str = ""):
    history = []
    if HISTORY_FILE.exists():
        with open(HISTORY_FILE, "r") as f: history = json.load(f)
    history.insert(0, {
        "id": str(uuid.uuid4()),
        "type": type,
        "timestamp": datetime.now().isoformat(),
        "content": content[:100],
        "result": result[:100],
        "meta": meta
    })
    with open(HISTORY_FILE, "w") as f: json.dump(history[:50], f, indent=2)



@app.get("/api/history")
async def get_history():
    if not HISTORY_FILE.exists(): return []
    with open(HISTORY_FILE, "r") as f: return json.load(f)

@app.get("/api/status")
async def get_status():
    ffmpeg_available = shutil.which("ffmpeg") is not None or shutil.which("ffmpeg.exe") is not None
    history = await get_history()
    return {
        "ffmpeg_available": ffmpeg_available,
        "history_count": len(history)
    }

def safe_remove(path: Optional[Path]):
    if not path or not path.exists():
        return
    try:
        os.remove(path)
    except PermissionError:
        # On Windows, files can be locked briefly. Try once more after a tiny delay.
        import time
        try:
            time.sleep(0.1)
            if path.exists(): os.remove(path)
        except:
            pass # If it's still locked, we'll leave it for later cleanup
    except:
        pass

@app.post("/api/tts/generate")
async def generate_tts(
    text: str = Form(...),
    lang: str = Form("en"),
    accent: str = Form("com"),
    pitch: float = Form(0.0),
    volume: float = Form(0.0),
    speed: float = Form(1.0),
    format: str = Form("mp3"),
    gender: str = Form("female")
):
    raw_path = None
    file_id = str(uuid.uuid4())
    try:
        raw_path = UPLOAD_DIR / f"{file_id}_raw.mp3"
        out_name = f"voxwave_{file_id}.{format}"
        out_path = OUTPUT_DIR / out_name
        
        # Adjust pitch if male requested
        actual_pitch = pitch
        if gender == "male":
            actual_pitch -= 3.0 # Shift down by 3 semitones for male voice
        
        # Check if we need processing
        needs_processing = (abs(actual_pitch) > 0.01 or abs(volume) > 0.01 or speed > 1.01 or format != "mp3")
        
        if not needs_processing:
            tts = gTTS(text=text, lang=lang, tld=accent, slow=(speed < 0.9))
            tts.save(str(out_path))
        else:
            tts = gTTS(text=text, lang=lang, tld=accent, slow=(speed < 0.9))
            tts.save(str(raw_path))
            
            try:
                if shutil.which("ffmpeg") is None and shutil.which("ffmpeg.exe") is None:
                    raise FileNotFoundError("FFmpeg not found")

                audio = AudioSegment.from_mp3(str(raw_path))
                if actual_pitch != 0: audio = shift_pitch(audio, actual_pitch)
                if volume != 0: audio = audio + volume
                if speed > 1.0: audio = audio.speedup(playback_speed=speed)
                
                audio.export(str(out_path), format=format)
            except FileNotFoundError:
                raise HTTPException(
                    status_code=400, 
                    detail="FFmpeg is not installed on the server. Pitch/Volume/Speed effects and WAV format are unavailable. Please use MP3 with default settings or install FFmpeg."
                )
            except Exception as e:
                print(f"Post-processing error: {str(e)}")
                traceback.print_exc()
                raise HTTPException(status_code=500, detail=f"Audio processing failed: {str(e)}")
            finally:
                safe_remove(raw_path)
        
        add_to_history("TTS", text, out_name, f"{lang}/{accent}")
        return FileResponse(out_path, media_type=f"audio/{format}", filename=out_name)
    except Exception as e:
        safe_remove(raw_path)
        if isinstance(e, HTTPException): raise e
        print(f"TTS Error: {str(e)}")
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"TTS Error: {str(e)}")


@app.post("/api/stt/transcribe")
async def transcribe_stt(audio: UploadFile = File(...), lang: str = Form("en-US")):
    save_path = None
    wav_path = None
    try:
        file_id = str(uuid.uuid4())
        ext = audio.filename.split(".")[-1]
        save_path = UPLOAD_DIR / f"{file_id}.{ext}"
        
        # Save uploaded file
        with open(save_path, "wb") as f: 
            shutil.copyfileobj(audio.file, f)
        await audio.close()
        
        try:
            audio_seg = AudioSegment.from_file(save_path)
            wav_path = UPLOAD_DIR / f"{file_id}.wav"
            audio_seg.export(wav_path, format="wav")
            
            recognizer = sr.Recognizer()
            with sr.AudioFile(str(wav_path)) as source:
                data = recognizer.record(source)
                text = recognizer.recognize_google(data, language=lang)
        except FileNotFoundError:
            raise Exception("FFmpeg not found. Please install FFmpeg to process uploaded audio files.")
        except Exception as e:
            raise Exception(f"Audio processing failed: {str(e)}")
            
        safe_remove(save_path)
        safe_remove(wav_path)
        
        word_count = len(text.split())
        char_count = len(text)
        
        add_to_history("STT", audio.filename, text, f"{lang} ({word_count} words)")
        return {
            "text": text, 
            "success": True,
            "word_count": word_count,
            "char_count": char_count
        }
    except Exception as e:
        safe_remove(save_path)
        safe_remove(wav_path)
        return {"text": "", "error": str(e), "success": False}

@app.post("/api/history/clear")
async def clear_history():
    if HISTORY_FILE.exists():
        os.remove(HISTORY_FILE)
    # Also clear output dir if needed? Probably just history description
    return {"success": True}

app.mount("/outputs", StaticFiles(directory=OUTPUT_DIR), name="outputs")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
