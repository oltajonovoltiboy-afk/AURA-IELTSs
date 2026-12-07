import React, { useState, useEffect, useMemo } from 'react';
import {
  Mic,
  MicOff,
  Sparkles,
  Sliders,
  Volume2,
  Send,
  ShieldCheck,
  Key,
  ChevronRight,
  Cpu,
  Radio,
} from 'lucide-react';
import NeuralRobotCanvas from './components/NeuralRobotCanvas';
import TelemetryHUD from './components/TelemetryHUD';
import CueCardDrawer from './components/CueCardDrawer';
import DiagnosticBento from './components/DiagnosticBento';
import { EXAM_STATES, useIeltsStateMachine } from './hooks/useIeltsStateMachine';
import { useAudioVisualizer } from './hooks/useAudioVisualizer';
import { useSpeechEngine } from './hooks/useSpeechEngine';
import {
  METHODOLOGIES,
  PART2_CUE_CARDS,
  FILLER_WORDS,
  ADVANCED_LEXICON,
  getInitialQuestion,
  evaluateSpeechResponse,
} from './services/aiService';

const SAMPLE_ANSWERS = {
  band7:
    "Well, actually I work as a software developer, and like, my daily schedule requires a lot of focus because I build web applications. Sometimes it is hard to concentrate when there are many messages, but I try to organize my tasks in the morning.",
  band85:
    "Currently, I work as a full-stack software engineer, and designing scalable web architectures undeniably demands sustained cognitive focus. While constant digital notifications can occasionally fragment my attention, I mitigate this by structuring my mornings around deep-work intervals, which has proven transformative for my productivity.",
};

