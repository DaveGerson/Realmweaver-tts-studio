import { GoogleGenAI, Type } from '@google/genai';
import {
  buildPersonaRequest,
  buildScriptRequest,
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

export interface GeminiClientLike {
  models: {
    generateContent: (params: any) => Promise<any>;
  };
}

export class ProviderValidationError extends Error {
  readonly code = 'INVALID_PROVIDER_OUTPUT';
  constructor(message: string) {
    super(message);
    this.name = 'ProviderValidationError';
  }
}

let cachedClient: GeminiClientLike | null = null;
let cachedApiKey: string | undefined;

export function getClient(injected?: GeminiClientLike): GeminiClientLike {
  if (injected) return injected;
  const apiKey = process.env.GEMINI_API_KEY;
  if (!cachedClient || cachedApiKey !== apiKey) {
    cachedApiKey = apiKey;
    cachedClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedClient;
}

export interface RetryOptions {
  timeoutMs: number;
  maxRetries?: number;
  baseDelayMs?: number;
}

const TRANSIENT_STATUS_CODES = new Set([408, 429, 500, 502, 503, 504]);

function isTransientError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const rec = err as Record<string, unknown>;
  const status = typeof rec.status === 'number'
    ? rec.status
    : typeof rec.statusCode === 'number'
      ? rec.statusCode
      : typeof rec.code === 'number'
        ? rec.code
        : undefined;
  if (status !== undefined) {
    return TRANSIENT_STATUS_CODES.has(status);
  }
  if (rec.name === 'AbortError' || rec.name === 'TimeoutError') return true;
  const code = typeof rec.code === 'string' ? rec.code : '';
  if (['ETIMEDOUT', 'ECONNRESET', 'ECONNREFUSED', 'EAI_AGAIN', 'UND_ERR_CONNECT_TIMEOUT'].includes(code)) {
    return true;
  }
  const msg = typeof rec.message === 'string' ? rec.message.toLowerCase() : '';
  return msg.includes('timeout') || msg.includes('network') || msg.includes('fetch failed');
}

export async function withTimeoutAndRetry<T>(
  fn: (signal: AbortSignal) => Promise<T>,
  { timeoutMs, maxRetries = 2, baseDelayMs = 250 }: RetryOptions,
): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const timeoutPromise = new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          const timeoutErr = new Error(`Provider request timed out after ${timeoutMs}ms`);
          timeoutErr.name = 'TimeoutError';
          controller.abort();
          reject(timeoutErr);
        }, timeoutMs);
      });
      return await Promise.race([fn(controller.signal), timeoutPromise]);
    } catch (err) {
      lastErr = err;
      if (attempt >= maxRetries || !isTransientError(err)) {
        throw err;
      }
      const delayMs = baseDelayMs * Math.pow(2, attempt);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    } finally {
      if (timer) clearTimeout(timer);
    }
  }
  throw lastErr;
}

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

function asValidVoice(value: unknown, fallback: VoiceName): VoiceName {
  return typeof value === 'string' && (VOICE_NAMES as readonly string[]).includes(value)
    ? (value as VoiceName)
    : fallback;
}

function asNonEmptyString(value: unknown, fallback = ''): string {
  return typeof value === 'string' && value.trim() ? value : fallback;
}

function parseJsonObject(text: string | undefined, label: string): Record<string, unknown> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text || '');
  } catch {
    throw new ProviderValidationError(`${label} returned malformed JSON.`);
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new ProviderValidationError(`${label} did not return a JSON object.`);
  }
  return parsed as Record<string, unknown>;
}

export function validateScriptResult(raw: unknown): ScriptGenerationResult {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new ProviderValidationError('Script response must be an object.');
  }
  const obj = raw as Record<string, unknown>;
  const transcript = typeof obj.transcript === 'string' ? obj.transcript.trim() : '';
  if (!transcript) {
    throw new ProviderValidationError('Script response is missing a non-empty transcript.');
  }
  const speakerRaw = obj.speaker && typeof obj.speaker === 'object' && !Array.isArray(obj.speaker)
    ? (obj.speaker as Record<string, unknown>)
    : {};
  const speaker = {
    name: asNonEmptyString(speakerRaw.name, 'Narrator'),
    voiceName: asValidVoice(speakerRaw.voiceName, 'Puck'),
    style: asNonEmptyString(speakerRaw.style, 'Dramatic theatrical RPG performance'),
    role: asNonEmptyString(speakerRaw.role, 'Narrator'),
    pacing: asNonEmptyString(speakerRaw.pacing, 'Balanced dramatic pacing'),
  };

  let secondarySpeaker: ScriptGenerationResult['secondarySpeaker'];
  if (obj.secondarySpeaker && typeof obj.secondarySpeaker === 'object' && !Array.isArray(obj.secondarySpeaker)) {
    const sec = obj.secondarySpeaker as Record<string, unknown>;
    const secName = typeof sec.name === 'string' ? sec.name.trim() : '';
    if (secName) {
      secondarySpeaker = {
        name: secName,
        voiceName: asValidVoice(sec.voiceName, 'Charon'),
        style: asNonEmptyString(sec.style, 'Dramatic'),
      };
    }
  }

  const suggestedTags = Array.isArray(obj.suggestedTags)
    ? obj.suggestedTags.filter((tag): tag is string => typeof tag === 'string')
    : [];

  return {
    transcript: obj.transcript as string,
    speaker,
    ...(secondarySpeaker ? { secondarySpeaker } : {}),
    soundscapeNotes: asNonEmptyString(obj.soundscapeNotes),
    contextRelevance: asNonEmptyString(obj.contextRelevance),
    characterIntent: asNonEmptyString(obj.characterIntent),
    suggestedTags,
  };
}

