const BACKEND_URL = 'https://jarvis-backend-admh.onrender.com';

export async function speak(text, voiceUrl = null) {
  try {
    const response = await fetch(`${BACKEND_URL}/tts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, voice: voiceUrl || 'af_sarah' })
    });

    if (!response.ok) throw new Error('TTS request failed');

    const arrayBuffer = await response.arrayBuffer();
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);

    const source = audioContext.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(audioContext.destination);
    source.start();

    return true;
  } catch (e) {
    console.error('TTS error:', e);
    return false;
  }
}

export function isReady() {
  return true;
}