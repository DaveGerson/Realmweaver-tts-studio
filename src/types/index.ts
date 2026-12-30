export type VoiceName = 'Puck' | 'Charon' | 'Kore' | 'Fenrir' | 'Zephyr';

export interface ContextDoc {
  id: string;
  name: string;
  type: 'pdf' | 'markdown' | 'json' | 'text';
  content?: string;
  base64Data?: string;
  mimeType?: string;
  size?: number;
  description?: string;
}

export interface NarratorConfig {
  id: string;
  name: string;
  voiceName: VoiceName;
  style: string;
  role: string;
  description: string;
  isCustom?: boolean;
  avatarIcon?: string;
}

export interface ScriptSpeaker {
  name: string;
  voiceName: VoiceName;
  style: string;
  role: string;
  pacing?: string;
}

export interface ScriptGenerationResult {
  transcript: string;
  speaker: ScriptSpeaker;
  soundscapeNotes: string;
  contextRelevance: string;
  characterIntent: string;
  suggestedTags?: string[];
}

export interface AudioTake {
  id: string;
  takeNumber: number;
  timestamp: string;
  transcript: string;
  speakerName: string;
  voiceName: VoiceName;
  style: string;
  wavBlob: Blob;
  durationSec: number;
  notes?: string;
}