export function validatePersonaResult(raw: unknown): NarratorConfig {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new ProviderValidationError('Persona response must be an object.');
  }
  const parsed = raw as Record<string, unknown>;
  const voiceName = asValidVoice(parsed.voiceName, 'Puck');
  return {
    id: `narrator_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    name: asNonEmptyString(parsed.name, 'Custom Voice'),
    voiceName,
    style: asNonEmptyString(parsed.style, 'Expressive theatrical RPG dialogue'),
    role: asNonEmptyString(parsed.role, 'Narrator'),
    description: asNonEmptyString(parsed.description),
    isCustom: true,
  };
}

export interface ServiceOptions {
  client?: GeminiClientLike;
  timeoutMs?: number;
  maxRetries?: number;
  baseDelayMs?: number;
  onTelemetry?: (event: CallTelemetry) => void;
}

export interface CallTelemetry {
  operation: 'generate_script' | 'create_persona' | 'synthesize_speech';
  model: string;
  status: 'ok' | 'error';
  latencyMs: number;
  promptTokens: number;
  outputTokens: number;
  thoughtTokens: number;
  estimatedCostUsd: number;
  errorCode?: string;
}

export const MODEL_PRICING_PER_M: Readonly<Record<string, { input: number; output: number }>> = {
  'gemini-3.8-flash': { input: 0.3, output: 2.5 },
  'gemini-3.8-flash-tts': { input: 0.5, output: 10.0 },
  'gemini-2.5-flash-preview-tts': { input: 0.5, output: 10.0 },
};

function asTokenCount(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? Math.trunc(value) : 0;
}

export function extractUsage(response: any): {
  promptTokens: number;
  outputTokens: number;
  thoughtTokens: number;
} {
  const meta = response?.usageMetadata;
  return {
    promptTokens: asTokenCount(meta?.promptTokenCount),
    outputTokens: asTokenCount(meta?.candidatesTokenCount),
    thoughtTokens: asTokenCount(meta?.thoughtsTokenCount),
  };
}

export function estimateCostUsd(
  model: string,
  promptTokens: number,
  outputTokens: number,
  thoughtTokens = 0,
): number {
  const rates = MODEL_PRICING_PER_M[model];
  if (!rates) return 0;
  const usd = (promptTokens * rates.input + (outputTokens + thoughtTokens) * rates.output) / 1_000_000;
  return Math.round(usd * 1_000_000) / 1_000_000;
}

function errorCodeOf(err: unknown): string {
  if (err && typeof err === 'object') {
    const rec = err as Record<string, unknown>;
    if (typeof rec.code === 'string' && rec.code) return rec.code;
    if (typeof rec.status === 'number') return `HTTP_${rec.status}`;
    if (typeof rec.name === 'string' && rec.name) return rec.name;
  }
  return 'UNKNOWN_ERROR';
}

function emitTelemetry(event: CallTelemetry, onTelemetry?: (event: CallTelemetry) => void): void {
  if (onTelemetry) {
    onTelemetry(event);
    return;
  }
  console.info(JSON.stringify({ event: 'tts_studio.gemini_call', ...event }));
}

export async function generateDramaticScript(
  params: ScriptRequest,
  options: ServiceOptions = {},
): Promise<ScriptGenerationResult> {
  const model = 'gemini-3.8-flash';
  const startedAt = Date.now();
  const { systemInstruction, parts } = buildScriptRequest(params);
  const client = getClient(options.client);
  let response: any;
  try {
    response = await withTimeoutAndRetry(
      () =>
        client.models.generateContent({
          model,
          contents: [{ role: 'user', parts }],
        config: {
          systemInstruction,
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
          },
        },
      }),
      {
        timeoutMs: options.timeoutMs ?? 60_000,
        maxRetries: options.maxRetries ?? 2,
        baseDelayMs: options.baseDelayMs ?? 250,
      },
    );
    const parsed = parseJsonObject(response?.text, 'Script generator');
    const result = validateScriptResult(parsed);
    const usage = extractUsage(response);
    emitTelemetry(
      {
        operation: 'generate_script',
        model,
        status: 'ok',
        latencyMs: Math.max(0, Date.now() - startedAt),
        ...usage,
        estimatedCostUsd: estimateCostUsd(model, usage.promptTokens, usage.outputTokens, usage.thoughtTokens),
      },
      options.onTelemetry,
    );
    return result;
  } catch (err) {
    const usage = extractUsage(response);
    emitTelemetry(
      {
        operation: 'generate_script',
        model,
        status: 'error',
        latencyMs: Math.max(0, Date.now() - startedAt),
        ...usage,
        estimatedCostUsd: estimateCostUsd(model, usage.promptTokens, usage.outputTokens, usage.thoughtTokens),
        errorCode: errorCodeOf(err),
      },
      options.onTelemetry,
    );
    throw err;
  }
}

export async function createNarratorPersona(
  params: PersonaRequest,
  options: ServiceOptions = {},
): Promise<NarratorConfig> {
  const model = 'gemini-3.8-flash';
  const startedAt = Date.now();
  const { systemInstruction, parts } = buildPersonaRequest(params);
  const client = getClient(options.client);
  let response: any;
  try {
    response = await withTimeoutAndRetry(
      () =>
        client.models.generateContent({
          model,
          contents: [{ role: 'user', parts }],
          config: {
            systemInstruction,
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
        }),
      {
        timeoutMs: options.timeoutMs ?? 60_000,
        maxRetries: options.maxRetries ?? 2,
        baseDelayMs: options.baseDelayMs ?? 250,
      },
    );
    const parsed = parseJsonObject(response?.text, 'Persona generator');
    const result = validatePersonaResult(parsed);
    const usage = extractUsage(response);
    emitTelemetry(
      {
        operation: 'create_persona',
        model,
        status: 'ok',
        latencyMs: Math.max(0, Date.now() - startedAt),
        ...usage,
        estimatedCostUsd: estimateCostUsd(model, usage.promptTokens, usage.outputTokens, usage.thoughtTokens),
      },
      options.onTelemetry,
    );
    return result;
  } catch (err) {
    const usage = extractUsage(response);
    emitTelemetry(
      {
        operation: 'create_persona',
        model,
        status: 'error',
        latencyMs: Math.max(0, Date.now() - startedAt),
        ...usage,
        estimatedCostUsd: estimateCostUsd(model, usage.promptTokens, usage.outputTokens, usage.thoughtTokens),
        errorCode: errorCodeOf(err),
      },
      options.onTelemetry,
    );
    throw err;
  }
}

export async function synthesizeGeminiSpeech(
  params: SpeechRequest,
  options: ServiceOptions = {},
): Promise<{
  audioBase64: string;
  mimeType: string;
  durationEstimateSec: number;
}> {
  const startedAt = Date.now();
  const request = buildSpeechRequest(params);
  const model = typeof request?.model === 'string' ? request.model : 'gemini-3.8-flash-tts';
  const client = getClient(options.client);
  let response: any;
  try {
    response = await withTimeoutAndRetry(
      () => client.models.generateContent(request),
      {
        timeoutMs: options.timeoutMs ?? 90_000,
        maxRetries: options.maxRetries ?? 2,
        baseDelayMs: options.baseDelayMs ?? 250,
      },
    );

    const rawData = response?.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!rawData || typeof rawData !== 'string') {
      throw new ProviderValidationError('Gemini TTS did not return audio data.');
    }

    const pcmBuffer = Buffer.from(rawData, 'base64');
    const wavBuffer = pcmToWav(pcmBuffer, 24000, 1, 16);
    const audioBase64 = wavBuffer.toString('base64');
    const durationEstimateSec = Math.max(1, Math.round(pcmBuffer.length / (24000 * 2)));
    const usage = extractUsage(response);
    emitTelemetry(
      {
        operation: 'synthesize_speech',
        model,
        status: 'ok',
        latencyMs: Math.max(0, Date.now() - startedAt),
        ...usage,
        estimatedCostUsd: estimateCostUsd(model, usage.promptTokens, usage.outputTokens, usage.thoughtTokens),
      },
      options.onTelemetry,
    );

    return {
      audioBase64,
      mimeType: 'audio/wav',
      durationEstimateSec,
    };
  } catch (err) {
    const usage = extractUsage(response);
    emitTelemetry(
      {
        operation: 'synthesize_speech',
        model,
        status: 'error',
        latencyMs: Math.max(0, Date.now() - startedAt),
        ...usage,
        estimatedCostUsd: estimateCostUsd(model, usage.promptTokens, usage.outputTokens, usage.thoughtTokens),
        errorCode: errorCodeOf(err),
      },
      options.onTelemetry,
    );
    throw err;
  }
}
