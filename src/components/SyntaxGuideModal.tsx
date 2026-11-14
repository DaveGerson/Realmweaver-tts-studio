import React from 'react';
import { X, BookOpen, Sparkles, Tag, Mic, MessageSquare } from 'lucide-react';

interface SyntaxGuideModalProps {
  onClose: () => void;
}

export const SyntaxGuideModal: React.FC<SyntaxGuideModalProps> = ({ onClose }) => {
  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#131622] border border-slate-700 rounded-xl max-w-2xl w-full flex flex-col shadow-2xl max-h-[85vh]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-amber-400" />
            <div>
              <h3 className="font-cinzel text-sm font-bold text-amber-200">
                Gemini 3.8 Dramatic TTS Syntax & Director Guide
              </h3>
              <p className="text-[11px] text-slate-400">
                How Realmweaver turns raw text and context lore into vivid voice performances.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 overflow-y-auto flex-1 space-y-4 text-xs text-slate-300 leading-relaxed">
          {/* Example Format */}
          <div className="p-3 rounded-lg bg-[#0a0c12] border border-amber-900/50">
            <span className="text-[11px] font-bold text-amber-300 font-cinzel block mb-1.5">
              The Canonical Dramatic Script Format
            </span>
            <pre className="font-mono text-[11px] text-slate-200 whitespace-pre-wrap leading-relaxed bg-[#121522] p-2.5 rounded border border-slate-800">
{`<cackle> "Not this time adventurers" <said with comedic timing as if hit by an arrow> <argh> "Fuck, you got me... <with a sad introspective almost remorseful tone as boblin the goblin lays down to die>all my dreams... now drifting away into dust. <coughing and sputtering as they say their last words. The last word is said as goblin slowly fades away this is their last sentence.> The throne of Dar Goon was meant to be mine!"`}
            </pre>
          </div>

          {/* Syntax Rules */}
          <div className="space-y-3">
            <div>
              <h4 className="font-semibold text-slate-200 flex items-center gap-1.5 mb-1 text-xs">
                <Tag className="w-3.5 h-3.5 text-amber-400" />
                <span>1. Vocal Bursts (&lt;token&gt;)</span>
              </h4>
              <p className="text-slate-400 text-[11px]">
                Scripted non-verbal emotional sounds executed naturally by the model:
              </p>
              <div className="flex flex-wrap gap-1.5 mt-1 font-mono text-[10px]">
                {['<cackle>', '<argh>', '<cough>', '<gasp>', '<sigh>', '<sob>', '<snort>', '<whisper>', '<growl>', '<wheeze>', '<pant>', '<groan>'].map((tag) => (
                  <span key={tag} className="px-2 py-0.5 rounded bg-amber-950/40 border border-amber-800/60 text-amber-300">
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            <div>
              <h4 className="font-semibold text-slate-200 flex items-center gap-1.5 mb-1 text-xs">
                <Mic className="w-3.5 h-3.5 text-purple-400" />
                <span>2. Stage Delivery & Acting Directions (&lt;direction&gt;)</span>
              </h4>
              <p className="text-slate-400 text-[11px]">
                In-line acting directions guiding pacing, vocal strain, emotional transitions, or fading energy:
              </p>
              <ul className="list-disc list-inside text-slate-400 text-[11px] space-y-1 mt-1 font-mono">
                <li><code className="text-purple-300">&lt;said with comedic timing as if hit by an arrow&gt;</code></li>
                <li><code className="text-purple-300">&lt;with a sad introspective almost remorseful tone as boblin lays down to die&gt;</code></li>
                <li><code className="text-purple-300">&lt;coughing and sputtering as they say their last words...&gt;</code></li>
              </ul>
            </div>

            <div>
              <h4 className="font-semibold text-slate-200 flex items-center gap-1.5 mb-1 text-xs">
                <MessageSquare className="w-3.5 h-3.5 text-emerald-400" />
                <span>3. Backchanneling Tokens (|token|)</span>
              </h4>
              <p className="text-slate-400 text-[11px]">
                Natural conversational acknowledgment sounds: <code className="text-emerald-300">|yeah|</code>, <code className="text-emerald-300">|mhm|</code>, <code className="text-emerald-300">|uh-huh|</code>.
              </p>
            </div>

            <div>
              <h4 className="font-semibold text-slate-200 flex items-center gap-1.5 mb-1 text-xs">
                <Sparkles className="w-3.5 h-3.5 text-sky-400" />
                <span>4. The 5 Gemini Prebuilt Voices</span>
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-1.5 text-[11px]">
                <div className="p-2 rounded bg-slate-900 border border-slate-800">
                  <span className="font-bold text-amber-300 block font-mono">Puck</span>
                  <span className="text-slate-400">High-energy, theatrical raspy goblin, imp, rogue, comedic minion</span>
                </div>
                <div className="p-2 rounded bg-slate-900 border border-slate-800">
                  <span className="font-bold text-purple-300 block font-mono">Charon</span>
                  <span className="text-slate-400">Deep, sepulchral, hollow authority, ancient lich, doomed necromancer</span>
                </div>
                <div className="p-2 rounded bg-slate-900 border border-slate-800">
                  <span className="font-bold text-emerald-300 block font-mono">Kore</span>
                  <span className="text-slate-400">Warm, animated, clear, tavern bard, sovereign, campaign narrator</span>
                </div>
                <div className="p-2 rounded bg-slate-900 border border-slate-800">
                  <span className="font-bold text-blue-300 block font-mono">Fenrir</span>
                  <span className="text-slate-400">Gruff, gravelly, baritone grit, battle-hardened dwarven commander</span>
                </div>
                <div className="p-2 rounded bg-slate-900 border border-slate-800 sm:col-span-2">
                  <span className="font-bold text-cyan-300 block font-mono">Zephyr</span>
                  <span className="text-slate-400">Ethereal, whispered, solemn, mysterious celestial oracle or shadow weaver</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-1.5 text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg cursor-pointer"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
};
