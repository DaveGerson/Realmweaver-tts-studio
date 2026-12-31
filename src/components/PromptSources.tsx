import React from 'react';
import { Pin, X } from 'lucide-react';
import type { ContextDoc } from '../types/index.ts';

export type Selection = Record<string, 'scene' | 'pinned'>;

interface PromptSourcesProps {
  docs: ContextDoc[];
  selection: Selection;
  presetDocId?: string;
  onPin: (id: string) => void;
  onExclude: (id: string) => void;
}

export function PromptSources({ docs, selection, presetDocId, onPin, onExclude }: PromptSourcesProps) {
  return (
    <section aria-label="Included sources" className="mt-3 space-y-2 text-xs">
      <p className="text-slate-400">
        <strong className="text-slate-200">Included sources ({docs.length})</strong>
        {docs.length ? ' · Pin a source to keep it when switching scenes.' : ' · Choose documents in step 1 to include them.'}
      </p>
      <ul className="flex flex-wrap gap-2">
        {docs.map(doc => {
          const pinned = selection[doc.id] === 'pinned';
          return (
            <li key={doc.id} className="min-w-0 flex flex-wrap gap-1 items-center px-2 py-1 text-slate-200 bg-slate-900 border border-slate-700 rounded-lg">
              <span className="break-all">{doc.name}</span>
              <span className="px-1 text-slate-400">{pinned ? 'Pinned' : doc.id === presetDocId ? 'Preset' : 'This scene'}</span>
              <button
                type="button"
                aria-label={`Pin ${doc.name}`}
                aria-pressed={pinned}
                title={pinned ? 'Unpin source' : 'Pin source'}
                className="p-1.5 rounded hover:bg-slate-700 aria-pressed:text-amber-300 cursor-pointer"
                onClick={() => onPin(doc.id)}
              >
                <Pin className={`size-4 ${pinned ? 'fill-current' : ''}`} />
              </button>
              <button
                type="button"
                aria-label={`Exclude ${doc.name}`}
                title="Exclude from prompt and unpin"
                className="p-1.5 rounded hover:bg-slate-700 cursor-pointer"
                onClick={() => onExclude(doc.id)}
              >
                <X className="size-4" />
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
