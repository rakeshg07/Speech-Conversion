from pydub import AudioSegment
import os

try:
    print("Testing AudioSegment.from_mp3 without FFmpeg...")
    # This will likely fail if FFmpeg is missing
    audio = AudioSegment.from_mp3("non_existent.mp3")
except Exception as e:
    print(f"Caught exception: {type(e).__name__}: {e}")
