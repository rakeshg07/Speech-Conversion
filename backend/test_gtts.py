from gtts import gTTS
import os

try:
    print("Testing gTTS...")
    tts = gTTS(text="Hello world", lang="en", tld="com")
    tts.save("test_gtts.mp3")
    print("gTTS success! File saved as test_gtts.mp3")
    if os.path.exists("test_gtts.mp3"):
        os.remove("test_gtts.mp3")
except Exception as e:
    print(f"gTTS failed: {e}")
