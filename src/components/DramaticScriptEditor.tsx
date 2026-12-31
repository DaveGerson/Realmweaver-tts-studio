import { GenerationNotice, type ServiceState } from './GenerationNotice.tsx';
import React, { useState, useRef } from 'react';
import {
  Sparkles,
  Volume2,
  Copy,
  Check,
  Tag,
  Mic,
  FileCode,
  Layers,
  ArrowRight,
  Info,
  Wand2,
} from 'lucide-react';
import { ScriptGenerationResult } from '../types/index.ts';

interface DramaticScriptEditorProps {
  service: ServiceState;
  onCheck: () => void;
  sources: React.ReactNode;
  scriptError: string | null;
  audioError: string | null;
  transcript: string;
  onChangeTranscript: (val: string) => void;
  scriptMeta: ScriptGenerationResult | null;
  onGenerateScript: () => Promise<void>;
  isGeneratingScript: boolean;
  onSynthesizeAudio: () => Promise<void>;
  isSynthesizingAudio: boolean;
}

const QUICK_TAGS = [
  { label: '<cackle>', tag: '<cackle> ', type: 'burst', color: 'border-amber-700 bg-amber-950/40 text-amber-300' },
  { label: '<argh>', tag: '<argh> ', type: 'burst', color: 'border-red-700 bg-red-950/40 text-red-300' },
  { label: '<cough>', tag: '<cough> ', type: 'burst', color: 'border-orange-700 bg-orange-950/40 text-orange-300' },
  { label: '<gasp>', tag: '<gasp> ', type: 'burst', color: 'border-blue-700 bg-blue-950/40 text-blue-300' },
  { label: '<sigh>', tag: '<sigh> ', type: 'burst', color: 'border-indigo-700 bg-indigo-950/40 text-indigo-300' },
  { label: '<whisper>', tag: '<whisper> ', type: 'burst', color: 'border-cyan-700 bg-cyan-950/40 text-cyan-300' },
  { label: '<wheeze>', tag: '<wheeze> ', type: 'burst', color: 'border-yellow-700 bg-yellow-950/40 text-yellow-300' },
  { label: '|yeah|', tag: '|yeah| ', type: 'backchannel', color: 'border-emerald-700 bg-emerald-950/40 text-emerald-300' },
  { label: '|mhm|', tag: '|mhm| ', type: 'backchannel', color: 'border-emerald-700 bg-emerald-950/40 text-emerald-300' },
  { label: '<comedic timing>', tag: '<said with comedic timing as if hit by an arrow> ', type: 'direction', color: 'border-purple-700 bg-purple-950/40 text-purple-300' },
  { label: '<sad introspective>', tag: '<with a sad introspective almost remorseful tone as character lays down> ', type: 'direction', color: 'border-purple-700 bg-purple-950/40 text-purple-300' },
  { label: '<dying breath>', tag: '<coughing and sputtering as they say their last words, slowly fading away> ', type: 'direction', color: 'border-purple-700 bg-purple-950/40 text-purple-300' },
];

