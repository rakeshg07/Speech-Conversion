import sys
import shutil
import subprocess
import pkg_resources

def check_ffmpeg():
    ffmpeg = shutil.which("ffmpeg") or shutil.which("ffmpeg.exe")
    if ffmpeg:
        print(f"FFmpeg found at: {ffmpeg}")
        try:
            res = subprocess.run([ffmpeg, "-version"], capture_output=True, text=True)
            print("FFmpeg version output:")
            print(res.stdout.splitlines()[0] if res.stdout else "No stdout")
        except Exception as e:
            print(f"Error checking FFmpeg version: {e}")
    else:
        print("FFmpeg NOT found in PATH")

def check_packages():
    required = [
        "fastapi", "uvicorn", "python-multipart", "gtts", "pydub", 
        "SpeechRecognition", "aiofiles"
    ]
    installed = {pkg.key: pkg.version for pkg in pkg_resources.working_set}
    
    print("\nPackage Status:")
    for req in required:
        req_lower = req.lower()
        if req_lower in installed:
            print(f"  [OK] {req} ({installed[req_lower]})")
        else:
            print(f"  [MISSING] {req}")

if __name__ == "__main__":
    check_ffmpeg()
    check_packages()
