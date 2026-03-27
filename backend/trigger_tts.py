import requests

url = "http://localhost:8000/api/tts/generate"
data = {
    "text": "Hello, this is a test.",
    "lang": "en",
    "accent": "com",
    "pitch": 0,
    "volume": 0,
    "speed": 1,
    "format": "mp3"
}

try:
    print(f"Sending request to {url}...")
    response = requests.post(url, data=data)
    print(f"Status Code: {response.status_code}")
    if response.status_code != 200:
        print(f"Response Body: {response.text}")
    else:
        print("Success! Audio generated.")
except Exception as e:
    print(f"Request failed: {e}")
