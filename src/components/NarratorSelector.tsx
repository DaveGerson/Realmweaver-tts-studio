import React, { useState } from 'react';
import { User, Wand2, Volume2, Edit3, Plus, Check, Sparkles, X, Shield, Skull, Flame, Feather, Eye } from 'lucide-react';
import { NarratorConfig, VoiceName } from '../types/index.ts';

interface NarratorSelectorProps {
  narrators: NarratorConfig[];
  selectedNarratorId: string;
  onSelectNarrator: (id: string) => void;
  onAddNarrator: (narrator: NarratorConfig) => void;
  onUpdateNarrator: (narrator: NarratorConfig) => void;
  onRequestGenerateNarrator: (concept: string) => Promise<NarratorConfig>;
  isGeneratingNarrator: boolean;
}

const VOICE_DESCRIPTIONS: Record<VoiceName, { archetype: string; timbre: string }> = {
  Puck: { archetype: 'High Energy / Theatrical', timbre: 'Raspy, youthful, mischievous, comedic, fast-paced minion or rogue' },
  Charon: { archetype: 'Deep / Grave / Hollow', timbre: 'Resonant, ancient, sepulchral, slow authority, necromancer or lich' },
  Kore: { archetype: 'Warm / Articulate / Clear', timbre: 'Expressive, spirited, natural cadence, tavern bard, queen, campaign chronicler' },
  Fenrir: { archetype: 'Gruff / Gravelly / Heavy', timbre: 'Weathered, battle-hardened, baritone rasp, dwarven commander or warrior' },
  Zephyr: { archetype: 'Ethereal / Soft / Mystic', timbre: 'Whispering, calm, enigmatic, breathy pauses, celestial oracle or prophet' },
};

