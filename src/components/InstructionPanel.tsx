import React from 'react';
import { Compass, Sparkles, MessageSquare, Flame } from 'lucide-react';
import { PromptPreset } from '../data/defaultData.ts';

interface InstructionPanelProps {
  instructions: string;
  onChangeInstructions: (val: string) => void;
  optionalText: string;
  onChangeOptionalText: (val: string) => void;
  dramaticTone: string;
  onChangeDramaticTone: (val: string) => void;
  presets: PromptPreset[];
  onSelectPreset: (preset: PromptPreset) => void;
  activePresetId: string | null;
}

const TONES = [
  'Tragicomic & Theatrical',
  'Gothic Horror & Dread',
  'Eerie Astral Prophecy',
  'Frenetic Combat & Chaos',
  'Intimate Tavern Gossip',
  'Ancient Melancholy',
];

export const InstructionPanel: React.FC<InstructionPanelProps> = ({
  instructions,
  onChangeInstructions,
  optionalText,
  onChangeOptionalText,
  dramaticTone,
  onChangeDramaticTone,
  presets,
  onSelectPreset,
  activePresetId,
}) => {
  return (
    <div className="bg-[#121520] border border-slate-800 rounded-xl p-4 shadow-md">
      <div className="flex items-center justify-between mb-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-md bg-amber-500/10 text-amber-400 flex items-center justify-center text-xs font-bold">
              2
            </span>
            <h2 className="font-cinzel text-base font-bold text-slate-100">
              DM Direction & Scene Instructions
            </h2>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Describe how the scene unfolds, or provide raw dialogue/notes to be turned into an expressive performance.
          </p>
        </div>
      </div>

      {/* Preset Pickers */}
      <div className="mb-4">
        <div className="flex flex-wrap gap-1 items-center justify-between mb-1.5">
          <span className="text-[11px] font-medium text-slate-400 uppercase tracking-wider">
            Quick Scene Presets
          </span>
          <span className="text-[11px] text-amber-400/80 font-mono">
            Switch scenes and keep pinned sources
          </span>
        </div>
        <div className="grid grid-cols-1 min-[420px]:grid-cols-2 md:grid-cols-4 gap-2">
          {presets.map((preset) => {
            const isSelected = activePresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onSelectPreset(preset)}
                className={`p-2.5 rounded-lg border text-left transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-amber-950/40 border-amber-500/80 text-amber-200 shadow-sm shadow-amber-950/50'
                    : 'bg-slate-900/60 border-slate-800/80 text-slate-300 hover:border-slate-700 hover:text-white'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium">{preset.title}</span>
                  {isSelected && <Sparkles className="w-3 h-3 text-amber-400 shrink-0" />}
                </div>
                <p className="text-[10px] text-slate-400 mt-0.5 truncate">{preset.category}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Inputs Layout */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* DM Instructions */}
        <div>
          <label htmlFor="scene-instructions" className="flex items-center gap-1.5 text-xs font-medium text-slate-300 mb-1.5">
            <Compass className="w-3.5 h-3.5 text-amber-400" />
            <span>Scene Instructions & Performance Direction</span>
          </label>
          <textarea
            id="scene-instructions"
            value={instructions}
            onChange={(e) => onChangeInstructions(e.target.value)}
            rows={4}
            placeholder="e.g. Boblin the goblin is fatally shot by an arrow, dramatically lamenting his unfulfilled dream of ruling Dar Goon with comedic then tragic pathos..."
            className="w-full bg-[#0c0e16] border border-slate-700/80 rounded-lg p-3 text-xs text-slate-100 placeholder-slate-400 focus:outline-none focus:border-amber-500 transition-colors leading-relaxed"
          />
          <p className="text-[11px] text-slate-400 mt-1">
            Guides pacing, emotional shifts, vocal bursts (&lt;cackle&gt;, &lt;cough&gt;), and delivery cues.
          </p>
        </div>

        {/* Optional Raw Text */}
        <div>
          <label htmlFor="scene-dialogue" className="flex items-center gap-1.5 text-xs font-medium text-slate-300 mb-1.5">
            <MessageSquare className="w-3.5 h-3.5 text-sky-400" />
            <span>Optional Raw Text or Dialogue (to be tuned)</span>
          </label>
          <textarea
            id="scene-dialogue"
            value={optionalText}
            onChange={(e) => onChangeOptionalText(e.target.value)}
            rows={4}
            placeholder='e.g. "Not this time adventurers! Fuck, you got me... all my dreams... now drifting away into dust. The throne of Dar Goon was meant to be mine!"'
            className="w-full bg-[#0c0e16] border border-slate-700/80 rounded-lg p-3 text-xs text-slate-100 placeholder-slate-400 focus:outline-none focus:border-sky-500 transition-colors leading-relaxed font-mono"
          />
          <p className="text-[11px] text-slate-400 mt-1">
            Gemini 3.8 transforms this raw input into punctuated dramatic dialogue with acting notes.
          </p>
        </div>
      </div>

      {/* Dramatic Tone Selector */}
      <div className="mt-4 pt-3 border-t border-slate-800/80">
        <div className="flex items-center gap-1.5 mb-2">
          <Flame className="w-3.5 h-3.5 text-amber-400" />
          <span className="text-xs font-medium text-slate-300">Dramatic Atmosphere & Tone</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {TONES.map((tone) => (
            <button
              key={tone}
              type="button"
              onClick={() => onChangeDramaticTone(tone)}
              className={`px-2.5 py-1 text-xs rounded-md transition-colors cursor-pointer ${
                dramaticTone === tone
                  ? 'bg-amber-500 text-slate-950 font-semibold shadow-sm shadow-amber-950'
                  : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
              }`}
            >
              {tone}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