export const DramaticScriptEditor: React.FC<DramaticScriptEditorProps> = ({
  service,
  onCheck,
  sources,
  scriptError,
  audioError,
  transcript,
  onChangeTranscript,
  scriptMeta,
  onGenerateScript,
  isGeneratingScript,
  onSynthesizeAudio,
  isSynthesizingAudio,
}) => {
  const [viewMode, setViewMode] = useState<'editor' | 'annotated'>('annotated');
  const [copied, setCopied] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleCopy = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(transcript);
      } else {
        const helper = document.createElement('textarea');
        helper.value = transcript;
        helper.style.position = 'fixed';
        helper.style.opacity = '0';
        document.body.appendChild(helper);
        helper.select();
        document.execCommand('copy');
        document.body.removeChild(helper);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const insertTagAtCursor = (tagStr: string) => {
    const textarea = textareaRef.current;
    if (!textarea) {
      onChangeTranscript(transcript + ' ' + tagStr);
      return;
    }

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const current = textarea.value;
    const updated = current.substring(0, start) + tagStr + current.substring(end);
    onChangeTranscript(updated);

    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + tagStr.length, start + tagStr.length);
    }, 10);
  };

  // Render tokens with syntax highlighting
  const renderHighlightedTranscript = (text: string) => {
    if (!text.trim()) {
      return (
        <span className="text-slate-400 italic">
          No transcript generated yet. Click &quot;Generate Dramatic Script&quot; above or type your text.
        </span>
      );
    }

    // Split text into tokens: <tags>, |backchannels|, and dialogue/text segments
    const regex = /(<[^>]+>|\|[^|]+\||[^<|]+)/g;
    const tokens = text.match(regex) || [text];

    return (
      <div className="leading-relaxed space-y-1 font-mono text-xs">
        {tokens.map((token, index) => {
          if (token.startsWith('<') && token.endsWith('>')) {
            const lower = token.toLowerCase();
            const isShortTag = token.length <= 20;
            const isBurst =
              isShortTag &&
              (lower.includes('cackle') ||
                lower.includes('argh') ||
                lower.includes('cough') ||
                lower.includes('gasp') ||
                lower.includes('sigh') ||
                lower.includes('whisper') ||
                lower.includes('sob') ||
                lower.includes('wheeze') ||
                lower.includes('groan') ||
                lower.includes('snort'));

            return (
              <span
                key={index}
                className={`inline-block my-0.5 px-1.5 py-0.5 rounded text-[11px] font-semibold border ${
                  isBurst
                    ? 'bg-amber-950/60 border-amber-500 text-amber-300 mr-1'
                    : 'bg-purple-950/60 border-purple-500/80 text-purple-200 mr-1 italic'
                }`}
                title={isBurst ? 'Vocal Burst' : 'Dramatic Acting Cue'}
              >
                {token}
              </span>
            );
          } else if (token.startsWith('|') && token.endsWith('|')) {
            return (
              <span
                key={index}
                className="inline-block my-0.5 px-1.5 py-0.5 rounded text-[11px] font-bold border bg-emerald-950/60 border-emerald-500 text-emerald-300 mr-1"
                title="Backchanneling Token"
              >
                {token}
              </span>
            );
          } else {
            return (
              <span key={index} className="text-amber-100 font-medium tracking-wide">
                {token}
              </span>
            );
          }
        })}
      </div>
    );
  };

  return (
    <div className="bg-[#121520] border border-slate-800 rounded-xl p-4 shadow-md">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 mb-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-md bg-amber-500/10 text-amber-400 flex items-center justify-center text-xs font-bold">
              4
            </span>
            <h2 className="font-cinzel text-base font-bold text-slate-100">
              Dramatic Script & Narration Notes Studio
            </h2>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Gemini 3.8 embeds expressive vocal bursts &lt;cackle&gt;, timing cues &lt;said with comedic timing&gt;, and character pathos.
          </p>
          {sources}
        </div>

        {/* Primary Generator Action Button */}
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onGenerateScript}
            disabled={isGeneratingScript || service !== 'ready'}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-950 bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:from-amber-300 hover:to-amber-500 rounded-lg shadow-md shadow-amber-950/50 transition-all cursor-pointer disabled:opacity-50"
          >
            {isGeneratingScript ? (
              <>
                <Sparkles className="w-4 h-4 animate-spin text-slate-950" />
                <span>Crafting Dramatic Script...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Generate Dramatic Script</span>
              </>
            )}
          </button>
        </div>
      </div>

      <GenerationNotice service={service} onCheck={onCheck} error={scriptError} onRetry={onGenerateScript} />

      {/* Quick Markup Inserter Bar */}
      <div className="mb-3 p-2.5 rounded-lg bg-slate-900/90 border border-slate-800">
        <div className="flex items-center justify-between mb-1.5">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-300">
            <Tag className="w-3 h-3 text-amber-400" />
            <span>Dramatic Markup Inserters (Click to insert into script):</span>
          </div>
          <span className="text-[10px] text-slate-400 font-mono">Gemini 3.8 TTS Tokens</span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {QUICK_TAGS.map((qt, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => insertTagAtCursor(qt.tag)}
              className={`px-2 py-0.5 text-[11px] font-mono rounded border transition-colors hover:brightness-125 cursor-pointer ${qt.color}`}
              title={`Insert ${qt.label} at cursor position`}
            >
              + {qt.label}
            </button>
          ))}
        </div>
      </div>

      {/* View Mode & Actions Header */}
      <div className="flex flex-wrap gap-2 items-center justify-between mb-2">
        <div className="flex items-center gap-1 bg-slate-900 p-0.5 rounded-lg border border-slate-800 text-xs">
          <button
            type="button"
            onClick={() => setViewMode('annotated')}
            className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
              viewMode === 'annotated'
                ? 'bg-amber-950/60 text-amber-300 font-medium'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Highlighted Performance View
          </button>
          <button
            type="button"
            onClick={() => setViewMode('editor')}
            className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
              viewMode === 'editor'
                ? 'bg-amber-950/60 text-amber-300 font-medium'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Raw Editor
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="flex items-center gap-1 px-2.5 py-1 text-xs text-slate-400 hover:text-slate-200 bg-slate-900 hover:bg-slate-800 rounded-md border border-slate-800 transition-colors cursor-pointer"
            title="Copy script to clipboard"
          >
            {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
            <span>{copied ? 'Copied!' : 'Copy Script'}</span>
          </button>
        </div>
      </div>

      {/* Script Box */}
      <div className="relative">
        {viewMode === 'annotated' ? (
          <div className="w-full min-h-[160px] max-h-[300px] overflow-y-auto bg-[#0b0d14] border border-slate-700/80 rounded-lg p-3.5 leading-relaxed">
            {renderHighlightedTranscript(transcript)}
          </div>
        ) : (
          <textarea
            aria-label="Performance transcript"
            ref={textareaRef}
            value={transcript}
            onChange={(e) => onChangeTranscript(e.target.value)}
            rows={7}
            placeholder='Transcript format: <cackle> "Not this time adventurers" <said with comedic timing as if hit by an arrow> <argh> "Fuck, you got me..."'
            className="w-full bg-[#0b0d14] border border-slate-700/80 rounded-lg p-3.5 font-mono text-xs text-slate-100 placeholder-slate-400 focus:outline-none focus:border-amber-500 leading-relaxed"
          />
        )}
      </div>

      {/* Performance Director Metadata Bar */}
      {scriptMeta && (
        <div className="mt-3 p-3 rounded-lg bg-slate-900/70 border border-slate-800 space-y-2 text-xs">
          <div className="flex flex-wrap items-center gap-3 text-slate-300">
            <div>
              <span className="text-slate-400">Speaker: </span>
              <span className="font-semibold text-amber-200">{scriptMeta.speaker.name}</span>
            </div>
            <div>
              <span className="text-slate-400">Prebuilt Voice: </span>
              <span className="font-mono text-amber-400">{scriptMeta.speaker.voiceName}</span>
            </div>
            <div>
              <span className="text-slate-400">Pacing: </span>
              <span className="text-slate-300">{scriptMeta.speaker.pacing || 'Theatrical'}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-2 pt-2 border-t border-slate-800 text-[11px]">
            <div>
              <span className="text-amber-500 font-medium block">Character Intent:</span>
              <p className="text-slate-400 mt-0.5 leading-relaxed">{scriptMeta.characterIntent}</p>
            </div>
            <div>
              <span className="text-sky-400 font-medium block">Soundscape Atmosphere:</span>
              <p className="text-slate-400 mt-0.5 leading-relaxed">{scriptMeta.soundscapeNotes}</p>
            </div>
            <div>
              <span className="text-emerald-400 font-medium block">Lore & Context Connection:</span>
              <p className="text-slate-400 mt-0.5 leading-relaxed">{scriptMeta.contextRelevance}</p>
            </div>
          </div>
        </div>
      )}

      {/* Bottom Synthesis Action */}
      <div className="mt-4 pt-3 border-t border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="text-xs text-slate-400 flex items-center gap-1.5">
          <Mic className="w-3.5 h-3.5 text-amber-400" />
          <span>Synthesizes full performance using flagship Gemini 3.8 Flash TTS.</span>
        </div>

        <button
          type="button"
          onClick={onSynthesizeAudio}
          disabled={isSynthesizingAudio || !transcript.trim() || service !== 'ready'}
          className="flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-bold text-slate-950 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 rounded-lg shadow-lg shadow-amber-950/60 transition-all cursor-pointer disabled:opacity-50"
        >
          {isSynthesizingAudio ? (
            <>
              <Volume2 className="w-4 h-4 animate-pulse text-slate-950" />
              <span>Synthesizing Voice Performance (Gemini 3.8 TTS)...</span>
            </>
          ) : (
            <>
              <Volume2 className="w-4 h-4" />
              <span>Synthesize Dramatic Voice (Gemini 3.8 TTS)</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </>
          )}
        </button>
      </div>
      <GenerationNotice service={service} onCheck={onCheck} error={audioError} onRetry={onSynthesizeAudio} />
    </div>
  );
};
