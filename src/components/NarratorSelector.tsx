import { GenerationNotice, type ServiceState } from './GenerationNotice.tsx';
import { StudioDialog } from './StudioDialog.tsx';
import React, { useState } from 'react';
import { User, Wand2, Edit3, Check, Sparkles, X, Shield, Skull, Flame, Feather, Eye, AlertCircle } from 'lucide-react';
import type { NarratorConfig, VoiceName } from '../types/index.ts';
import { VOICE_NAMES, VOICE_LIST } from '../../shared/voices.ts';
import { VOICE_DESCRIPTIONS } from '../data/voiceDescriptions.ts';

interface NarratorSelectorProps {
  service: ServiceState;
  onCheck: () => void;
  sources: React.ReactNode;
  narrators: NarratorConfig[];
  selectedNarratorId: string;
  onSelectNarrator: (id: string) => void;
  onAddNarrator: (narrator: NarratorConfig) => void;
  onUpdateNarrator: (narrator: NarratorConfig) => void;
  onRequestGenerateNarrator: (concept: string) => Promise<NarratorConfig>;
  isGeneratingNarrator: boolean;
}

export const NarratorSelector: React.FC<NarratorSelectorProps> = ({
  service,
  onCheck,
  sources,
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
  const [generateError, setGenerateError] = useState<string | null>(null);

  const selectedNarrator = narrators.find((n) => n.id === selectedNarratorId) || narrators[0];

  const closeAiModal = () => {
    setShowAiModal(false);
    setGenerateError(null);
  };

  const handleAiGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenerateError(null);
    try {
      const created = await onRequestGenerateNarrator(conceptPrompt);
      onAddNarrator(created);
      onSelectNarrator(created.id);
      closeAiModal();
      setConceptPrompt('');
    } catch (err) {
      console.error(err);
      setGenerateError(
        err instanceof Error && err.message ? err.message : 'Failed to create narrator.'
      );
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
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center justify-between mb-3">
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

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            disabled={service !== 'ready'}
            onClick={() => {
              setGenerateError(null);
              setShowAiModal(true);
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-amber-300 bg-amber-950/40 hover:bg-amber-900/50 border border-amber-600/50 rounded-lg transition-colors cursor-pointer shadow-sm disabled:opacity-60 disabled:cursor-not-allowed"
          >
            <Wand2 className="w-3.5 h-3.5 text-amber-400" />
            <span>Ask AI to Create Narrator</span>
          </button>
        </div>
      </div>

      <GenerationNotice service={service} onCheck={onCheck} />

      {/* Narrators Grid */}
      <div role="radiogroup" aria-label="Narrator" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 mb-3">
        {narrators.map((narrator) => {
          const isSelected = narrator.id === selectedNarratorId;
          const voiceInfo = VOICE_DESCRIPTIONS[narrator.voiceName];
          return (
            <div
              key={narrator.id}
              className={`p-3 rounded-lg border text-left transition-all has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-amber-300 relative flex flex-col justify-between ${
                isSelected
                  ? 'bg-amber-950/30 border-amber-500/80 shadow-sm shadow-amber-950/40 ring-1 ring-amber-500/30'
                  : 'bg-slate-900/50 border-slate-800/80 hover:border-slate-700'
              }`}
            >
              <input
                type="radio"
                name="narrator"
                value={narrator.id}
                aria-label={`${narrator.name || 'Unnamed speaker'}, voice ${narrator.voiceName}`}
                checked={isSelected}
                onChange={() => onSelectNarrator(narrator.id)}
                className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
              />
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
              <span role="status" className="text-xs font-bold text-amber-200">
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
              aria-expanded={isEditingCustom}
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
              <label htmlFor="speaker-name" className="block text-[11px] font-medium text-slate-300 mb-1">
                Speaker Name
              </label>
              <input
                id="speaker-name"
                type="text"
                value={selectedNarrator.name}
                onChange={(e) =>
                  onUpdateNarrator({ ...selectedNarrator, name: e.target.value })
                }
                className="w-full bg-[#131622] border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label htmlFor="speaker-voice" className="block text-[11px] font-medium text-slate-300 mb-1">
                Underlying Google Prebuilt Voice
              </label>
              <select
                id="speaker-voice"
                value={selectedNarrator.voiceName}
                onChange={(e) =>
                  onUpdateNarrator({
                    ...selectedNarrator,
                    voiceName: e.target.value as VoiceName,
                  })
                }
                className="w-full bg-[#131622] border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-amber-500 cursor-pointer"
              >
                {VOICE_NAMES.map(name => (
                  <option key={name} value={name}>{name} ({VOICE_DESCRIPTIONS[name].option})</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="speaker-style" className="block text-[11px] font-medium text-slate-300 mb-1">
              Gemini TTS speechMetadata Style Prompt
            </label>
            <textarea
              id="speaker-style"
              value={selectedNarrator.style}
              onChange={(e) =>
                onUpdateNarrator({ ...selectedNarrator, style: e.target.value })
              }
              rows={2}
              className="w-full bg-[#131622] border border-slate-700 rounded-lg p-2.5 text-xs text-slate-100 focus:outline-none focus:border-amber-500 font-mono"
            />
            <p className="text-[10px] text-slate-400 mt-1">
              Passed directly to Gemini 3.8 Flash TTS speechMetadata.style to modulate vocal delivery and emotional cadence.
            </p>
          </div>
        </div>
      )}

      {/* AI Generate Narrator Modal */}
      {showAiModal && (
        <StudioDialog labelledBy="narrator-dialog-heading" onClose={closeAiModal} compact>
          <form
            onSubmit={handleAiGenerate}
            className="bg-[#131622] border border-slate-700 rounded-xl max-w-lg w-full flex flex-col shadow-2xl"
          >
            <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Wand2 className="w-4 h-4 text-amber-400" />
                <h3 id="narrator-dialog-heading" className="font-cinzel text-sm font-bold text-amber-200">
                  Ask AI to Create Narrator / Speaker
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close narrator creator"
                onClick={closeAiModal}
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
                <label htmlFor="persona-concept" className="block text-xs font-medium text-slate-200 mb-1">
                  Persona Concept / Prompt (Optional)
                </label>
                <textarea
                  id="persona-concept"
                  value={conceptPrompt}
                  onChange={(e) => setConceptPrompt(e.target.value)}
                  rows={3}
                  placeholder="e.g. A weary sentient dungeon mimic pretending to be a chest, or an ancient elven archivist who secretly cheers for monsters..."
                  className="w-full bg-[#0c0e16] border border-slate-700 rounded-lg p-3 text-xs text-slate-100 placeholder-slate-400 focus:outline-none focus:border-amber-500 font-sans leading-relaxed"
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  Leave blank to let Gemini automatically invent the most fitting NPC from your active context documents!
                </p>
              </div>

              {sources}
              {generateError && (
                <div
                  role="alert"
                  className="p-3 rounded-lg bg-red-950/60 border border-red-800/80 text-xs text-red-200 flex items-start gap-2"
                >
                  <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                  <span>{generateError}</span>
                </div>
              )}

              <div className="p-3 rounded-lg bg-amber-950/20 border border-amber-900/40 text-[11px] text-amber-300/90 flex items-start gap-2">
                <Sparkles className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <span>
                  The generated narrator will automatically be mapped to one of Gemini&apos;s {VOICE_NAMES.length} expressive prebuilt voices ({VOICE_LIST}).
                </span>
              </div>
            </div>

            <div className="px-5 py-3 border-t border-slate-800 flex justify-end gap-2">
              <button
                type="button"
                onClick={closeAiModal}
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
                    <span>{generateError ? 'Retry' : 'Create Narrator'}</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </StudioDialog>
      )}
    </div>
  );
};
