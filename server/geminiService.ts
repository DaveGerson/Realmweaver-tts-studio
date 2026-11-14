import { GoogleGenAI, Type } from '@google/genai';
import { pcmToWav } from './wavHelper.ts';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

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
  voiceName: 'Puck' | 'Charon' | 'Kore' | 'Fenrir' | 'Zephyr';
  style: string;
  role?: string;
  description?: string;
  isCustom?: boolean;
}

export interface ScriptGenerationResult {
  transcript: string;
  speaker: {
    name: string;
    voiceName: 'Puck' | 'Charon' | 'Kore' | 'Fenrir' | 'Zephyr';
    style: string;
    role: string;
    pacing: string;
  };
  secondarySpeaker?: {
    name: string;
    voiceName: 'Puck' | 'Charon' | 'Kore' | 'Fenrir' | 'Zephyr';
    style: string;
  };
  soundscapeNotes: string;
  contextRelevance: string;
  characterIntent: string;
  suggestedTags: string[];
}

export async function generateDramaticScript(params: {
  contextDocs: ContextDoc[];
  instructions: string;
  optionalText?: string;
  narrator?: NarratorConfig | null;
  dramaticTone?: string;
}): Promise<ScriptGenerationResult> {
  const { contextDocs, instructions, optionalText, narrator, dramaticTone } = params;

  const parts: any[] = [];

  // Add context documents
  for (const doc of contextDocs) {
    if (doc.type === 'pdf' && doc.base64Data) {
      parts.push({
        inlineData: {
          mimeType: doc.mimeType || 'application/pdf',
          data: doc.base64Data,
        },
      });
      parts.push({
        text: `[Context Document: ${doc.name} (PDF format attached above)]`,
      });
    } else if (doc.content) {
      parts.push({
        text: `[Context Document: ${doc.name} (${doc.type})]\n${doc.content}\n`,
      });
    }
  }

  // Add DM instructions & optional raw text
  let promptText = `### Game Master Audio Direction Request:\n`;
  promptText += `Instructions / Scene Direction: ${instructions || 'Transform into a dramatic voice performance'}\n`;
  if (optionalText?.trim()) {
    promptText += `Optional Raw Dialogue/Notes provided by DM:\n"""${optionalText.trim()}"""\n`;
  }
  if (narrator) {
    promptText += `Selected Speaker/Narrator: ${narrator.name} (${narrator.role || 'Narrator'})\n`;
    promptText += `Preferred Voice: ${narrator.voiceName}\n`;
    promptText += `Voice Style Cue: ${narrator.style}\n`;
  }
  if (dramaticTone) {
    promptText += `Dramatic Tone / Atmosphere: ${dramaticTone}\n`;
  }

  promptText += `
You are the voice director for Realmweaver, a tabletop RPG studio. Your goal is to transform the provided context docs, instructions, and optional text into a finely tuned Gemini 3.8 dramatic speech transcript.

CRITICAL TRANSCRIPT FORMATTING RULES:
1. Turn raw text into expressive performance text with embedded vocal bursts and dramatic narration notes.
2. Embed realistic vocal burst tokens in angle brackets where emotionally apt:
   <cackle>, <argh>, <gasp>, <cough>, <sigh>, <sob>, <snort>, <laugh>, <whisper>, <growl>, <wheeze>, <pant>, <groan>, <shiver>
3. Embed detailed stage direction and delivery notes inside angle brackets:
   e.g. <said with comedic timing as if hit by an arrow>, <with a sad introspective almost remorseful tone as boblin the goblin lays down to die>, <coughing and sputtering as they say their last words. The last word is said as goblin slowly fades away this is their last sentence.>
4. Use conversational backchanneling tokens where appropriate: |yeah|, |mhm|, |uh-huh|.
5. Spoken character dialogue should be enclosed in quotes ("...").
6. The output transcript MUST closely match the dramatic cadence of the example:
   <cackle> "Not this time adventurers" <said with comedic timing as if hit by an arrow> <argh> "Fuck, you got me... <with a sad introspective almost remorseful tone as boblin the goblin lays down to die>all my dreams... now drifting away into dust. <coughing and sputtering as they say their last words. The last word is said as goblin slowly fades away this is their last sentence.> The throne of Dar Goon was meant to be mine!"

Select the most fitting Google prebuilt voice ('Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr'):
- Puck: Youthful, mischievous, theatrical, raspy goblin, imp, rogue, energetic minion
- Charon: Deep, solemn, hollow, ancient lich, elder necromancer, doomed titan
- Kore: Warm, resonant, animated, tavern bard, queen, empathetic narrator
- Fenrir: Gruff, commanding, gravelly orc, grizzled dwarf, weathered warrior
- Zephyr: Whispering, calm, mysterious, ethereal oracle, celestial, elusive stalker

Return valid JSON adhering to the schema.
`;

  parts.push({ text: promptText });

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

export async function createNarratorPersona(params: {
  conceptPrompt: string;
  contextDocs?: ContextDoc[];
}): Promise<NarratorConfig> {
  const { conceptPrompt, contextDocs = [] } = params;
  const parts: any[] = [];

  for (const doc of contextDocs) {
    if (doc.type === 'pdf' && doc.base64Data) {
      parts.push({
        inlineData: {
          mimeType: doc.mimeType || 'application/pdf',
          data: doc.base64Data,
        },
      });
      parts.push({
        text: `[Context Document: ${doc.name}]`,
      });
    } else if (doc.content) {
      parts.push({
        text: `[Context Document: ${doc.name}]\n${doc.content}\n`,
      });
    }
  }

  const promptText = `
Design an unforgettable tabletop RPG voice narrator or character persona for speech synthesis based on this concept:
"${conceptPrompt || 'Create a unique RPG narrator or character based on the context docs'}"

Map them to one of the 5 prebuilt Gemini voices:
- 'Puck' (High energy, raspy, theatrical, comedic, mischievous, goblin, rogue)
- 'Charon' (Deep, resonant, grave, melancholic, ancient, necromancer, eldritch)
- 'Kore' (Warm, articulate, spirited, tavern keeper, bard, sovereign, narrator)
- 'Fenrir' (Gravelly, gruff, battle-hardened, dwarf, warrior, pirate)
- 'Zephyr' (Ethereal, whispered, mystical, serene, mysterious oracle)

Provide:
1. Character Name
2. Role / Tagline
3. Description
4. The exact chosen voiceName (Puck, Charon, Kore, Fenrir, or Zephyr)
5. Fine-tuned style instruction for Gemini TTS speechMetadata (e.g. "Raspy, wheezing goblin with erratic emotional swings between arrogant grandstanding and weeping cowardice")
`;

  parts.push({ text: promptText });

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

export async function synthesizeGeminiSpeech(params: {
  transcript: string;
  speakerName: string;
  voiceName: 'Puck' | 'Charon' | 'Kore' | 'Fenrir' | 'Zephyr';
  style: string;
  secondarySpeaker?: {
    speakerName: string;
    voiceName: 'Puck' | 'Charon' | 'Kore' | 'Fenrir' | 'Zephyr';
    style: string;
  };
}): Promise<{
  audioBase64: string;
  mimeType: string;
  durationEstimateSec: number;
}> {
  const { transcript, speakerName, voiceName, style, secondarySpeaker } = params;

  // Multi-speaker or Single speaker
  if (secondarySpeaker && secondarySpeaker.speakerName) {
    // Dual speaker mode with gemini-3.8-flash-tts
    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash-tts',
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: transcript,
              speechMetadata: {
                speaker: speakerName,
                style: style || 'Dramatic theatrical RPG performance',
              },
            },
          ],
        },
      ],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          multiSpeakerVoiceConfig: {
            speakerVoiceConfigs: [
              {
                speaker: speakerName,
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName: voiceName || 'Puck' },
                },
              },
              {
                speaker: secondarySpeaker.speakerName,
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName: secondarySpeaker.voiceName || 'Kore' },
                },
              },
            ],
          },
        },
      },
    });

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

  // Single speaker flagship TTS
  const response = await ai.models.generateContent({
    model: 'gemini-3.8-flash-tts',
    contents: [
      {
        role: 'user',
        parts: [
          {
            text: transcript,
            speechMetadata: {
              speaker: speakerName || 'Narrator',
              style: style || 'Dramatic theatrical RPG performance',
            },
          },
        ],
      },
    ],
    config: {
      responseModalities: ['AUDIO'],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName: voiceName || 'Puck' },
        },
      },
    },
  });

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
