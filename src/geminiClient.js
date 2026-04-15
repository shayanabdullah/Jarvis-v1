import { useEffect, useRef, useState, useCallback } from 'react';

const WS_URL = `ws://localhost:8080`;

export function useGeminiLive() {
  const [status, setStatus] = useState('disconnected');
  const [transcript, setTranscript] = useState('');
  const [reply, setReply] = useState('');
  const [isListening, setIsListening] = useState(false);
  const wsRef = useRef(null);
  const recognitionRef = useRef(null);

  const connect = useCallback(async () => {
    if (wsRef.current?.readyState === WebSocket.OPEN) return;

    setStatus('connecting');
    wsRef.current = new WebSocket(WS_URL);

    wsRef.current.onopen = () => {
      console.log('[Jarvis] Connected to server');
      setStatus('connected');
    };

    wsRef.current.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.type === 'reply') {
        setReply(msg.text);
      } else if (msg.type === 'status') {
        console.log('[Jarvis]', msg.message);
      } else if (msg.type === 'error') {
        console.error('[Jarvis]', msg.message);
      }
    };

    wsRef.current.onclose = () => {
      setStatus('disconnected');
    };
  }, []);

  const disconnect = useCallback(() => {
    wsRef.current?.close();
    wsRef.current = null;
    setStatus('disconnected');
  }, []);

  const startAudio = useCallback(async () => {
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
      console.log('[Jarvis] Waiting for WS...');
      setTimeout(startAudio, 500);
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      console.error('[Jarvis] Speech recognition not supported');
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    recognition.onstart = () => {
      console.log('[Jarvis] Speech recognition started');
      setIsListening(true);
    };

    recognition.onresult = (event) => {
      let finalTranscript = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal) {
          finalTranscript += result[0].transcript;
        }
      }
      if (finalTranscript) {
        console.log('[Jarvis] Recognized:', finalTranscript);
        setTranscript(finalTranscript);
        wsRef.current?.send(JSON.stringify({ type: 'text', text: finalTranscript }));
      }
    };

    recognition.onerror = (event) => {
      console.error('[Jarvis] Speech error:', event.error);
      setIsListening(false);
    };

    recognition.onend = () => {
      console.log('[Jarvis] Speech recognition ended');
      setIsListening(false);
      if (status === 'connected') {
        setTimeout(() => recognition.start(), 100);
      }
    };

    recognition.start();
    recognitionRef.current = recognition;
  }, [status]);

  const stopAudio = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      recognitionRef.current = null;
    }
    setIsListening(false);
  }, []);

  const clearHistory = useCallback(() => {
    wsRef.current?.send(JSON.stringify({ type: 'clear' }));
    setTranscript('');
    setReply('');
  }, []);

  const setSystemPrompt = useCallback((prompt) => {
    wsRef.current?.send(JSON.stringify({ type: 'setup', systemPrompt: prompt }));
  }, []);

  return { status, transcript, reply, isListening, connect, disconnect, startAudio, stopAudio, clearHistory, setSystemPrompt };
}