#!/usr/bin/env node
import { spawn, execSync } from 'child_process';
import { createServer } from 'http';
import { readFileSync, writeFileSync, existsSync, readdirSync, unlinkSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { mkdtempSync, rmSync } from 'fs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PORT = process.env.TTS_PORT || 8001;
const VOICE_DIR = join(__dirname, '..', 'voice');

function getVoiceFiles() {
  if (!existsSync(VOICE_DIR)) return [];
  return readdirSync(VOICE_DIR).filter(f => f.endsWith('.wav') || f.endsWith('.mp3'));
}

async function generateSpeech(text, voiceFile = 'jarvis.wav') {
  const voicePath = join(VOICE_DIR, voiceFile);
  if (!existsSync(voicePath)) {
    throw new Error('Voice file not found');
  }
  
  const tmpDir = mkdtempSync(join(__dirname, 'tmp'));
  const outputPath = join(tmpDir, 'output.wav');
  
  return new Promise((resolve, reject) => {
    const args = [
      'pocket-tts', 'generate',
      '--voice', voicePath,
      '--text', text,
      '--output', outputPath
    ];
    
    console.log('[TTS] Running:', args.join(' '));
    
    const proc = spawn('npx', args, { shell: true });
    
    proc.stderr.on('data', d => console.log('[TTS]', d.toString().slice(0, 200)));
    
    proc.on('close', (code) => {
      if (code === 0 && existsSync(outputPath)) {
        const audio = readFileSync(outputPath);
        rmSync(tmpDir, { recursive: true });
        resolve(audio);
      } else {
        rmSync(tmpDir, { recursive: true });
        reject(new Error('Generation failed'));
      }
    });
    
    proc.on('error', reject);
  });
}

const server = createServer(async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  
  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const url = req.url.split('?')[0];

  if (url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ status: 'ok', voices: getVoiceFiles() }));
    return;
  }

  if (url === '/voices') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ voices: getVoiceFiles() }));
    return;
  }

  if (url === '/tts' && req.method === 'POST') {
    let body = '';
    req.on('data', c => body += c);
    req.on('end', async () => {
      try {
        const { text, voice } = JSON.parse(body);
        console.log('[TTS] Generating:', text.substring(0, 50));
        const audio = await generateSpeech(text, voice || 'jarvis.wav');
        res.writeHead(200, { 'Content-Type': 'audio/wav', 'Content-Length': audio.length });
        res.end(audio);
      } catch (e) {
        console.error('[TTS] Error:', e.message);
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: e.message }));
      }
    });
    return;
  }

  res.writeHead(404);
  res.end('Not found');
});

server.listen(PORT, () => {
  console.log(`[TTS] Server running on http://localhost:${PORT}`);
  console.log('[TTS] Voices available:', getVoiceFiles());
  console.log('[TTS] Place voice files in:', VOICE_DIR);
});