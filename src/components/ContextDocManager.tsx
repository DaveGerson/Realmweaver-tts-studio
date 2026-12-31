import { StudioDialog } from './StudioDialog.tsx';
import React, { useState, useRef } from 'react';
import { FileText, Upload, Plus, Trash2, Eye, FileCode, File, Check, X, Sparkles } from 'lucide-react';
import { ContextDoc } from '../types/index.ts';

interface ContextDocManagerProps {
  docs: ContextDoc[];
  activeDocIds: string[];
  onToggleActiveDoc: (id: string) => void;
  onAddDoc: (doc: ContextDoc) => void;
  onRemoveDoc: (id: string) => void;
  onImportNarrationBrief?: (rawBrief: Record<string, unknown>, fileName: string) => Promise<void>;
}

export const ContextDocManager: React.FC<ContextDocManagerProps> = ({
  docs,
  activeDocIds,
  onToggleActiveDoc,
  onAddDoc,
  onRemoveDoc,
  onImportNarrationBrief,
}) => {
  const [selectedPreviewDoc, setSelectedPreviewDoc] = useState<ContextDoc | null>(null);
  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const [newDocName, setNewDocName] = useState('');
  const [newDocType, setNewDocType] = useState<'markdown' | 'json' | 'text'>('markdown');
  const [newDocContent, setNewDocContent] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const extension = file.name.split('.').pop()?.toLowerCase() || '';

      if (extension === 'pdf') {
        // Read as base64 for Gemini multimodal input
        const reader = new FileReader();
        reader.onload = () => {
          const base64Url = reader.result as string;
          // strip "data:application/pdf;base64,"
          const base64Data = base64Url.split(',')[1] || '';
          const newDoc: ContextDoc = {
            id: `doc_pdf_${Date.now()}_${i}`,
            name: file.name,
            type: 'pdf',
            mimeType: 'application/pdf',
            base64Data,
            size: file.size,
            description: `Uploaded PDF campaign document (${Math.round(file.size / 1024)} KB)`,
          };
          onAddDoc(newDoc);
        };
        reader.readAsDataURL(file);
      } else {
        // Read text, markdown, or json
        const text = await file.text();
        let detectedType: 'markdown' | 'json' | 'text' = 'text';
        if (extension === 'md' || extension === 'markdown') detectedType = 'markdown';
        else if (extension === 'json') detectedType = 'json';

        if (detectedType === 'json' && onImportNarrationBrief) {
          let parsed: unknown = null;
          try {
            parsed = JSON.parse(text);
          } catch {
            parsed = null;
          }
          if (
            parsed &&
            typeof parsed === 'object' &&
            !Array.isArray(parsed) &&
            (parsed as Record<string, unknown>).format === 'rw.narration-brief/1'
          ) {
            await onImportNarrationBrief(parsed as Record<string, unknown>, file.name);
            continue;
          }
        }

        const newDoc: ContextDoc = {
          id: `doc_text_${Date.now()}_${i}`,
          name: file.name,
          type: detectedType,
          content: text,
          size: file.size,
          description: `Uploaded ${detectedType.toUpperCase()} document`,
        };
        onAddDoc(newDoc);
      }
    }

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleCreateCustomDoc = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDocName.trim() || !newDocContent.trim()) return;

    const formattedName = newDocName.endsWith(`.${newDocType === 'markdown' ? 'md' : newDocType}`)
      ? newDocName
      : `${newDocName}.${newDocType === 'markdown' ? 'md' : newDocType}`;

    const newDoc: ContextDoc = {
      id: `doc_custom_${Date.now()}`,
      name: formattedName,
      type: newDocType,
      content: newDocContent,
      description: `Custom Realmweaver DM lore note`,
    };

    onAddDoc(newDoc);
    setIsCreatingNew(false);
    setNewDocName('');
    setNewDocContent('');
  };

  const getDocIcon = (type: ContextDoc['type']) => {
    switch (type) {
      case 'pdf':
        return <File className="w-4 h-4 text-red-400" />;
      case 'json':
        return <FileCode className="w-4 h-4 text-amber-400" />;
      case 'markdown':
      default:
        return <FileText className="w-4 h-4 text-sky-400" />;
    }
  };

  return (
    <div className="bg-[#121520] border border-slate-800 rounded-xl p-4 shadow-md">
      <div className="flex flex-col gap-3 md:flex-row md:items-center justify-between mb-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-md bg-amber-500/10 text-amber-400 flex items-center justify-center text-xs font-bold">
              1
            </span>
            <h2 className="font-cinzel text-base font-bold text-slate-100">
              Context Documents & Lore
            </h2>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Attach RPG lore, PDF encounter modules, Obsidian notes, or JSON stat blocks to ground the performance.
          </p>
        </div>

        <div className="flex flex-wrap shrink-0 items-center gap-2">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileUpload}
            accept=".pdf,.md,.markdown,.json,.txt"
            multiple
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-amber-200 bg-amber-950/40 hover:bg-amber-900/50 border border-amber-700/50 rounded-lg transition-colors cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 text-amber-400" />
            <span>Upload PDF / MD / JSON</span>
          </button>

          <button
            type="button"
            onClick={() => setIsCreatingNew(true)}
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Note</span>
          </button>
        </div>
      </div>

      {/* Docs List */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
        {docs.map((doc) => {
          const isActive = activeDocIds.includes(doc.id);
          return (
            <div
              key={doc.id}
              className={`group relative flex flex-col justify-between p-3 rounded-lg border text-left transition-all ${
                isActive
                  ? 'bg-amber-950/20 border-amber-600/50 shadow-sm shadow-amber-950/40'
                  : 'bg-slate-900/50 border-slate-800/80 hover:border-slate-700'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 overflow-hidden">
                    {getDocIcon(doc.type)}
                    <button
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => onToggleActiveDoc(doc.id)}
                      className="text-xs font-medium text-slate-200 truncate cursor-pointer hover:text-amber-200"
                      title={doc.name}
                    >
                      {doc.name}
                    </button>
                  </div>

                  <span className="text-[10px] uppercase font-mono px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-700">
                    {doc.type}
                  </span>
                </div>

                <p className="text-[11px] text-slate-400 mt-1 line-clamp-2">
                  {doc.description || (doc.content ? doc.content.slice(0, 100) : 'Context document payload')}
                </p>
              </div>

              {/* Bottom bar of card */}
              <div className="flex items-center justify-between mt-3 pt-2 border-t border-slate-800/60 text-xs">
                <button
                  type="button"
                  onClick={() => onToggleActiveDoc(doc.id)}
                  aria-label={`${isActive ? 'Active in Prompt' : 'Excluded'} — ${doc.name}`}
                  aria-pressed={isActive}
                  className={`flex items-center min-h-7 gap-1 text-[11px] font-medium transition-colors cursor-pointer ${
                    isActive ? 'text-amber-400' : 'text-slate-400 hover:text-slate-300'
                  }`}
                >
                  <div
                    className={`w-3.5 h-3.5 rounded flex items-center justify-center border ${
                      isActive
                        ? 'bg-amber-500 border-amber-400 text-slate-950'
                        : 'border-slate-400 bg-slate-800'
                    }`}
                  >
                    {isActive && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                  </div>
                  <span>{isActive ? 'Active in Prompt' : 'Excluded'}</span>
                </button>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSelectedPreviewDoc(doc)}
                    className="p-1.5 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded transition-colors cursor-pointer"
                    aria-label={`Preview ${doc.name}`}
                    title="Preview Document Content"
                  >
                    <Eye className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onRemoveDoc(doc.id)}
                    className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-red-950/30 rounded transition-colors cursor-pointer"
                    aria-label={`Remove ${doc.name}`}
                    title="Remove Document"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {docs.length === 0 && (
        <div className="py-8 text-center border border-dashed border-slate-800 rounded-lg">
          <FileText className="w-8 h-8 text-slate-600 mx-auto mb-2" />
          <p className="text-xs text-slate-400">No context documents loaded.</p>
          <p className="text-[11px] text-slate-400 mt-1">Upload a PDF encounter module or Obsidian note.</p>
        </div>
      )}

      {/* Preview Modal */}
      {selectedPreviewDoc && (
        <StudioDialog labelledBy="preview-heading" onClose={() => setSelectedPreviewDoc(null)}>
          <div className="bg-[#131622] border border-slate-700 rounded-xl max-w-2xl w-full max-h-[80vh] flex flex-col shadow-2xl">
            <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                {getDocIcon(selectedPreviewDoc.type)}
                <div>
                  <h3 id="preview-heading" className="break-all font-semibold text-sm text-slate-100">{selectedPreviewDoc.name}</h3>
                  <p className="text-[11px] text-slate-400">{selectedPreviewDoc.description}</p>
                </div>
              </div>
              <button
                aria-label="Close preview"
                onClick={() => setSelectedPreviewDoc(null)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div tabIndex={0} role="region" aria-label="Source preview" className="p-5 overflow-y-auto flex-1 font-mono text-xs text-slate-300 whitespace-pre-wrap leading-relaxed bg-[#0c0e16]">
              {selectedPreviewDoc.type === 'pdf' ? (
                <div className="text-center py-10 space-y-3">
                  <File className="w-12 h-12 text-red-400 mx-auto opacity-80" />
                  <p className="text-sm font-sans font-medium text-slate-200">
                    PDF Attached for Gemini 3.8 Multimodal Analysis
                  </p>
                  <p className="text-xs font-sans text-slate-400 max-w-md mx-auto">
                    Gemini 3.8 Flash reads this PDF directly as an inline data payload to extract rooms, NPC stat blocks, and lore references during dramatic script generation.
                  </p>
                </div>
              ) : (
                selectedPreviewDoc.content
              )}
            </div>

            <div className="px-5 py-3 border-t border-slate-800 flex justify-end">
              <button
                onClick={() => setSelectedPreviewDoc(null)}
                className="px-4 py-1.5 text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg"
              >
                Close
              </button>
            </div>
          </div>
        </StudioDialog>
      )}

      {/* Create Custom Note Modal */}
      {isCreatingNew && (
        <StudioDialog labelledBy="new-note-heading" onClose={() => setIsCreatingNew(false)} compact>
          <form
            onSubmit={handleCreateCustomDoc}
            className="bg-[#131622] border border-slate-700 rounded-xl max-w-xl w-full flex flex-col shadow-2xl"
          >
            <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
              <h3 id="new-note-heading" className="font-cinzel text-sm font-bold text-amber-200">Add RPG Context Note</h3>
              <button
                type="button"
                aria-label="Close new note"
                onClick={() => setIsCreatingNew(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div>
                <label htmlFor="note-name" className="block text-xs font-medium text-slate-300 mb-1">
                  Document Title / File Name
                </label>
                <input
                  type="text"
                  id="note-name"
                  value={newDocName}
                  onChange={(e) => setNewDocName(e.target.value)}
                  placeholder="e.g. Tomb_of_Dar_Goon_Trap_Room.md"
                  className="w-full bg-[#0c0e16] border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-100 placeholder-slate-400 focus:outline-none focus:border-amber-500"
                  required
                />
              </div>

              <div>
                <p className="block text-xs font-medium text-slate-300 mb-1">Format</p>
                <div className="flex flex-wrap gap-2">
                  {(['markdown', 'json', 'text'] as const).map((type) => (
                    <button
                      key={type}
                      type="button"
                      aria-pressed={newDocType === type}
                      onClick={() => setNewDocType(type)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                        newDocType === type
                          ? 'bg-amber-950/40 border-amber-600 text-amber-300'
                          : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {type.toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="note-content" className="block text-xs font-medium text-slate-300 mb-1">
                  Lore / Encounter Content (Obsidian Markdown or JSON)
                </label>
                <textarea
                  id="note-content"
                  value={newDocContent}
                  onChange={(e) => setNewDocContent(e.target.value)}
                  rows={8}
                  placeholder="# Encounter Notes&#10;- NPC: Boblin the Goblin&#10;- Goal: Defend the rusted tin throne&#10;- Death cue: Sputtering and fading away..."
                  className="w-full bg-[#0c0e16] border border-slate-700 rounded-lg p-3 font-mono text-xs text-slate-100 placeholder-slate-400 focus:outline-none focus:border-amber-500"
                  required
                />
              </div>
            </div>

            <div className="px-5 py-3 border-t border-slate-800 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsCreatingNew(false)}
                className="px-3 py-1.5 text-xs text-slate-300 hover:bg-slate-800 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 text-xs font-medium bg-amber-600 hover:bg-amber-500 text-slate-950 font-bold rounded-lg transition-colors cursor-pointer"
              >
                Save Context Note
              </button>
            </div>
          </form>
        </StudioDialog>
      )}
    </div>
  );
};
