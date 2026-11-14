import React from 'react';
import { Volume2, Sparkles, BookOpen, RotateCcw, HelpCircle } from 'lucide-react';

interface HeaderProps {
  onResetDemo: () => void;
  onOpenHelp: () => void;
  hasApiKey: boolean;
}

export const Header: React.FC<HeaderProps> = ({ onResetDemo, onOpenHelp, hasApiKey }) => {
  return (
    <header className="border-b border-amber-950/40 bg-[#0e111a]/95 backdrop-blur sticky top-0 z-30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand & Identity */}
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-amber-500/20 via-amber-600/30 to-amber-700/10 border border-amber-500/30 flex items-center justify-center text-amber-400 shadow-sm shadow-amber-950/50">
            <Volume2 className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-cinzel text-lg font-bold tracking-wider text-amber-200">
                REALMWEAVER
              </span>
              <span className="text-xs font-mono uppercase tracking-widest text-amber-500/80 px-1.5 py-0.5 rounded bg-amber-500/10 border border-amber-500/20">
                Dramatic TTS Studio
              </span>
            </div>
            <p className="text-[11px] text-slate-400 font-sans leading-none">
              Context-Aware Gemini 3.8 Voice Performance & Audio Direction
            </p>
          </div>
        </div>

        {/* Engine status & Actions */}
        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-2 text-xs text-slate-400 bg-slate-900/80 px-3 py-1.5 rounded-md border border-slate-800">
            <span className={`w-2 h-2 rounded-full ${hasApiKey ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.6)]' : 'bg-amber-400 animate-pulse'}`} />
            <span className="font-mono text-[11px] text-slate-300">
              gemini-3.8-flash-tts
            </span>
          </div>

          <button
            onClick={onOpenHelp}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-amber-300 bg-slate-900/60 hover:bg-slate-800/80 rounded-md border border-slate-800 transition-colors cursor-pointer"
            title="Dramatic Tag Syntax & Workflow Guide"
          >
            <HelpCircle className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden md:inline">Tag Syntax Guide</span>
          </button>

          <button
            onClick={onResetDemo}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-amber-200 bg-amber-950/30 hover:bg-amber-900/40 rounded-md border border-amber-800/40 transition-colors cursor-pointer"
            title="Load Boblin the Goblin Demise Demo"
          >
            <RotateCcw className="w-3.5 h-3.5 text-amber-400" />
            <span>Load Boblin Demo</span>
          </button>
        </div>
      </div>
    </header>
  );
};