export const NarratorSelector: React.FC<NarratorSelectorProps> = ({
  narrators,
  selectedNarratorId,
  onSelectNarrator,
  onAddNarrator,
  onUpdateNarrator,
  onRequestGenerateNarrator,
  isGeneratingNarrator,
}) => {
  const [showAiModal, setShowAiModal] = useState(false);
  const [conceptPrompt, setConceptPrompt] = useState('');
  const [isEditingCustom, setIsEditingCustom] = useState(false);

  const selectedNarrator = narrators.find((n) => n.id === selectedNarratorId) || narrators[0];

  const handleAiGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const created = await onRequestGenerateNarrator(conceptPrompt);
      onAddNarrator(created);
      onSelectNarrator(created.id);
      setShowAiModal(false);
      setConceptPrompt('');
    } catch (err) {
      console.error(err);
    }
  };

  const getAvatarIcon = (icon?: string) => {
    switch (icon) {
      case 'skull':
        return <Skull className="w-4 h-4 text-emerald-400" />;
      case 'flame':
        return <Flame className="w-4 h-4 text-purple-400" />;
      case 'feather':
        return <Feather className="w-4 h-4 text-amber-400" />;
      case 'shield':
        return <Shield className="w-4 h-4 text-blue-400" />;
      case 'eye':
        return <Eye className="w-4 h-4 text-cyan-400" />;
      default:
        return <User className="w-4 h-4 text-amber-300" />;
    }
  };

  return (
    <div className="bg-[#121520] border border-slate-800 rounded-xl p-4 shadow-md">
      <div className="flex items-center justify-between mb-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-md bg-amber-500/10 text-amber-400 flex items-center justify-center text-xs font-bold">
              3
            </span>
            <h2 className="font-cinzel text-base font-bold text-slate-100">
              Narrator & Voice Casting
            </h2>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Choose who performs this scene, or prompt Gemini to create a custom narrator persona tailored to the lore.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowAiModal(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-amber-300 bg-amber-950/40 hover:bg-amber-900/50 border border-amber-600/50 rounded-lg transition-colors cursor-pointer shadow-sm"
          >
            <Wand2 className="w-3.5 h-3.5 text-amber-400" />
            <span>Ask AI to Create Narrator</span>
          </button>
        </div>
      </div>

      {/* Narrators Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 mb-3">
        {narrators.map((narrator) => {
          const isSelected = narrator.id === selectedNarratorId;
          const voiceInfo = VOICE_DESCRIPTIONS[narrator.voiceName];
          return (
            <div
              key={narrator.id}
              onClick={() => onSelectNarrator(narrator.id)}
              className={`p-3 rounded-lg border text-left transition-all cursor-pointer relative flex flex-col justify-between ${
                isSelected
                  ? 'bg-amber-950/30 border-amber-500/80 shadow-sm shadow-amber-950/40 ring-1 ring-amber-500/30'
                  : 'bg-slate-900/50 border-slate-800/80 hover:border-slate-700'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-1.5">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-md bg-slate-800 border border-slate-700 flex items-center justify-center">
                      {getAvatarIcon(narrator.avatarIcon)}
                    </div>
                    <div>
                      <h3 className="text-xs font-bold text-slate-100 leading-tight">
                        {narrator.name}
                      </h3>
                      <p className="text-[10px] text-amber-400/90 font-medium">
                        {narrator.role}
                      </p>
                    </div>
                  </div>

                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-amber-300 border border-slate-700 shrink-0">
                    Voice: {narrator.voiceName}
                  </span>
                </div>

                <p className="text-[11px] text-slate-400 line-clamp-2 mt-1">
                  {narrator.description || narrator.style}
                </p>
              </div>

              <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-800/60 text-[10px] text-slate-400">
                <span className="truncate max-w-[170px]">{voiceInfo.archetype}</span>
                {isSelected && (
                  <span className="flex items-center gap-1 text-amber-400 font-semibold shrink-0">
                    <Check className="w-3 h-3 stroke-[3]" /> Active
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Active Narrator Details & Live Fine-Tuner */}
      {selectedNarrator && (
        <div className="mt-3 p-3.5 rounded-lg bg-slate-900/80 border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex-1">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <span className="text-xs font-bold text-amber-200">
                Active Speaker: {selectedNarrator.name}
              </span>
              <span className="text-[11px] font-mono text-slate-300 px-2 py-0.5 rounded bg-slate-800 border border-slate-700">
                Google Voice: {selectedNarrator.voiceName}
              </span>
              <span className="text-[11px] text-slate-400">
                ({VOICE_DESCRIPTIONS[selectedNarrator.voiceName].timbre})
              </span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed italic">
              &ldquo;{selectedNarrator.style}&rdquo;
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsEditingCustom(!isEditingCustom)}
              className="flex items-center gap-1 px-2.5 py-1.5 text-xs text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-md border border-slate-700 transition-colors cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>{isEditingCustom ? 'Hide Voice Fine-Tuning' : 'Fine-Tune Voice Direction'}</span>
            </button>
          </div>
        </div>
      )}

      {/* In-place fine tuning drawer */}
      {isEditingCustom && selectedNarrator && (
        <div className="mt-3 p-4 rounded-lg bg-[#0c0e16] border border-amber-900/40 space-y-3 animate-in fade-in duration-200">
          <h4 className="text-xs font-cinzel font-bold text-amber-300">
            Fine-Tune Performance Style for Gemini 3.8 speechMetadata
          </h4>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-medium text-slate-300 mb-1">
                Speaker Name
              </label>
              <input
                type="text"
                value={selectedNarrator.name}
                onChange={(e) =>
                  onUpdateNarrator({ ...selectedNarrator, name: e.target.value })
                }
                className="w-full bg-[#131622] border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-300 mb-1">
                Underlying Google Prebuilt Voice
              </label>
              <select
                value={selectedNarrator.voiceName}
                onChange={(e) =>
                  onUpdateNarrator({
                    ...selectedNarrator,
                    voiceName: e.target.value as VoiceName,
                  })
                }
                className="w-full bg-[#131622] border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-amber-500 cursor-pointer"
              >
                <option value="Puck">Puck (High energy, raspy, comedic minion, theatrical)</option>
                <option value="Charon">Charon (Deep, resonant, grave, ancient lich, hollow)</option>
                <option value="Kore">Kore (Warm, articulate, animated tavern keeper / bard)</option>
                <option value="Fenrir">Fenrir (Gruff, gravelly, dwarven commander / battle-tested)</option>
                <option value="Zephyr">Zephyr (Ethereal, whispered, celestial oracle, mystery)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-300 mb-1">
              Gemini TTS speechMetadata Style Prompt
            </label>
            <textarea
              value={selectedNarrator.style}
              onChange={(e) =>
                onUpdateNarrator({ ...selectedNarrator, style: e.target.value })
              }
              rows={2}
              className="w-full bg-[#131622] border border-slate-700 rounded-lg p-2.5 text-xs text-slate-100 focus:outline-none focus:border-amber-500 font-mono"
            />
            <p className="text-[10px] text-slate-500 mt-1">
              Passed directly to Gemini 3.8 Flash TTS speechMetadata.style to modulate vocal delivery and emotional cadence.
            </p>
          </div>
        </div>
      )}

      {/* AI Generate Narrator Modal */}
      {showAiModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleAiGenerate}
            className="bg-[#131622] border border-slate-700 rounded-xl max-w-lg w-full flex flex-col shadow-2xl"
          >
            <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Wand2 className="w-4 h-4 text-amber-400" />
                <h3 className="font-cinzel text-sm font-bold text-amber-200">
                  Ask AI to Create Narrator / Speaker
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowAiModal(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <p className="text-xs text-slate-300 leading-relaxed">
                Gemini 3.8 will analyze your active context documents and create a dedicated persona with backstory, prebuilt voice mapping, and performance style directives.
              </p>

              <div>
                <label className="block text-xs font-medium text-slate-200 mb-1">
                  Persona Concept / Prompt (Optional)
                </label>
                <textarea
                  value={conceptPrompt}
                  onChange={(e) => setConceptPrompt(e.target.value)}
                  rows={3}
                  placeholder="e.g. A weary sentient dungeon mimic pretending to be a chest, or an ancient elven archivist who secretly cheers for monsters..."
                  className="w-full bg-[#0c0e16] border border-slate-700 rounded-lg p-3 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-amber-500 font-sans leading-relaxed"
                />
                <p className="text-[11px] text-slate-500 mt-1">
                  Leave blank to let Gemini automatically invent the most fitting NPC from your active context documents!
                </p>
              </div>

              <div className="p-3 rounded-lg bg-amber-950/20 border border-amber-900/40 text-[11px] text-amber-300/90 flex items-start gap-2">
                <Sparkles className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <span>
                  The generated narrator will automatically be mapped to one of Gemini&apos;s 5 expressive prebuilt voices (Puck, Charon, Kore, Fenrir, Zephyr).
                </span>
              </div>
            </div>

            <div className="px-5 py-3 border-t border-slate-800 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAiModal(false)}
                className="px-3 py-1.5 text-xs text-slate-300 hover:bg-slate-800 rounded-lg cursor-pointer"
                disabled={isGeneratingNarrator}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isGeneratingNarrator}
                className="flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
              >
                {isGeneratingNarrator ? (
                  <>
                    <Sparkles className="w-3.5 h-3.5 animate-spin text-slate-950" />
                    <span>Summoning Voice...</span>
                  </>
                ) : (
                  <>
                    <Wand2 className="w-3.5 h-3.5" />
                    <span>Create Narrator</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
