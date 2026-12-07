import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, RotateCcw, Sparkles, Volume2 } from 'lucide-react';

function ScoreRing({ label, score, colorClass }) {
  const pct = ((score || 6.5) / 9) * 100;
  const radius = 30;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (pct / 100) * circumference;

  return (
    <div className="glass-panel rounded-2xl p-4 flex flex-col items-center justify-center text-center">
      <div className="relative w-20 h-20 flex items-center justify-center">
        <svg className="w-20 h-20 -rotate-90" viewBox="0 0 76 76">
          <circle
            cx="38"
            cy="38"
            r={radius}
            stroke="rgba(255,255,255,0.08)"
            strokeWidth="6"
            fill="transparent"
          />
          <circle
            cx="38"
            cy="38"
            r={radius}
            stroke="currentColor"
            strokeWidth="6"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            className={`${colorClass} transition-all duration-1000`}
            fill="transparent"
          />
        </svg>
        <span className="absolute text-lg font-mono font-bold text-white">
          {Number(score || 7).toFixed(1)}
        </span>
      </div>
      <span className="mt-2 text-xs font-medium text-slate-300">{label}</span>
    </div>
  );
}

export default function DiagnosticBento({
  report,
  userTranscript,
  targetBand,
  onPlayUpgrade,
  onNextTurn,
  onRestart,
}) {
  const [selectedDiffIdx, setSelectedDiffIdx] = useState(0);

  if (!report) return null;
  const { bandScores, upgradedAnswer, diffHighlights = [], microDrill, nextQuestion } = report;

  return (
    <div className="w-full max-w-5xl mx-auto space-y-5 animate-fadeIn">
      {/* Top Banner */}
      <div className="glass-panel rounded-3xl p-6 flex flex-wrap items-center justify-between gap-4 border border-cyan-500/20">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-400/30 text-cyan-300 text-xs font-mono">
            <Sparkles className="w-3.5 h-3.5" />
            NEURAL DIAGNOSTIC COMPLETE • TARGET BAND {targetBand}
          </div>
          <h2 className="text-2xl font-bold text-white mt-2">
            Estimated Turn Band:{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-violet-400 font-mono">
              {Number(bandScores?.overall || 7.0).toFixed(1)}
            </span>
          </h2>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={onRestart}
            className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 text-sm font-medium flex items-center gap-2 transition"
          >
            <RotateCcw className="w-4 h-4" /> Recalibrate
          </button>
          <button
            onClick={onNextTurn}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-violet-600 hover:opacity-95 text-white text-sm font-semibold flex items-center gap-2 shadow-[0_0_25px_rgba(34,211,238,0.3)] transition"
          >
            Next Examiner Question <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 4-Criteria Rings */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <ScoreRing label="Fluency & Coherence" score={bandScores?.fluency} colorClass="text-cyan-400" />
        <ScoreRing label="Lexical Resource" score={bandScores?.lexical} colorClass="text-violet-400" />
        <ScoreRing label="Grammatical Range" score={bandScores?.grammar} colorClass="text-emerald-400" />
        <ScoreRing label="Pronunciation & Pace" score={bandScores?.pronunciation} colorClass="text-amber-400" />
      </div>

      {/* Side-by-Side Diff View */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="glass-panel rounded-3xl p-5">
          <div className="text-xs font-mono uppercase tracking-wider text-amber-400 mb-2">
            Your Spoken Response
          </div>
          <p className="text-sm leading-relaxed text-slate-300 bg-white/[0.02] p-4 rounded-2xl border border-white/5">
            “{userTranscript || 'No transcript recorded.'}”
          </p>

          <div className="mt-4">
            <div className="text-xs font-mono uppercase tracking-wider text-slate-400 mb-2">
              Linguistic Upgrade Inspector
            </div>
            <div className="flex flex-wrap gap-2">
              {diffHighlights.map((item, idx) => (
                <button
                  key={idx}
                  onClick={() => setSelectedDiffIdx(idx)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-mono transition border ${
                    selectedDiffIdx === idx
                      ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200'
                      : 'bg-white/5 border-white/10 text-slate-400 hover:text-white'
                  }`}
                >
                  Fix #{idx + 1}
                </button>
              ))}
            </div>
            {diffHighlights[selectedDiffIdx] && (
              <div className="mt-3 p-3.5 rounded-2xl bg-white/[0.03] border border-white/10 text-xs space-y-1.5">
                <div className="text-amber-300/90 line-through">
                  {diffHighlights[selectedDiffIdx].original}
                </div>
                <div className="text-emerald-300 font-medium flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  {diffHighlights[selectedDiffIdx].upgraded}
                </div>
                <div className="text-slate-400 pt-1">
                  {diffHighlights[selectedDiffIdx].reason}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="glass-panel rounded-3xl p-5 flex flex-col justify-between border border-emerald-500/20">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-mono uppercase tracking-wider text-emerald-400">
                Band 8.5+ / 9.0 Neural Upgrade
              </span>
              <button
                onClick={() => onPlayUpgrade(upgradedAnswer)}
                className="px-3 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/30 text-emerald-300 text-xs font-mono flex items-center gap-1.5 transition"
              >
                <Volume2 className="w-3.5 h-3.5" /> Shadow Audio
              </button>
            </div>
            <p className="text-sm leading-relaxed text-emerald-50 bg-emerald-500/[0.05] p-4 rounded-2xl border border-emerald-500/20">
              “{upgradedAnswer}”
            </p>
          </div>

          <div className="mt-4 space-y-3">
            <div className="p-3.5 rounded-2xl bg-violet-500/10 border border-violet-400/25">
              <div className="text-[11px] font-mono uppercase text-violet-300">
                Targeted Micro-Drill
              </div>
              <p className="text-xs text-slate-200 mt-1">{microDrill}</p>
            </div>

            <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/10">
              <div className="text-[11px] font-mono uppercase text-cyan-300">
                Queued Context-Aware Follow-Up
              </div>
              <p className="text-xs text-slate-300 mt-1 italic">“{nextQuestion}”</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
