import React, { useState, useEffect } from 'react';
import { Header } from './components/Header.tsx';
import { ContextDocManager } from './components/ContextDocManager.tsx';
import { InstructionPanel } from './components/InstructionPanel.tsx';
import { NarratorSelector } from './components/NarratorSelector.tsx';
import { DramaticScriptEditor } from './components/DramaticScriptEditor.tsx';
import { AudioStudioPlayer } from './components/AudioStudioPlayer.tsx';
import { ObsidianExportModal } from './components/ObsidianExportModal.tsx';
import { StudioDialog } from './components/StudioDialog.tsx';
import { SyntaxGuideModal } from './components/SyntaxGuideModal.tsx';
import {
  INITIAL_CONTEXT_DOCS,
  PRESET_NARRATORS,
  PROMPT_PRESETS,
  PromptPreset,
} from './data/defaultData.ts';
import {
  ContextDoc,
  NarratorConfig,
  ScriptGenerationResult,
  AudioTake,
} from './types/index.ts';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';

export default function App() {
  // Context Documents state
  const [contextDocs, setContextDocs] = useState<ContextDoc[]>(INITIAL_CONTEXT_DOCS);
  const [activeDocIds, setActiveDocIds] = useState<string[]>(['doc-boblin-tomb']);

  // Direction & Instructions state
  const initialPreset = PROMPT_PRESETS[0];
  const [activePresetId, setActivePresetId] = useState<string | null>(initialPreset.id);
  const [instructions, setInstructions] = useState(initialPreset.instructions);
  const [optionalText, setOptionalText] = useState(initialPreset.optionalText);
  const [dramaticTone, setDramaticTone] = useState(initialPreset.dramaticTone);

  // Narrators state
  const [narrators, setNarrators] = useState<NarratorConfig[]>(PRESET_NARRATORS);
  const [selectedNarratorId, setSelectedNarratorId] = useState<string>(initialPreset.narratorId);

  const INITIAL_BOBLIN_SCRIPT_META: ScriptGenerationResult = {
    transcript: initialPreset.sampleTranscriptPreview,
    speaker: {
      name: 'Boblin the Goblin Minion',
      voiceName: 'Puck',
      style: 'High-pitched, theatrical raspy goblin with erratic emotional swings between manic cackling bravado, wheezing breaths, and tearful dying pathos',
      role: 'Tragicomic Minion / Dying Sovereign',
      pacing: 'Erratic and theatrical',
    },
    soundscapeNotes: 'Faint dungeon water dripping, arrow impact thud, silence descending over the crypt',
    contextRelevance: "Directly mirrors Boblin's encounter in Room 4 and unfulfilled claim to the Dar'Goon crown",
    characterIntent: "Grandiose delusions collapsing into genuine existential heartbreak over dying for a copper coin",
    suggestedTags: ['<cackle>', '<argh>', '<said with comedic timing>', '<sad introspective>', '<coughing and sputtering>'],
  };

  // Script & Performance state
  const [transcript, setTranscript] = useState<string>(initialPreset.sampleTranscriptPreview);
  const [scriptMeta, setScriptMeta] = useState<ScriptGenerationResult | null>(INITIAL_BOBLIN_SCRIPT_META);

  // Audio Take reel
  const [takes, setTakes] = useState<AudioTake[]>([]);
  const [currentTake, setCurrentTake] = useState<AudioTake | null>(null);

  // Loading & Async states
  const [isGeneratingScript, setIsGeneratingScript] = useState(false);
  const [isSynthesizingAudio, setIsSynthesizingAudio] = useState(false);
  const [isGeneratingNarrator, setIsGeneratingNarrator] = useState(false);
  const [hasApiKey, setHasApiKey] = useState(true);

  // Modals & UI toggles
  const [showObsidianModal, setShowObsidianModal] = useState(false);
  const [pendingPreset, setPendingPreset] = useState<PromptPreset | null>(null);
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [notification, setNotification] = useState<{ type: 'error' | 'success'; message: string } | null>(null);

  // Check health and server status on mount
  useEffect(() => {
    fetch('/api/health')
      .then((res) => res.json())
      .then((data) => {
        setHasApiKey(Boolean(data.hasApiKey));
      })
      .catch((err) => {
        console.error('Server health check failed:', err);
      });
  }, []);

  const showToast = (type: 'error' | 'success', message: string) => {
    setNotification({ type, message });
    setTimeout(() => {
      setNotification((curr) => (curr?.message === message ? null : curr));
    }, 5000);
  };

  // Toggle active context document
  const handleToggleActiveDoc = (id: string) => {
    setActiveDocIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleAddDoc = (doc: ContextDoc) => {
    setContextDocs((prev) => [doc, ...prev]);
    setActiveDocIds((prev) => [...prev, doc.id]);
    showToast('success', `Added context document: ${doc.name}`);
  };

  const handleRemoveDoc = (id: string) => {
    setContextDocs((prev) => prev.filter((d) => d.id !== id));
    setActiveDocIds((prev) => prev.filter((item) => item !== id));
  };

  // Import a portable rw.narration-brief/1 JSON brief via the server validator
  const handleImportNarrationBrief = async (rawBrief: Record<string, unknown>, fileName: string) => {
    try {
      const res = await fetch('/api/import-narration-brief', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ brief: rawBrief }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || `Failed to import narration brief: ${fileName}`);
      }

      setActivePresetId(null);
      setTranscript(data.script.transcript);
      setScriptMeta(data.script);

      const importedTone = data.brief?.narration?.mood?.trim() || data.brief?.narration?.worldAesthetic?.trim();
      if (importedTone) {
        setDramaticTone(importedTone);
      }
      if (typeof data.instructions === 'string' && data.instructions.trim()) {
        setInstructions(data.instructions);
      }

      const importedNarrator: NarratorConfig = data.narrator;
      setNarrators((prev) => {
        const exists = prev.some((n) => n.id === importedNarrator.id);
        return exists
          ? prev.map((n) => (n.id === importedNarrator.id ? importedNarrator : n))
          : [...prev, importedNarrator];
      });
      setSelectedNarratorId(importedNarrator.id);

      const importedDoc: ContextDoc = data.contextDoc;
      setContextDocs((prev) => {
        const exists = prev.some((d) => d.id === importedDoc.id);
        return exists
          ? prev.map((d) => (d.id === importedDoc.id ? importedDoc : d))
          : [importedDoc, ...prev];
      });
      setActiveDocIds((prev) => (prev.includes(importedDoc.id) ? prev : [...prev, importedDoc.id]));

      const warningText = Array.isArray(data.warnings) && data.warnings.length > 0
        ? ` (${data.warnings.join(' ')})`
        : '';
      showToast('success', `Imported narration brief: ${data.brief?.narration?.title || fileName}${warningText}`);
    } catch (err: any) {
      console.error(err);
      showToast('error', err.message || `Error importing narration brief: ${fileName}`);
    }
  };

  // Preset selection
  const handleSelectPreset = (preset: PromptPreset) => {
    const original = PROMPT_PRESETS.find(item => item.id === activePresetId);
    if (!original || transcript !== original.sampleTranscriptPreview ||
        instructions !== original.instructions || optionalText !== original.optionalText ||
        dramaticTone !== original.dramaticTone) {
      setPendingPreset(preset);
      return;
    }
    loadPreset(preset);
  };

  const loadPreset = (preset: PromptPreset) => {
    setPendingPreset(null);
    setActivePresetId(preset.id);
    setInstructions(preset.instructions);
    setOptionalText(preset.optionalText);
    setDramaticTone(preset.dramaticTone);
    if (preset.narratorId) {
      setSelectedNarratorId(preset.narratorId);
    }
    if (preset === initialPreset && preset.associatedDocId) {
      setActiveDocIds([preset.associatedDocId]);
    } else if (preset.associatedDocId && !activeDocIds.includes(preset.associatedDocId)) {
      setActiveDocIds((prev) => [...prev, preset.associatedDocId!]);
    }
    if (preset.sampleTranscriptPreview) {
      setTranscript(preset.sampleTranscriptPreview);
    }
    if (preset.id === 'preset-boblin-demise') {
      setScriptMeta(INITIAL_BOBLIN_SCRIPT_META);
    } else {
      setScriptMeta(null);
    }
    showToast('success', `Loaded preset: ${preset.title}`);
  };

  // Generate Dramatic Script via Gemini 3.8 Flash
  const handleGenerateScript = async () => {
    setIsGeneratingScript(true);
    try {
      const activeDocs = contextDocs.filter((d) => activeDocIds.includes(d.id));
      const activeNarrator = narrators.find((n) => n.id === selectedNarratorId) || null;

      const res = await fetch('/api/generate-dramatic-script', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contextDocs: activeDocs,
          instructions,
          optionalText,
          narrator: activeNarrator,
          dramaticTone,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to generate script.');
      }

      setTranscript(data.transcript);
      setScriptMeta({
        transcript: data.transcript,
        speaker: data.speaker,
        secondarySpeaker: data.secondarySpeaker,
        soundscapeNotes: data.soundscapeNotes,
        contextRelevance: data.contextRelevance,
        characterIntent: data.characterIntent,
        suggestedTags: data.suggestedTags,
      });

      showToast('success', 'Dramatic script generated with expressive performance cues!');
    } catch (err: any) {
      console.error(err);
      showToast('error', err.message || 'Error generating script.');
    } finally {
      setIsGeneratingScript(false);
    }
  };

  // AI Narrator Generator
  const handleRequestGenerateNarrator = async (concept: string): Promise<NarratorConfig> => {
    setIsGeneratingNarrator(true);
    try {
      const activeDocs = contextDocs.filter((d) => activeDocIds.includes(d.id));
      const res = await fetch('/api/create-narrator', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conceptPrompt: concept || instructions,
          contextDocs: activeDocs,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to create narrator.');
      }

      showToast('success', `Created new narrator: ${data.narrator.name}`);
      return data.narrator;
    } finally {
      setIsGeneratingNarrator(false);
    }
  };

  const handleAddNarrator = (narrator: NarratorConfig) => {
    setNarrators((prev) => [...prev, narrator]);
  };

  const handleUpdateNarrator = (updated: NarratorConfig) => {
    setNarrators((prev) => prev.map((n) => (n.id === updated.id ? updated : n)));
  };

  // Synthesize Speech with Gemini 3.8 Flash TTS
  const handleSynthesizeAudio = async () => {
    if (!transcript.trim()) {
      showToast('error', 'Please enter or generate a dramatic transcript first.');
      return;
    }

    setIsSynthesizingAudio(true);
    try {
      const activeNarrator = narrators.find((n) => n.id === selectedNarratorId) || narrators[0];

      const res = await fetch('/api/synthesize-speech', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          transcript,
          speakerName: activeNarrator.name,
          voiceName: activeNarrator.voiceName,
          style: activeNarrator.style,
          ...(scriptMeta?.secondarySpeaker?.name?.trim()
            ? {
                secondarySpeaker: {
                  speakerName: scriptMeta.secondarySpeaker.name.trim(),
                  voiceName: scriptMeta.secondarySpeaker.voiceName,
                  style: scriptMeta.secondarySpeaker.style,
                },
              }
            : {}),
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to synthesize speech.');
      }

      // Convert base64 audio to WAV Blob URL
      const byteCharacters = atob(data.audioBase64);
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      const wavBlob = new Blob([byteArray], { type: 'audio/wav' });
      const wavUrl = URL.createObjectURL(wavBlob);

      const newTakeNumber = takes.length + 1;
      const now = new Date();
      const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

      const newTake: AudioTake = {
        id: `take_${now.getTime()}`,
        recordedOn: now.toISOString().slice(0, 10),
        scriptMeta: scriptMeta && {
          characterIntent: scriptMeta.characterIntent,
          soundscapeNotes: scriptMeta.soundscapeNotes,
          contextRelevance: scriptMeta.contextRelevance,
        },
        takeNumber: newTakeNumber,
        timestamp: timeStr,
        transcript,
        speakerName: activeNarrator.name,
        voiceName: activeNarrator.voiceName,
        style: activeNarrator.style,
        audioBase64: data.audioBase64,
        wavUrl,
        durationSec: data.durationEstimateSec || 4,
      };

      setTakes((prev) => [newTake, ...prev]);
      setCurrentTake(newTake);
      showToast('success', `Synthesized Take #${newTakeNumber} with Gemini 3.8 Flash TTS!`);
    } catch (err: any) {
      console.error(err);
      showToast('error', err.message || 'Error synthesizing audio.');
    } finally {
      setIsSynthesizingAudio(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0c12] text-slate-100 flex flex-col selection:bg-amber-500/30 selection:text-amber-200">
      {/* App Header */}
      <Header
        onResetDemo={() => handleSelectPreset(initialPreset)}
        onOpenHelp={() => setShowGuideModal(true)}
        hasApiKey={hasApiKey}
      />

      {/* Main Studio Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Toast notifications */}
        {notification && (
          <div
            className={`p-3 rounded-lg border flex items-center justify-between text-xs transition-all shadow-md ${
              notification.type === 'error'
                ? 'bg-red-950/80 border-red-800 text-red-200'
                : 'bg-emerald-950/80 border-emerald-800 text-emerald-200'
            }`}
          >
            <div className="flex items-center gap-2">
              {notification.type === 'error' ? (
                <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              )}
              <span>{notification.message}</span>
            </div>
            <button
              onClick={() => setNotification(null)}
              className="text-slate-400 hover:text-white p-1"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Step 1: Context Documents */}
        <ContextDocManager
          docs={contextDocs}
          activeDocIds={activeDocIds}
          onToggleActiveDoc={handleToggleActiveDoc}
          onAddDoc={handleAddDoc}
          onRemoveDoc={handleRemoveDoc}
          onImportNarrationBrief={handleImportNarrationBrief}
        />

        {/* Step 2: Scene Instructions & Raw Text */}
        <InstructionPanel
          instructions={instructions}
          onChangeInstructions={setInstructions}
          optionalText={optionalText}
          onChangeOptionalText={setOptionalText}
          dramaticTone={dramaticTone}
          onChangeDramaticTone={setDramaticTone}
          presets={PROMPT_PRESETS}
          onSelectPreset={handleSelectPreset}
          activePresetId={activePresetId}
        />

        {/* Step 3: Narrator & Voice Casting */}
        <NarratorSelector
          narrators={narrators}
          selectedNarratorId={selectedNarratorId}
          onSelectNarrator={setSelectedNarratorId}
          onAddNarrator={handleAddNarrator}
          onUpdateNarrator={handleUpdateNarrator}
          onRequestGenerateNarrator={handleRequestGenerateNarrator}
          isGeneratingNarrator={isGeneratingNarrator}
        />

        {/* Step 4: Dramatic Script Studio */}
        <DramaticScriptEditor
          transcript={transcript}
          onChangeTranscript={setTranscript}
          scriptMeta={scriptMeta}
          onGenerateScript={handleGenerateScript}
          isGeneratingScript={isGeneratingScript}
          onSynthesizeAudio={handleSynthesizeAudio}
          isSynthesizingAudio={isSynthesizingAudio}
        />

        {/* Step 5: Audio Studio & Take Reel Player */}
        <AudioStudioPlayer
          currentTake={currentTake}
          takes={takes}
          onSelectTake={setCurrentTake}
          onOpenObsidianExport={() => setShowObsidianModal(true)}
        />
      </main>

      {/* Obsidian Export Modal */}
      {showObsidianModal && currentTake && (
        <ObsidianExportModal
          take={currentTake}
          onClose={() => setShowObsidianModal(false)}
        />
      )}

      {pendingPreset && (
        <StudioDialog labelledBy="replace-heading" compact onClose={() => setPendingPreset(null)}>
          <div className="p-5 bg-[#131622] rounded-xl border border-slate-700">
            <h2 id="replace-heading" className="text-base font-semibold text-amber-200">Replace your current draft?</h2>
            <p className="mt-2 text-sm text-slate-300">
              Loading “{pendingPreset.title}” replaces your script, scene instructions and dialogue. Existing takes stay in the reel.
            </p>
            <div className="mt-5 flex flex-wrap justify-end gap-3 text-sm">
              <button className="rounded-lg px-3 py-2 bg-slate-700" onClick={() => setPendingPreset(null)}>
                Keep editing
              </button>
              <button className="rounded-lg px-3 py-2 bg-amber-400 text-slate-950" onClick={() => loadPreset(pendingPreset)}>
                Replace draft
              </button>
            </div>
          </div>
        </StudioDialog>
      )}

      {/* Syntax Guide Modal */}
      {showGuideModal && (
        <SyntaxGuideModal onClose={() => setShowGuideModal(false)} />
      )}

      {/* Footer */}
      <footer className="border-t border-slate-900 py-6 text-center text-xs text-slate-500">
        <p>
          Realmweaver Dramatic Audio Studio · Powered by Google Gemini 3.8 Flash &amp; Flash TTS · Designed for Tabletop DMs
        </p>
      </footer>
    </div>
  );
}