export default function App() {
  const { examState, transitionTo, resetMachine } = useIeltsStateMachine(EXAM_STATES.LANDING);
  const {
    audioLevel,
    frequencyBins,
    isSimulatingMic,
    startAudioStream,
    stopAudioStream,
  } = useAudioVisualizer();

  // Calibration state
  const [targetBand, setTargetBand] = useState('8.0');
  const [scope, setScope] = useState('Full Mock Test');
  const [methodologyId, setMethodologyId] = useState('socratic_coach');
  const [weaknessFocus, setWeaknessFocus] = useState('Lexical Resource');
  const [apiKey, setApiKey] = useState('');
  const [showApiModal, setShowApiModal] = useState(false);

  // Exam room state
  const [isBooting, setIsBooting] = useState(true);
  const [currentQuestion, setCurrentQuestion] = useState('');
  const [manualInput, setManualInput] = useState('');
  const [turnStartTime, setTurnStartTime] = useState(null);
  const [diagnosticReport, setDiagnosticReport] = useState(null);

  // Part 2 Cue Card state
  const [cueCardIdx, setCueCardIdx] = useState(0);
  const [part2Phase, setPart2Phase] = useState('PREP');
  const [part2Seconds, setPart2Seconds] = useState(60);
  const [scratchpad, setScratchpad] = useState('');

  const {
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
  } = useSpeechEngine();

  useEffect(() => {
    const timer = setTimeout(() => setIsBooting(false), 1400);
    return () => clearTimeout(timer);
  }, []);

  // Combined live transcript
  const activeTranscript = useMemo(() => {
    const spoken = `${finalTranscript} ${interimTranscript}`.trim();
    return spoken || manualInput.trim();
  }, [finalTranscript, interimTranscript, manualInput]);

  // Real-time telemetry metrics
  const telemetry = useMemo(() => {
    const words = activeTranscript ? activeTranscript.split(/\s+/).filter(Boolean) : [];
    const elapsedMinutes = turnStartTime
      ? Math.max(0.15, (Date.now() - turnStartTime) / 60000)
      : 0.35;
    const wpm = words.length > 0 ? Math.round(words.length / elapsedMinutes) : 0;

    const lower = activeTranscript.toLowerCase();
    const fillerCount = FILLER_WORDS.reduce((acc, filler) => {
      const matches = lower.match(new RegExp(`\\b${filler.replace(' ', '\\s+')}\\b`, 'gi'));
      return acc + (matches ? matches.length : 0);
    }, 0);

    const advancedWords = ADVANCED_LEXICON.filter((w) => lower.includes(w));
    return { wpm, fillerCount, advancedWords };
  }, [activeTranscript, turnStartTime]);

  // Part 2 countdown timer
  useEffect(() => {
    if (scope !== 'Part 2 Cue Card') return;
    if (examState !== EXAM_STATES.PREP_TIMER && examState !== EXAM_STATES.LISTENING) return;

    const interval = setInterval(() => {
      setPart2Seconds((prev) => {
        if (prev <= 1) {
          if (part2Phase === 'PREP') {
            setPart2Phase('SPEAKING');
            transitionTo(EXAM_STATES.LISTENING);
            startAudioStream();
            startListening();
            setTurnStartTime(Date.now());
            return 120;
          } else {
            handleAnalyzeAnswer();
            return 0;
          }
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [scope, examState, part2Phase]);

  const enterExamRoom = async () => {
    stopAudioStream();
    resetTranscript();
    setManualInput('');
    setDiagnosticReport(null);

    const introQ = getInitialQuestion(scope, methodologyId);
    setCurrentQuestion(introQ);

    if (scope === 'Part 2 Cue Card') {
      setPart2Phase('PREP');
      setPart2Seconds(60);
      transitionTo(EXAM_STATES.SPEAKING);
      speak(introQ, () => {
        transitionTo(EXAM_STATES.PREP_TIMER);
      });
    } else {
      transitionTo(EXAM_STATES.SPEAKING);
      speak(introQ, () => {
        beginCandidateTurn();
      });
    }
  };

  const beginCandidateTurn = async () => {
    stopSpeaking();
    resetTranscript();
    setManualInput('');
    setTurnStartTime(Date.now());
    transitionTo(EXAM_STATES.LISTENING);
    await startAudioStream();
    startListening();
  };

  const handleAnalyzeAnswer = async () => {
    stopListening();
    stopAudioStream();
    const submission = activeTranscript || SAMPLE_ANSWERS.band7;
    if (!activeTranscript) {
      setManualInput(submission);
    }

    transitionTo(EXAM_STATES.ANALYZING);
    const result = await evaluateSpeechResponse({
      apiKey,
      transcript: submission,
      targetBand,
      scope,
      methodologyId,
      weaknessFocus,
      wpm: telemetry.wpm || 132,
    });
    setDiagnosticReport(result);
    transitionTo(EXAM_STATES.DIAGNOSTIC_REPORT);
  };

  const handleNextQuestion = () => {
    const nextQ =
      diagnosticReport?.nextQuestion ||
      'Could you elaborate on how this trend might evolve over the coming years?';
    setCurrentQuestion(nextQ);
    setDiagnosticReport(null);
    resetTranscript();
    setManualInput('');

    if (scope === 'Part 2 Cue Card') {
      setCueCardIdx((i) => (i + 1) % PART2_CUE_CARDS.length);
      setPart2Phase('PREP');
      setPart2Seconds(60);
    }

    transitionTo(EXAM_STATES.SPEAKING);
    speak(nextQ, () => {
      if (scope === 'Part 2 Cue Card') {
        transitionTo(EXAM_STATES.PREP_TIMER);
      } else {
        beginCandidateTurn();
      }
    });
  };

  const robotVisualMode = useMemo(() => {
    if (isBooting && examState === EXAM_STATES.LANDING) return 'BOOTING';
    if (isSpeaking || examState === EXAM_STATES.SPEAKING) return 'SPEAKING';
    if (isListening || examState === EXAM_STATES.LISTENING || examState === EXAM_STATES.MIC_CHECK)
      return 'LISTENING';
    if (examState === EXAM_STATES.ANALYZING) return 'ANALYZING';
    return 'IDLE';
  }, [isBooting, examState, isSpeaking, isListening]);

  const effectiveAudioLevel = isSpeaking ? syntheticPulse : audioLevel;

  return (
    <div className="min-h-screen bg-[#050507] text-slate-100 relative overflow-hidden flex flex-col">
      {/* Ambient Animated Mesh Gradients */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 -left-40 w-[520px] h-[520px] rounded-full bg-cyan-500/10 blur-[130px] animate-pulse-slow" />
        <div className="absolute top-1/3 -right-40 w-[520px] h-[520px] rounded-full bg-violet-600/10 blur-[140px] animate-pulse-slow" />
      </div>

      {/* Top Glass Header */}
      <header className="relative z-20 border-b border-white/[0.08] bg-[#050507]/75 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <button
            onClick={() => {
              stopSpeaking();
              stopListening();
              stopAudioStream();
              resetMachine();
            }}
            className="flex items-center gap-3 text-left group"
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-400/20 to-violet-500/20 border border-cyan-400/40 flex items-center justify-center">
              <Cpu className="w-4 h-4 text-cyan-300" />
            </div>
            <div>
              <div className="text-sm font-bold tracking-wide text-white flex items-center gap-2">
                AURA IELTS
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-400/30">
                  NEURAL v2.6
                </span>
              </div>
              <div className="text-[11px] font-mono text-slate-400">
                Methodology-Driven Speaking Examiner
              </div>
            </div>
          </button>

          <div className="flex items-center gap-2.5">
            {examState !== EXAM_STATES.LANDING && (
              <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/[0.04] border border-white/10 text-xs font-mono text-slate-300">
                <span>Band {targetBand}</span>
                <span className="text-slate-600">|</span>
                <span className="text-cyan-300">{scope}</span>
              </div>
            )}

            <button
              onClick={() => setShowApiModal(true)}
              className="px-3 py-1.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-xs font-mono text-slate-300 flex items-center gap-1.5 transition"
            >
              <Key className="w-3.5 h-3.5 text-cyan-400" />
              {apiKey ? 'API Linked' : 'Demo Engine'}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Stage */}
      <main className="relative z-10 flex-1 flex flex-col justify-center px-4 sm:px-6 py-8 max-w-6xl mx-auto w-full">
        {/* STATE 1: LANDING HERO */}
        {examState === EXAM_STATES.LANDING && (
          <div className="flex flex-col items-center text-center max-w-3xl mx-auto space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full glass-panel text-xs font-mono text-cyan-300">
              <Radio className="w-3.5 h-3.5 animate-pulse" />
              NEURAL ACOUSTIC ENGINE ONLINE • BAND 6.5 TO 9.0 CALIBRATED
            </div>

            <NeuralRobotCanvas
              mode={robotVisualMode}
              audioLevel={effectiveAudioLevel}
              size={280}
            />

            <div className="space-y-3">
              <h1 className="text-4xl sm:text-6xl font-bold tracking-tight text-white">
                Master IELTS Speaking with an{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 via-sky-400 to-violet-400">
                  Adaptive Neural Examiner
                </span>
              </h1>
              <p className="text-slate-400 text-base sm:text-lg max-w-2xl mx-auto leading-relaxed">
                Experience authentic British Council/IDP pressure, real-time WPM & lexical telemetry,
                and instant Band 9.0 structural upgrades powered by a reactive AI examiner.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
              <button
                onClick={() => transitionTo(EXAM_STATES.CALIBRATION)}
                className="px-7 py-3.5 rounded-2xl bg-gradient-to-r from-cyan-400 to-violet-500 text-slate-950 font-semibold text-sm sm:text-base flex items-center gap-2 shadow-[0_0_35px_rgba(34,211,238,0.35)] hover:opacity-95 transition"
              >
                Initialize Calibration <ChevronRight className="w-4 h-4" />
              </button>

              <button
                onClick={() => {
                  setMethodologyId('strict_official');
                  enterExamRoom();
                }}
                className="px-6 py-3.5 rounded-2xl glass-panel hover:bg-white/[0.06] text-slate-200 font-medium text-sm sm:text-base transition"
              >
                Instant Mock Session
              </button>
            </div>
          </div>
        )}

        {/* STATE 2: 3-STEP CALIBRATION WIZARD */}
        {examState === EXAM_STATES.CALIBRATION && (
          <div className="max-w-4xl mx-auto w-full space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-mono uppercase tracking-widest text-cyan-400">
                  Step 01 / 02 • Protocol Calibration
                </span>
                <h2 className="text-2xl sm:text-3xl font-bold text-white mt-1">
                  Configure Your Examination Parameters
                </h2>
              </div>
              <Sliders className="w-6 h-6 text-slate-500" />
            </div>

            {/* Target Band & Scope */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="glass-panel rounded-3xl p-5 space-y-3">
                <label className="text-xs font-mono uppercase text-slate-400">
                  Target Band Score
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {['6.5', '7.5', '8.0', '8.5+'].map((band) => (
                    <button
                      key={band}
                      onClick={() => setTargetBand(band)}
                      className={`py-2.5 rounded-xl font-mono text-sm font-semibold border transition ${
                        targetBand === band
                          ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200 shadow-[0_0_20px_rgba(34,211,238,0.2)]'
                          : 'bg-white/[0.03] border-white/10 text-slate-400 hover:text-white'
                      }`}
                    >
                      {band}
                    </button>
                  ))}
                </div>
              </div>

              <div className="glass-panel rounded-3xl p-5 space-y-3">
                <label className="text-xs font-mono uppercase text-slate-400">
                  Exam Scope
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {['Full Mock Test', 'Part 1', 'Part 2 Cue Card', 'Part 3 Deep Discussion'].map(
                    (item) => (
                      <button
                        key={item}
                        onClick={() => setScope(item)}
                        className={`py-2.5 px-3 rounded-xl text-xs font-medium border transition ${
                          scope === item
                            ? 'bg-violet-500/20 border-violet-400 text-violet-200 shadow-[0_0_20px_rgba(139,92,246,0.2)]'
                            : 'bg-white/[0.03] border-white/10 text-slate-400 hover:text-white'
                        }`}
                      >
                        {item}
                      </button>
                    )
                  )}
                </div>
              </div>
            </div>

            {/* 4 Methodology Cards */}
            <div className="space-y-3">
              <label className="text-xs font-mono uppercase text-slate-400">
                Select AI Examiner Methodology
              </label>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {METHODOLOGIES.map((m) => {
                  const selected = methodologyId === m.id;
                  return (
                    <button
                      key={m.id}
                      onClick={() => setMethodologyId(m.id)}
                      className={`glass-panel glass-card-hover rounded-3xl p-5 text-left border transition ${
                        selected
                          ? 'border-cyan-400/70 bg-cyan-500/[0.07] shadow-[0_0_30px_-10px_rgba(34,211,238,0.35)]'
                          : 'border-white/[0.08]'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-base font-semibold text-white">{m.title}</span>
                        <span className="text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-white/10 text-cyan-300">
                          {m.badge}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-slate-400 mt-2 leading-relaxed">
                        {m.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {methodologyId === 'weakness_drill' && (
              <div className="glass-panel rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 border border-amber-400/30">
                <span className="text-xs font-mono text-amber-300">
                  SELECT TARGET WEAKNESS CRITERION:
                </span>
                <div className="flex flex-wrap gap-2">
                  {['Fluency', 'Lexical Resource', 'Grammar', 'Pronunciation'].map((crit) => (
                    <button
                      key={crit}
                      onClick={() => setWeaknessFocus(crit)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-mono border transition ${
                        weaknessFocus === crit
                          ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                          : 'bg-white/5 border-white/10 text-slate-400'
                      }`}
                    >
                      {crit}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="flex justify-end pt-2">
              <button
                onClick={() => {
                  transitionTo(EXAM_STATES.MIC_CHECK);
                  startAudioStream();
                }}
                className="px-6 py-3 rounded-2xl bg-gradient-to-r from-cyan-400 to-violet-500 text-slate-950 font-semibold text-sm flex items-center gap-2 transition hover:opacity-95"
              >
                Proceed to Acoustic Mic Check <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STATE 3: LIVE MIC & VOICE CHECK */}
        {examState === EXAM_STATES.MIC_CHECK && (
          <div className="max-w-xl mx-auto w-full glass-panel rounded-3xl p-7 text-center space-y-6">
            <div>
              <span className="text-xs font-mono uppercase tracking-widest text-cyan-400">
                Step 02 / 02 • Web Audio Calibration
              </span>
              <h2 className="text-2xl font-bold text-white mt-1">Acoustic Signal Check</h2>
              <p className="text-xs sm:text-sm text-slate-400 mt-1">
                Speak a quick test phrase (“Good evening, I am ready to begin my IELTS test”) to
                verify live waveform capture.
              </p>
            </div>

            {/* Live Frequency Equalizer */}
            <div className="h-24 flex items-center justify-center gap-1.5 px-4 bg-white/[0.02] rounded-2xl border border-white/10">
              {frequencyBins.map((val, idx) => (
                <div
                  key={idx}
                  className="w-2 rounded-full bg-gradient-to-t from-cyan-400 to-violet-500 transition-all duration-75"
                  style={{ height: `${Math.max(10, val)}%` }}
                />
              ))}
            </div>

            <div className="flex items-center justify-center gap-2 text-xs font-mono text-slate-400">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              {isSimulatingMic
                ? 'Microphone permission blocked/unavailable — Acoustic Simulation Mode Active'
                : 'Live Web Audio AnalyserNode Active'}
            </div>

            <div className="flex items-center justify-center gap-3">
              <button
                onClick={() => {
                  stopAudioStream();
                  transitionTo(EXAM_STATES.CALIBRATION);
                }}
                className="px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-xs font-medium text-slate-300"
              >
                Back
              </button>
              <button
                onClick={enterExamRoom}
                className="px-6 py-3 rounded-2xl bg-gradient-to-r from-cyan-400 to-violet-500 text-slate-950 font-semibold text-sm flex items-center gap-2 shadow-[0_0_25px_rgba(34,211,238,0.3)]"
              >
                Enter Exam Room <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STATES 4-7: LIVE SPEAKING ROOM */}
        {(examState === EXAM_STATES.SPEAKING ||
          examState === EXAM_STATES.PREP_TIMER ||
          examState === EXAM_STATES.LISTENING ||
          examState === EXAM_STATES.ANALYZING) && (
          <div className="w-full space-y-5">
            {/* Telemetry HUD */}
            <TelemetryHUD
              wpm={telemetry.wpm}
              fillerCount={telemetry.fillerCount}
              advancedWords={telemetry.advancedWords}
            />

            {/* Part 2 Cue Card Drawer */}
            {scope === 'Part 2 Cue Card' && (
              <CueCardDrawer
                cueCard={PART2_CUE_CARDS[cueCardIdx]}
                phase={part2Phase}
                secondsLeft={part2Seconds}
                scratchpad={scratchpad}
                onScratchpadChange={setScratchpad}
                onSkipPrep={() => {
                  setPart2Phase('SPEAKING');
                  setPart2Seconds(120);
                  beginCandidateTurn();
                }}
              />
            )}

            {/* Central Reactive Neural Robot Stage */}
            <div className="glass-panel rounded-3xl p-6 sm:p-8 max-w-3xl mx-auto text-center space-y-5 relative">
              <div className="flex items-center justify-between text-xs font-mono">
                <span
                  className={`px-3 py-1 rounded-full border ${
                    examState === EXAM_STATES.SPEAKING
                      ? 'border-cyan-400/40 bg-cyan-500/10 text-cyan-300'
                      : examState === EXAM_STATES.LISTENING
                      ? 'border-emerald-400/40 bg-emerald-500/10 text-emerald-300'
                      : examState === EXAM_STATES.ANALYZING
                      ? 'border-amber-400/40 bg-amber-500/10 text-amber-300'
                      : 'border-violet-400/40 bg-violet-500/10 text-violet-300'
                  }`}
                >
                  STATUS: {examState}
                </span>

                <div className="flex items-center gap-2">
                  <span className="text-slate-400">Voice Speed:</span>
                  {[0.9, 1.0, 1.15].map((r) => (
                    <button
                      key={r}
                      onClick={() => setSpeechRate(r)}
                      className={`px-2 py-0.5 rounded text-[11px] border ${
                        speechRate === r
                          ? 'border-cyan-400 text-cyan-300 bg-cyan-500/10'
                          : 'border-white/10 text-slate-400'
                      }`}
                    >
                      {r}x
                    </button>
                  ))}
                </div>
              </div>

              <NeuralRobotCanvas
                mode={robotVisualMode}
                audioLevel={effectiveAudioLevel}
                size={230}
              />

              {/* Examiner Live Subtitles */}
              <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-4 text-left">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[11px] font-mono uppercase text-cyan-400">
                    AURA Examiner Prompt
                  </span>
                  <button
                    onClick={() => speak(currentQuestion)}
                    className="text-xs font-mono text-slate-400 hover:text-cyan-300 flex items-center gap-1"
                  >
                    <Volume2 className="w-3.5 h-3.5" /> Replay
                  </button>
                </div>
                <p className="text-sm sm:text-base text-white leading-relaxed">{currentQuestion}</p>
              </div>

              {/* Candidate Live Transcript & Hybrid Input */}
              <div className="bg-white/[0.02] border border-white/10 rounded-2xl p-4 text-left space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-mono uppercase text-emerald-400 flex items-center gap-1.5">
                    {isListening ? (
                      <>
                        <Mic className="w-3.5 h-3.5 animate-pulse" /> Live Candidate Transcript
                      </>
                    ) : (
                      <>
                        <MicOff className="w-3.5 h-3.5 text-slate-400" /> Candidate Response Buffer
                      </>
                    )}
                  </span>

                  {/* Quick-Test Demo Simulation Pills */}
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => {
                        setFinalTranscript(SAMPLE_ANSWERS.band7);
                        setTurnStartTime(Date.now() - 22000);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-mono text-slate-300"
                    >
                      Simulate Band 7.0
                    </button>
                    <button
                      onClick={() => {
                        setFinalTranscript(SAMPLE_ANSWERS.band85);
                        setTurnStartTime(Date.now() - 24000);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-violet-500/15 hover:bg-violet-500/25 border border-violet-400/30 text-[11px] font-mono text-violet-200"
                    >
                      Simulate C1/C2
                    </button>
                  </div>
                </div>

                <textarea
                  value={activeTranscript}
                  onChange={(e) => {
                    setFinalTranscript('');
                    setManualInput(e.target.value);
                    if (!turnStartTime) setTurnStartTime(Date.now() - 15000);
                  }}
                  placeholder="Speak into your microphone or type your response here..."
                  rows={3}
                  className="w-full bg-transparent text-sm text-slate-100 placeholder-slate-500 focus:outline-none resize-none"
                />

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10">
                  <div className="flex items-center gap-2">
                    {isListening ? (
                      <button
                        onClick={() => {
                          stopListening();
                          stopAudioStream();
                        }}
                        className="px-3.5 py-2 rounded-xl bg-rose-500/20 border border-rose-400/40 text-rose-200 text-xs font-medium flex items-center gap-1.5"
                      >
                        <MicOff className="w-3.5 h-3.5" /> Pause Mic
                      </button>
                    ) : (
                      <button
                        onClick={beginCandidateTurn}
                        className="px-3.5 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-xs font-medium flex items-center gap-1.5"
                      >
                        <Mic className="w-3.5 h-3.5" /> Resume Mic
                      </button>
                    )}
                  </div>

                  <button
                    onClick={handleAnalyzeAnswer}
                    disabled={examState === EXAM_STATES.ANALYZING}
                    className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-400 to-violet-500 text-slate-950 font-semibold text-xs sm:text-sm flex items-center gap-2 shadow-[0_0_25px_rgba(34,211,238,0.25)] disabled:opacity-50"
                  >
                    <Sparkles className="w-4 h-4" />
                    {examState === EXAM_STATES.ANALYZING
                      ? 'Running Neural Evaluation...'
                      : 'Submit & Evaluate Turn'}
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STATE 8: POST-RESPONSE DIAGNOSTIC BENTO */}
        {examState === EXAM_STATES.DIAGNOSTIC_REPORT && (
          <DiagnosticBento
            report={diagnosticReport}
            userTranscript={activeTranscript}
            targetBand={targetBand}
            onPlayUpgrade={(text) => speak(text)}
            onNextTurn={handleNextQuestion}
            onRestart={() => transitionTo(EXAM_STATES.CALIBRATION)}
          />
        )}
      </main>

      {/* Optional API Key Modal */}
      {showApiModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
          <div className="glass-panel rounded-3xl p-6 max-w-md w-full space-y-4 border border-white/15">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Key className="w-4 h-4 text-cyan-400" />
              Connect Live LLM Engine (Optional)
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              AURA works out of the box in Offline Neural Demo Mode. To connect live generative
              evaluation, paste a Gemini (<code className="text-cyan-300">AIza...</code>) or
              OpenAI (<code className="text-cyan-300">sk-...</code>) API key below (stored in
              memory only).
            </p>
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="AIza... or sk-..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/15 text-sm text-white font-mono focus:outline-none focus:border-cyan-400"
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setShowApiModal(false)}
                className="px-4 py-2 rounded-xl bg-cyan-500 text-slate-950 font-semibold text-xs"
              >
                Save & Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
