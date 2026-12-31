import { GoogleGenAI, Type } from '@google/genai';
import {
  buildPersonaParts,
  buildScriptParts,
  buildSpeechRequest,
  type NarratorConfig,
  type PersonaRequest,
  type ScriptRequest,
  type SpeechRequest,
  type VoiceName,
} from './prompts/index.ts';
import { VOICE_NAMES, VOICE_LIST } from '../shared/voices.ts';
import { pcmToWav } from './wavHelper.ts';

export type { ContextDoc, NarratorConfig } from './prompts/index.ts';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

export interface ScriptGenerationResult {
  transcript: string;
  speaker: {
    name: string;
    voiceName: VoiceName;
    style: string;
    role: string;
    pacing: string;
  };
  secondarySpeaker?: {
    name: string;
    voiceName: VoiceName;
    style: string;
  };
  soundscapeNotes: string;
  contextRelevance: string;
  characterIntent: string;
  suggestedTags: string[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isVoiceName(value: unknown): value is VoiceName {
  return typeof value === 'string' && (VOICE_NAMES as readonly string[]).includes(value);
}

export function resolveVoiceName(value: unknown, fallback: VoiceName = 'Puck'): VoiceName {
  return isVoiceName(value) ? value : fallback;
}

export const SCRIPT_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    transcript: {
      type: Type.STRING,
      description: 'The dramatic speech transcript with vocal bursts <cackle>, delivery notes <said with comedic timing>, and spoken quotes',
    },
    speaker: {
      type: Type.OBJECT,
      properties: {
        name: { type: Type.STRING },
        voiceName: {
          type: Type.STRING,
          description: `Must be one of ${VOICE_LIST}`,
        },
        style: {
          type: Type.STRING,
          description: 'Detailed style prompt for Gemini TTS speechMetadata',
        },
        role: { type: Type.STRING },
        pacing: { type: Type.STRING },
      },
      required: ['name', 'voiceName', 'style', 'role', 'pacing'],
    },
    secondarySpeaker: {
      type: Type.OBJECT,
      properties: {
        name: { type: Type.STRING },
        voiceName: {
          type: Type.STRING,
          description: `Must be one of ${VOICE_LIST}`,
        },
        style: { type: Type.STRING },
      },
    },
    soundscapeNotes: {
      type: Type.STRING,
      description: 'Sensory background context for the DM (faint dripping water, bowstring twang, dying embers)',
    },
    contextRelevance: {
      type: Type.STRING,
      description: 'How this performance reflects the campaign lore and context documents',
    },
    characterIntent: {
      type: Type.STRING,
      description: 'The core dramatic objective and emotional turn of the character',
    },
    suggestedTags: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Key performance tags used in this transcript',
    },
  },
  required: ['transcript', 'speaker', 'soundscapeNotes', 'contextRelevance', 'characterIntent'],
};

export function parseScriptGenerationResult(rawText: string | undefined | null): ScriptGenerationResult {
  if (typeof rawText !== 'string' || !rawText.trim()) {
    throw new Error('Gemini returned an empty dramatic script response.');
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('Gemini returned invalid JSON for dramatic script.');
  }

  if (!isRecord(parsed)) {
    throw new Error('Gemini returned an invalid dramatic script payload.');
  }

  if (typeof parsed.transcript !== 'string' || !parsed.transcript.trim()) {
    throw new Error('Dramatic script response is missing a transcript.');
  }

  if (!isRecord(parsed.speaker)) {
    throw new Error('Dramatic script response is missing speaker metadata.');
  }

  const speaker = parsed.speaker;
  const result: ScriptGenerationResult = {
    transcript: parsed.transcript,
    speaker: {
      name: typeof speaker.name === 'string' && speaker.name.trim() ? speaker.name : 'Speaker',
      voiceName: resolveVoiceName(speaker.voiceName, 'Puck'),
      style:
        typeof speaker.style === 'string' && speaker.style.trim()
          ? speaker.style
          : 'Expressive theatrical RPG dialogue',
      role: typeof speaker.role === 'string' && speaker.role.trim() ? speaker.role : 'Narrator',
      pacing: typeof speaker.pacing === 'string' ? speaker.pacing : '',
    },
    soundscapeNotes: typeof parsed.soundscapeNotes === 'string' ? parsed.soundscapeNotes : '',
    contextRelevance: typeof parsed.contextRelevance === 'string' ? parsed.contextRelevance : '',
    characterIntent: typeof parsed.characterIntent === 'string' ? parsed.characterIntent : '',
    suggestedTags: Array.isArray(parsed.suggestedTags)
      ? parsed.suggestedTags.filter((tag): tag is string => typeof tag === 'string')
      : [],
  };

  if (parsed.secondarySpeaker !== undefined && parsed.secondarySpeaker !== null) {
    if (!isRecord(parsed.secondarySpeaker)) {
      throw new Error('Dramatic script response has invalid secondary speaker metadata.');
    }
    const secondary = parsed.secondarySpeaker;
    if (typeof secondary.name === 'string' && secondary.name.trim()) {
      result.secondarySpeaker = {
        name: secondary.name,
        voiceName: resolveVoiceName(secondary.voiceName, 'Kore'),
        style: typeof secondary.style === 'string' ? secondary.style : '',
      };
    }
  }

  return result;
}

export async function generateDramaticScript(params: ScriptRequest): Promise<ScriptGenerationResult> {
  const parts = buildScriptParts(params);
  const response = await ai.models.generateContent({
    model: 'gemini-3.8-flash',
    contents: [{ role: 'user', parts }],
    config: {
      temperature: 0.85,
      responseMimeType: 'application/json',
      responseSchema: SCRIPT_RESPONSE_SCHEMA,
    },
  });

  return parseScriptGenerationResult(response.text);
}

export async function createNarratorPersona(params: PersonaRequest): Promise<NarratorConfig> {
  const parts = buildPersonaParts(params);
  const response = await ai.models.generateContent({
    model: 'gemini-3.8-flash',
    contents: [{ role: 'user', parts }],
    config: {
      temperature: 0.8,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          role: { type: Type.STRING },
          description: { type: Type.STRING },
          voiceName: {
            type: Type.STRING,
            description: `One of ${VOICE_LIST}`,
          },
          style: {
            type: Type.STRING,
            description: 'Rich style guidance for Gemini 3.8 TTS speechMetadata',
          },
        },
        required: ['name', 'role', 'description', 'voiceName', 'style'],
      },
    },
  });

  const parsed = JSON.parse(response.text || '{}');
  const voiceName = resolveVoiceName(parsed.voiceName, 'Puck');

  return {
    id: `narrator_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    name: parsed.name || 'Custom Voice',
    voiceName,
    style: parsed.style || 'Expressive theatrical RPG dialogue',
    role: parsed.role || 'Narrator',
    description: parsed.description || '',
    isCustom: true,
  };
}

export async function synthesizeGeminiSpeech(params: SpeechRequest): Promise<{
  audioBase64: string;
  mimeType: string;
  durationEstimateSec: number;
}> {
  const response = await ai.models.generateContent(buildSpeechRequest(params));

  const rawData = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  if (!rawData) {
    throw new Error('Gemini TTS did not return audio data in response.');
  }

  const pcmBuffer = Buffer.from(rawData, 'base64');
  const wavBuffer = pcmToWav(pcmBuffer, 24000, 1, 16);
  const audioBase64 = wavBuffer.toString('base64');
  const durationEstimateSec = Math.max(1, Math.round(pcmBuffer.length / (24000 * 2)));

  return {
    audioBase64,
    mimeType: 'audio/wav',
    durationEstimateSec,
  };
}
