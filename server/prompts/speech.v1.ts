import type { GenerateContentParameters } from '@google/genai';

export type VoiceName = 'Puck' | 'Charon' | 'Kore' | 'Fenrir' | 'Zephyr';

interface Speaker {
  speakerName: string;
  voiceName: VoiceName;
  style: string;
}

type SecondarySpeakerInput = Partial<Speaker> & { name?: string };

export interface SpeechRequest extends Speaker {
  transcript: string;
  secondarySpeaker?: SecondarySpeakerInput;
}

// Pass the edited transcript verbatim. Voice direction belongs in Gemini speech metadata.
export function buildSpeechRequest(params: SpeechRequest) {
  const { transcript, speakerName, voiceName, style, secondarySpeaker } = params;
  const secondName = (secondarySpeaker?.speakerName ?? secondarySpeaker?.name ?? '').trim();
  const second = secondName
    ? {
        speakerName: secondName,
        voiceName: secondarySpeaker?.voiceName || 'Kore',
        style: secondarySpeaker?.style || 'Dramatic',
      }
    : undefined;
  const voiceConfig = { prebuiltVoiceConfig: { voiceName: voiceName || 'Puck' } };
  const speechConfig = second
    ? {
        multiSpeakerVoiceConfig: {
          speakerVoiceConfigs: [
            { speaker: speakerName, voiceConfig },
            {
              speaker: second.speakerName,
              voiceConfig: { prebuiltVoiceConfig: { voiceName: second.voiceName || 'Kore' } },
            },
          ],
        },
      }
    : { voiceConfig };

  return {
    model: 'gemini-3.8-flash-tts',
    contents: [{
      role: 'user',
      parts: [{
        text: transcript,
        speechMetadata: {
          speaker: second ? speakerName : speakerName || 'Narrator',
          style: style || 'Dramatic theatrical RPG performance',
        },
      }],
    }],
    config: { responseModalities: ['AUDIO'], speechConfig },
  } satisfies GenerateContentParameters;
}
