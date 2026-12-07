import { useState, useRef, useCallback, useEffect } from 'react';

export function useSpeechEngine({ onFinalTranscript } = {}) {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [finalTranscript, setFinalTranscript] = useState('');
  const [speechRate, setSpeechRate] = useState(1.0);
  const [syntheticPulse, setSyntheticPulse] = useState(0);

  const recognitionRef = useRef(null);
  const pulseTimerRef = useRef(null);

  const stopSpeaking = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    if (pulseTimerRef.current) {
      clearInterval(pulseTimerRef.current);
      pulseTimerRef.current = null;
    }
    setIsSpeaking(false);
    setSyntheticPulse(0);
  }, []);

  const speak = useCallback(
    (text, onEndCallback) => {
      stopSpeaking();
      if (!text) {
        onEndCallback?.();
        return;
      }

      setIsSpeaking(true);
      let phase = 0;
      pulseTimerRef.current = setInterval(() => {
        phase += 0.35;
        setSyntheticPulse(0.35 + Math.abs(Math.sin(phase)) * 0.65);
      }, 65);

      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        const utterance = new SpeechSynthesisUtterance(text);
        const voices = window.speechSynthesis.getVoices();
        const preferred =
          voices.find((v) => v.lang.includes('en-GB') && v.name.includes('Natural')) ||
          voices.find((v) => v.lang.includes('en-GB')) ||
          voices.find((v) => v.lang.includes('en-US')) ||
          voices[0];

        if (preferred) utterance.voice = preferred;
        utterance.rate = speechRate;
        utterance.pitch = 0.96;

        utterance.onend = () => {
          stopSpeaking();
          onEndCallback?.();
        };
        utterance.onerror = () => {
          stopSpeaking();
          onEndCallback?.();
        };

        window.speechSynthesis.speak(utterance);
      } else {
        const estimatedMs = Math.min(6500, Math.max(2000, text.length * 48));
        setTimeout(() => {
          stopSpeaking();
          onEndCallback?.();
        }, estimatedMs);
      }
    },
    [speechRate, stopSpeaking]
  );

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (_) {}
      recognitionRef.current = null;
    }
    setIsListening(false);
  }, []);

  const startListening = useCallback(() => {
    setInterimTranscript('');
    const SpeechRecognitionAPI =
      typeof window !== 'undefined' &&
      (window.SpeechRecognition || window.webkitSpeechRecognition);

    if (!SpeechRecognitionAPI) {
      setIsListening(true);
      return false;
    }

    try {
      const recognition = new SpeechRecognitionAPI();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'en-US';

      recognition.onstart = () => setIsListening(true);
      recognition.onresult = (event) => {
        let interim = '';
        let finalChunk = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const piece = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalChunk += piece + ' ';
          } else {
            interim += piece;
          }
        }
        if (finalChunk) {
          setFinalTranscript((prev) => {
            const updated = (prev + ' ' + finalChunk).trim();
            onFinalTranscript?.(updated);
            return updated;
          });
        }
        setInterimTranscript(interim);
      };

      recognition.onerror = () => {
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
      recognition.start();
      return true;
    } catch (_) {
      setIsListening(true);
      return false;
    }
  }, [onFinalTranscript]);

  const resetTranscript = useCallback(() => {
    setFinalTranscript('');
    setInterimTranscript('');
  }, []);

  useEffect(() => {
    return () => {
      stopSpeaking();
      stopListening();
    };
  }, [stopSpeaking, stopListening]);

  return {
    isSpeaking,
    isListening,
    interimTranscript,
    finalTranscript,
    setFinalTranscript,
    speechRate,
    setSpeechRate,
    syntheticPulse,
    speak,
    stopSpeaking,
    startListening,
    stopListening,
    resetTranscript,
  };
}
