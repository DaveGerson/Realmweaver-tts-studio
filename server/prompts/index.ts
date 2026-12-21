import type { Part } from '@google/genai';
import { loadTemplate } from './template.ts';
import type { VoiceName } from '../../shared/voices.ts';
import { buildSpeechRequest, type SpeechRequest } from './speech.v1.ts';

// Active versions are explicit. Adding a candidate file never promotes it.
export const templates = {
  script: { file: 'script.v1.md', fields: ['instructions', 'details'] },
  persona: { file: 'persona.v1.md', fields: ['concept'] },
} as const;
const script = loadTemplate(templates.script);
const persona = loadTemplate(templates.persona);
export { buildSpeechRequest, type SpeechRequest, type VoiceName };

export interface ContextDoc {
  id: string;
  name: string;
  type: 'pdf' | 'markdown' | 'json' | 'text';
  content?: string;
  base64Data?: string;
  mimeType?: string;
}

export interface NarratorConfig {
  id: string;
  name: string;
  voiceName: VoiceName;
  style: string;
  role?: string;
  description?: string;
  isCustom?: boolean;
}

export interface ScriptRequest {
  contextDocs: ContextDoc[];
  instructions: string;
  optionalText?: string;
  narrator?: NarratorConfig | null;
  dramaticTone?: string;
}

export interface PersonaRequest {
  conceptPrompt: string;
  contextDocs?: ContextDoc[];
}

function contextParts(docs: ContextDoc[], task: 'script' | 'persona'): Part[] {
  const parts: Part[] = [];
  for (const doc of docs) {
    const label = `[Context Document: ${doc.name}`;
    if (doc.type === 'pdf' && doc.base64Data) {
      parts.push({
        inlineData: { mimeType: doc.mimeType || 'application/pdf', data: doc.base64Data },
      });
      parts.push({ text: label + (task === 'script' ? ' (PDF format attached above)]' : ']') });
    } else if (doc.content) {
      const format = task === 'script' ? ` (${doc.type})` : '';
      parts.push({ text: `${label}${format}]\n${doc.content}\n` });
    }
  }
  return parts;
}

export function buildScriptParts(params: ScriptRequest): Part[] {
  const { contextDocs, instructions, optionalText, narrator, dramaticTone } = params;
  const details: string[] = [];
  if (optionalText?.trim()) {
    details.push(`Optional Raw Dialogue/Notes provided by DM:\n"""${optionalText.trim()}"""`);
  }
  if (narrator) {
    details.push(
      `Selected Speaker/Narrator: ${narrator.name} (${narrator.role || 'Narrator'})`,
      `Preferred Voice: ${narrator.voiceName}`,
      `Voice Style Cue: ${narrator.style}`,
    );
  }
  if (dramaticTone) {
    details.push(`Dramatic Tone / Atmosphere: ${dramaticTone}`);
  }
  const text = script({
    instructions: instructions || 'Transform into a dramatic voice performance',
    details: details.length ? '\n' + details.join('\n') : '',
  });
  return [...contextParts(contextDocs, 'script'), { text }];
}

export function buildPersonaParts({ conceptPrompt, contextDocs = [] }: PersonaRequest): Part[] {
  const text = persona({
    concept: conceptPrompt || 'Create a unique RPG narrator or character based on the context docs',
  });
  // Keep the leading newline used by the original persona request.
  return [...contextParts(contextDocs, 'persona'), { text: '\n' + text }];
}
