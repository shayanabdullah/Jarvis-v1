import { WebSocketServer, WebSocket } from 'ws';
import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const envPath = join(__dirname, '..', '.env');
try {
  const env = readFileSync(envPath, 'utf-8').split('\n');
  env.forEach(line => {
    const [k, ...v] = line.split('=');
    if (k && v) process.env[k.trim()] = v.join('=').trim();
  });
} catch {}

const GEMINI_KEY = process.env.VITE_GEMINI_LIVE_API_KEY;
const PORT = 8080;
const MODEL = 'gemini-2.0-flash-live-preview';

const wss = new WebSocketServer({ port: PORT });
console.log(`[Live] ws://localhost:${PORT}`);

let geminiWs = null;

function connectGemini(systemPrompt = '') {
  if (geminiWs) geminiWs.close();
  
  const url = `wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent?key=${GEMINI_KEY}`;
  geminiWs = new WebSocket(url);

  geminiWs.on('open', () => {
    console.log('[Live] Connected to Gemini');
    geminiWs.send(JSON.stringify({
      setup: {
        model: `models/${MODEL}`,
        responseModalities: ['TEXT', 'AUDIO'],
        systemInstruction: { parts: [{ text: systemPrompt || 'You are Jarvis, Tony Starks AI. Address user as Sir. Be concise, formal, helpful.' }] }
      }
    }));
  });

  geminiWs.on('message', data => {
    wss.clients.forEach(c => {
      if (c.readyState === WebSocket.OPEN) c.send(data.toString());
    });
  });

  geminiWs.on('close', () => { geminiWs = null; console.log('[Live] Disconnected'); });
}

wss.on('connection', ws => {
  console.log('[Live] Client connected');
  
  ws.on('message', msg => {
    try {
      const m = JSON.parse(msg);
      if (!geminiWs || geminiWs.readyState !== WebSocket.OPEN) {
        connectGemini(m.systemPrompt);
      }
      if (m.type === 'audio') {
        geminiWs?.send(JSON.stringify({ realtimeInput: { audio: { data: m.data, mimeType: 'audio/pcm' } } }));
      } else if (m.type === 'text') {
        geminiWs?.send(JSON.stringify({ realtimeInput: { text: m.text } }));
      }
    } catch (e) { console.log('[Live] Error:', e.message); }
  });

  ws.on('close', () => { console.log('[Live] Client closed'); });
});

console.log('[Live] Gemini Live server running');
setInterval(() => {}, 1000);