#!/usr/bin/env python3
import os
hf_token = os.getenv("HF_TOKEN")
import sys
import json
from http.server import HTTPServer, BaseHTTPRequestHandler
from tempfile import mkdtemp
import shutil

sys.path.insert(0, ".")

print("[TTS] Loading Pocket TTS...")
from pocket_tts import TTSModel
import scipy.io.wavfile as wavfile

VOICE_DIR = os.path.join(os.path.dirname(__file__), "..", "voice")
PORT = 8001

print("[TTS] Loading Pocket TTS (default)...")
model = TTSModel.load_model()
print("[TTS] Has voice cloning:", model.has_voice_cloning)

voice_path = os.path.join(VOICE_DIR, "jarvis.wav")
voice_state = None
has_custom = False

try:
    if os.path.exists(voice_path):
        print("[TTS] Loading custom voice from:", voice_path)
        voice_state = model.get_state_for_audio_prompt(voice_path)
        has_custom = True
        print("[TTS] Custom voice loaded!")
except Exception as e:
    print("[TTS] Using built-in voice 'alba'")
    try:
        voice_state = model.get_state_for_audio_prompt("alba")
    except Exception as e2:
        print("[TTS] Could not load alba either:", e2)
        voice_state = None

if not voice_state:
    print("[TTS] No voice available")


class Handler(BaseHTTPRequestHandler):
    def log_message(self, format, *args):
        pass

    def do_OPTIONS(self):
        self.send_response(200)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()

    def do_GET(self):
        if self.path == "/health":
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            voices = os.listdir(VOICE_DIR) if os.path.exists(VOICE_DIR) else []
            self.wfile.write(json.dumps({"status": "ok", "voices": voices}).encode())
        else:
            self.send_response(404)
            self.end_headers()

    def do_POST(self):
        if self.path == "/tts":
            length = int(self.headers.get("Content-Length", 0))
            body = self.rfile.read(length)
            data = json.loads(body)
            text = data.get("text", "")

            print("[TTS]", text[:40])

            if not voice_state:
                self.send_response(503)
                self.send_header("Content-Type", "application/json")
                self.end_headers()
                self.wfile.write(json.dumps({"error": "No voice available"}).encode())
                return

            audio = model.generate_audio(voice_state, text)

            tmp = mkdtemp()
            out_path = os.path.join(tmp, "out.wav")
            wavfile.write(out_path, model.sample_rate, audio.numpy())

            with open(out_path, "rb") as f:
                audio_data = f.read()

            shutil.rmtree(tmp)

            self.send_response(200)
            self.send_header("Content-Type", "audio/wav")
            self.send_header("Access-Control-Allow-Origin", "*")
            self.end_headers()
            self.wfile.write(audio_data)
        else:
            self.send_response(404)
            self.end_headers()


print(f"[TTS] http://localhost:{PORT}")
server = HTTPServer(("localhost", PORT), Handler)
server.serve_forever()
