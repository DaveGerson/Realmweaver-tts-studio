import React, { useRef } from 'react';
import { ChevronDown, HelpCircle, RotateCcw, Volume2 } from 'lucide-react';
import type { ServiceState } from './GenerationNotice.tsx';

interface HeaderProps {
  onResetDemo: () => void;
  onOpenHelp: () => void;
  service: ServiceState;
}

const serviceLabel: Record<ServiceState, string> = {
  checking: 'Checking AI',
  ready: 'AI configured',
  missing: 'No API key',
  offline: 'AI offline',
};

export const Header: React.FC<HeaderProps> = ({ onResetDemo, onOpenHelp, service }) => {
  const menu = useRef<HTMLDetailsElement>(null);
  const closeMenu = () => {
    if (!menu.current?.open) return;
    menu.current.open = false;
    menu.current.querySelector('summary')?.focus();
  };

  return (
    <header className="border-b border-amber-950/40 bg-[#0e111a]/95 backdrop-blur sticky top-0 z-30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 min-h-16 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Volume2 className="w-5 h-5 text-amber-400" />
          <h1 className="flex flex-wrap items-center gap-2">
            <span className="text-sm sm:text-lg font-bold tracking-wider text-amber-200">REALMWEAVER</span>
            <span className="text-xs font-mono text-amber-300"><span className="hidden sm:inline">Dramatic </span>TTS Studio</span>
          </h1>
        </div>
        <div className="w-full sm:w-auto flex flex-wrap items-center justify-between gap-2 text-xs">
          <span role="status" className="flex items-center gap-1.5 text-slate-300">
            <span className={`size-2 rounded-full ${service === 'ready' ? 'bg-emerald-400' : 'bg-amber-400'}`} />
            {serviceLabel[service]}
          </span>
          <button
            onClick={onOpenHelp}
            aria-label="Tag Syntax Guide"
            className="flex items-center gap-1.5 px-2.5 py-2 text-slate-200 bg-slate-900 hover:bg-slate-800 rounded-md border border-slate-700 cursor-pointer"
          >
            <HelpCircle className="size-4 text-amber-400" />
            <span className="hidden md:inline">Tag Syntax Guide</span>
            <span className="md:hidden">Help</span>
          </button>
          <details
            ref={menu}
            className="relative"
            onKeyDown={event => { if (event.key === 'Escape') closeMenu(); }}
            onBlur={event => {
              if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
            }}
          >
            <summary className="flex items-center gap-1 px-2.5 py-2 cursor-pointer text-slate-200 hover:bg-slate-800 rounded-md border border-slate-700">
              Menu <ChevronDown className="size-4" />
            </summary>
            <button
              onClick={() => { closeMenu(); onResetDemo(); }}
              className="absolute right-0 mt-1 w-max flex items-center gap-2 p-3 text-amber-200 bg-slate-900 hover:bg-slate-800 border border-slate-700 shadow-lg rounded-md cursor-pointer"
            >
              <RotateCcw className="size-4" /> Load Boblin Demo
            </button>
          </details>
        </div>
      </div>
    </header>
  );
};
