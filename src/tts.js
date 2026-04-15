import { pipeline, fetchAudio } from '@xenova/transformers';

let tts = null;

export async function speak(text, voiceUrl = null) {
  try {
    if (!tts) {
      const { pipeline } = await import('@xenova/transformers');
      tts = await pipeline('text-to-speech', 'Xenova/kokoro');
    }
    
    const voice = voiceUrl || 'af_sarah';
    const output = await tts(text, { voice });
    
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const arrayBuffer = output.audio.data.buffer;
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
  return tts !== null;
}