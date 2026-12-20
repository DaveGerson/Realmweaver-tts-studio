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

export async function generateDramaticScript(params: ScriptRequest): Promise<ScriptGenerationResult> {
  const parts = buildScriptParts(params);
  const response = await ai.models.generateContent({
    model: 'gemini-3.8-flash',
    contents: [{ role: 'user', parts }],
    config: {
      temperature: 0.85,
      responseMimeType: 'application/json',
      responseSchema: {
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
                description: 'Must be one of Puck, Charon, Kore, Fenrir, Zephyr',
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
              voiceName: { type: Type.STRING },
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
      },
    },
  });

  const text = response.text || '{}';
  const parsed = JSON.parse(text) as ScriptGenerationResult;
  return parsed;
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
            description: 'One of Puck, Charon, Kore, Fenrir, Zephyr',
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
  const validVoices = ['Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr'] as const;
  const voiceName = validVoices.includes(parsed.voiceName) ? parsed.voiceName : 'Puck';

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
