import React from 'react';
import { Activity, AlertTriangle, Sparkles } from 'lucide-react';

export default function TelemetryHUD({ wpm, fillerCount, advancedWords }) {
  const paceStatus =
    wpm === 0
      ? { label: 'Standby', color: 'text-slate-400' }
      : wpm < 105
      ? { label: 'Too Slow', color: 'text-amber-400' }
      : wpm > 175
      ? { label: 'Rushing', color: 'text-rose-400' }
      : { label: 'Optimal C1', color: 'text-emerald-400' };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 w-full max-w-3xl mx-auto">
      {/* Speaking Pace */}
      <div className="glass-panel rounded-2xl px-4 py-3 flex items-center justify-between">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <Activity className="w-3.5 h-3.5 text-cyan-400" />
            Speaking Pace
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-xl font-mono font-semibold text-white">{wpm}</span>
            <span className="text-xs text-slate-400">WPM</span>
            <span className={`text-[11px] font-mono ${paceStatus.color}`}>• {paceStatus.label}</span>
          </div>
        </div>
        <div className="w-12 h-2 rounded-full bg-white/10 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-cyan-400 to-violet-500 transition-all duration-300"
            style={{ width: `${Math.min(100, (wpm / 190) * 100)}%` }}
          />
        </div>
      </div>

      {/* Filler Word Counter */}
      <div className="glass-panel rounded-2xl px-4 py-3 flex items-center justify-between">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
            Filler Detector
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-xl font-mono font-semibold text-white">{fillerCount}</span>
            <span className="text-xs text-slate-400">
              {fillerCount === 0 ? 'Clean delivery' : 'um / like / uh'}
            </span>
          </div>
        </div>
        <span
          className={`px-2 py-0.5 rounded-full text-[10px] font-mono border ${
            fillerCount === 0
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
              : 'border-amber-500/30 bg-amber-500/10 text-amber-300'
          }`}
        >
          {fillerCount === 0 ? 'ZERO' : 'WATCH'}
        </span>
      </div>

      {/* Vocabulary Heat Indicator */}
      <div className="glass-panel rounded-2xl px-4 py-3 flex items-center justify-between">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-violet-400" />
            C1/C2 Lexicon Heat
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-xl font-mono font-semibold text-white">
              {advancedWords.length}
            </span>
            <span className="text-xs text-slate-400 truncate max-w-[125px]">
              {advancedWords.length > 0 ? advancedWords.join(', ') : 'Awaiting C1 terms'}
            </span>
          </div>
        </div>
        <div
          className={`w-3 h-3 rounded-full transition-all ${
            advancedWords.length > 0
              ? 'bg-violet-400 shadow-[0_0_14px_#a78bfa]'
              : 'bg-white/15'
          }`}
        />
      </div>
    </div>
  );
}
