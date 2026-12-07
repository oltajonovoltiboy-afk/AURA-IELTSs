import React from 'react';
import { Clock, FileText, Play } from 'lucide-react';

export default function CueCardDrawer({
  cueCard,
  phase, // 'PREP' | 'SPEAKING'
  secondsLeft,
  scratchpad,
  onScratchpadChange,
  onSkipPrep,
}) {
  const totalSeconds = phase === 'PREP' ? 60 : 120;
  const pct = Math.max(0, Math.min(100, (secondsLeft / totalSeconds) * 100));
  const mins = Math.floor(secondsLeft / 60);
  const secs = String(secondsLeft % 60).padStart(2, '0');

  return (
    <div className="glass-panel rounded-3xl p-5 border border-cyan-500/25 shadow-[0_0_40px_-15px_rgba(34,211,238,0.25)] max-w-3xl mx-auto mb-5">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-white/10">
        <div>
          <span className="text-[11px] font-mono uppercase tracking-widest text-cyan-400">
            IELTS Speaking Part 2 • Candidate Task Card
          </span>
          <h3 className="text-base sm:text-lg font-semibold text-white mt-1">
            {cueCard.topic}
          </h3>
        </div>

        <div className="flex items-center gap-3">
          <div className="px-3.5 py-2 rounded-2xl bg-white/5 border border-white/10 flex items-center gap-2.5">
            <Clock className={`w-4 h-4 ${phase === 'PREP' ? 'text-amber-400' : 'text-emerald-400'}`} />
            <div>
              <div className="text-[10px] font-mono uppercase text-slate-400">
                {phase === 'PREP' ? '1-Min Prep' : '2-Min Talk'}
              </div>
              <div className="text-sm font-mono font-semibold text-white">
                {mins}:{secs}
              </div>
            </div>
          </div>

          {phase === 'PREP' && (
            <button
              onClick={onSkipPrep}
              className="px-3.5 py-2 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-cyan-200 text-xs font-medium flex items-center gap-1.5 transition"
            >
              <Play className="w-3.5 h-3.5" /> Start Speaking Now
            </button>
          )}
        </div>
      </div>

      {/* Progress bar */}
      <div className="w-full h-1 bg-white/10 rounded-full overflow-hidden my-3">
        <div
          className={`h-full transition-all duration-700 ${
            phase === 'PREP' ? 'bg-amber-400' : 'bg-emerald-400'
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-3">
        <div className="bg-white/[0.02] rounded-2xl p-3.5 border border-white/5">
          <div className="text-xs font-mono text-slate-400 mb-2">You should say:</div>
          <ul className="space-y-1.5 text-sm text-slate-200">
            {cueCard.bullets.map((b, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="text-cyan-400 mt-1">•</span>
                <span>{b}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-white/[0.02] rounded-2xl p-3.5 border border-white/5 flex flex-col">
          <label className="text-xs font-mono text-slate-400 mb-2 flex items-center gap-1.5">
            <FileText className="w-3.5 h-3.5 text-violet-400" />
            Digital Scratchpad (Keywords & Structure)
          </label>
          <textarea
            value={scratchpad}
            onChange={(e) => onScratchpadChange(e.target.value)}
            placeholder="Jot down C1 keywords, past/future timeline, and 1 concrete example..."
            className="w-full flex-1 min-h-[105px] bg-transparent text-sm text-slate-200 placeholder-slate-500 focus:outline-none resize-none font-mono"
          />
        </div>
      </div>
    </div>
  );
}
