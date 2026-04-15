<p align="center">
  <img src="./public/image.png" alt="Jarvis Voice Assistant" width="100%" />
</p>

<h1 align="center">JARVIS — Voice Assistant</h1>

<p align="center">
  <em>Your personal AI assistant inspired by Iron Man's J.A.R.V.I.S.</em>
</p>

<p align="center">
  <a href="#features">Features</a> ·
  <a href="#commands">Commands</a> ·
  <a href="#tech-stack">Tech Stack</a> ·
  <a href="#getting-started">Getting Started</a> ·
  <a href="#project-structure">Project Structure</a> ·
  <a href="#license">License</a>
</p>

---

## Overview

**Jarvis** is a React-based voice assistant featuring real-time speech recognition, AI-powered responses, and an interactive 3D particle visualization that responds to your voice. Inspired by J.A.R.V.I.S. from Iron Man, it combines cutting-edge web technologies with a sleek futuristic interface.

## Features

- **Voice Recognition** — Real-time speech-to-text using Web Speech API
- **AI Integration** — Intelligent responses via OpenRouter API (GPT-based)
- **3D Particle Blob** — Interactive Three.js visualization that reacts to voice input
- **Text-to-Speech** — Multiple TTS options (browser TTS + custom Kokoro TTS server)
- **Keyboard Shortcuts** — Customizable hotkey to toggle microphone (default: Space)
- **Hold Mode** — Press and hold to talk, release to send
- **Dark UI** — Sleek futuristic interface with cyan accents
- **Text Input** — Alternative typing interface for commands

## Commands

| Command | Action |
|---------|--------|
| `search [query]` | Search on YouTube |
| `open [website]` | Open any website |
| `what time` | Get current time |
| `what date` | Get current date |
| `play music` | Open YouTube Music |
| `send email to [address]` | Open email client |
| `whatsapp [number] [message]` | Open WhatsApp |
| `send sms [number] [message]` | Open SMS app |
| `send telegram [number]` | Open Telegram |
| `call [number]` | Make a phone call |
| `discord` | Open Discord |
| `weather` | Check weather |

## Tech Stack

| Category | Technology |
|----------|-----------|
| Framework | [React 19](https://react.dev/) + [Vite](https://vitejs.dev/) |
| 3D Graphics | [Three.js](https://threejs.org/) + custom GLSL shaders |
| Styling | [Tailwind CSS v4](https://tailwindcss.com/) |
| AI | [OpenRouter API](https://openrouter.ai/) (GPT-based) |
| TTS | [Kokoro TTS](https://github.com/remsky/kokoro-js) |
| Voice | [Web Speech API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API) |

## Getting Started

### Prerequisites

- Node.js **18+**
- Python **3.8+**
- API key for [OpenRouter](https://openrouter.ai/)

### Installation

```bash
# Install frontend dependencies
npm install

# Install TTS server dependencies
cd tts-server
pip install -r requirements.txt
```

### Environment Variables

Create a `.env` file in the root directory:

```env
VITE_OPENROUTER_API_KEY=your_api_key_here
# Or use Groq
VITE_GROQ_API_KEY=your_groq_key_here
```

### Running the Application

```bash
# Start the development server
npm run dev

# Start TTS server (optional, for enhanced voice)
npm run tts

# Build for production
npm run build
```

### Keyboard Shortcuts

- **Toggle Mode** — Press `Space` to toggle microphone on/off
- **Hold Mode** — Press and hold `Space` to talk, release to send
- Customize via the Settings gear icon

## Project Structure

```
jarvis/
├── public/
│   ├── image.png               # Logo/preview image
│   └── icons.svg               # UI icons
├── src/
│   ├── App.jsx                 # Main app with 3D blob
│   ├── JarvisHUD.jsx           # UI components
│   ├── geminiClient.js         # AI client
│   ├── tts.js                  # TTS utilities
│   ├── main.jsx               # React entry point
│   └── index.css              # Global styles
├── tts-server/
│   ├── server.py              # Python TTS server
│   └── index.js               # Node.js TTS alternative
├── dist/                      # Production build
├── package.json
├── vite.config.js
└── .env
```

## License

MIT

---

<p align="center">
  Built with ambition by <strong>Jarvis</strong>
</p>