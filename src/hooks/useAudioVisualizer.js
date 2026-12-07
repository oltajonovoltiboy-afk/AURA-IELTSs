import { useState, useRef, useCallback, useEffect } from 'react';

export function useAudioVisualizer() {
  const [audioLevel, setAudioLevel] = useState(0);
  const [frequencyBins, setFrequencyBins] = useState(new Array(24).fill(6));
  const [hasMicPermission, setHasMicPermission] = useState(null);
  const [isSimulatingMic, setIsSimulatingMic] = useState(false);

  const audioCtxRef = useRef(null);
  const analyserRef = useRef(null);
  const streamRef = useRef(null);
  const rafRef = useRef(null);

  const stopAudioStream = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setAudioLevel(0);
    setFrequencyBins(new Array(24).fill(6));
    setIsSimulatingMic(false);
  }, []);

  const startSimulatedAudio = useCallback(() => {
    setIsSimulatingMic(true);
    setHasMicPermission(false);
    let t = 0;
    const loop = () => {
      t += 0.14;
      const base = (Math.sin(t) * 0.5 + 0.5) * 0.45 + (Math.sin(t * 2.7) * 0.5 + 0.5) * 0.35;
      setAudioLevel(base);
      const bins = Array.from({ length: 24 }, (_, idx) => {
        const wave = Math.sin(t * 1.4 + idx * 0.45) * 0.5 + 0.5;
        return Math.max(8, Math.round(wave * base * 95));
      });
      setFrequencyBins(bins);
      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);
  }, []);

  const startAudioStream = useCallback(async () => {
    stopAudioStream();
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        startSimulatedAudio();
        return false;
      }
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      const audioCtx = new AudioContextClass();
      audioCtxRef.current = audioCtx;

      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 64;
      analyser.smoothingTimeConstant = 0.78;
      source.connect(analyser);
      analyserRef.current = analyser;
      setHasMicPermission(true);

      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      const tick = () => {
        if (!analyserRef.current) return;
        analyserRef.current.getByteFrequencyData(dataArray);
        let sum = 0;
        for (let i = 0; i < dataArray.length; i++) {
          sum += dataArray[i];
        }
        const avg = sum / dataArray.length / 255;
        setAudioLevel(Math.min(1, avg * 2.2));
        const bins = Array.from({ length: 24 }, (_, i) => {
          const val = dataArray[i % dataArray.length] || 0;
          return Math.max(6, Math.round((val / 255) * 100));
        });
        setFrequencyBins(bins);
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
      return true;
    } catch (err) {
      startSimulatedAudio();
      return false;
    }
  }, [stopAudioStream, startSimulatedAudio]);

  useEffect(() => {
    return () => stopAudioStream();
  }, [stopAudioStream]);

  return {
    audioLevel,
    frequencyBins,
    hasMicPermission,
    isSimulatingMic,
    startAudioStream,
    stopAudioStream,
  };
}
