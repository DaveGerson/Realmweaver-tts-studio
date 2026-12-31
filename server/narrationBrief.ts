import { VOICE_NAMES, type VoiceName } from '../shared/voices.ts';
import type { ContextDoc, NarratorConfig, ScriptGenerationResult } from '../src/types/index.ts';
import { isPlainObject } from './security.ts';

export const NARRATION_BRIEF_FORMAT = 'rw.narration-brief/1' as const;

export const NARRATION_KINDS = [
  'scene-narration',
  'npc-monologue',
  'voice-sheet',
  'briefing-recording',
] as const;
export type NarrationKind = (typeof NARRATION_KINDS)[number];

export const WORLD_AESTHETICS = [
  'eberron-arcane-industrial',
  'grounded-medieval',
  'gothic-noir',
  'feywild-luminous',
  'planar-mythic',
] as const;
export type WorldAesthetic = (typeof WORLD_AESTHETICS)[number];

export const VOICE_CAST_PROVIDERS = ['gemini', 'elevenlabs', 'custom'] as const;
export type VoiceCastProvider = (typeof VOICE_CAST_PROVIDERS)[number];

export interface NarrationVoiceCast {
  voiceName?: string;
  provider?: VoiceCastProvider;
  externalVoiceId?: string;
  locked?: boolean;
  ttsPrompt?: string;
}

export interface NarrationVoiceProfile {
  speaker: string;
  timbre: string;
  cadence: string;
  register: string;
  accentOrOrigin?: string;
  doNot?: string[];
  voiceCast?: NarrationVoiceCast;
}

export interface NarrationSegment {
  id: string;
  text: string;
  delivery?: string;
  pauseAfterMs?: number;
  sfxCue?: string;
  hidden?: boolean;
}

export interface NarrationSpec {
  version: 1;
  slug: string;
  title: string;
  kind: NarrationKind;
  worldAesthetic?: WorldAesthetic;
  mood?: string;
  voiceProfile: NarrationVoiceProfile;
  pronunciations?: Record<string, string>;
  directorNotes?: string;
  segments: NarrationSegment[];
  gmNotes?: string;
}

export interface NarrationBriefEnvelope {
  format: typeof NARRATION_BRIEF_FORMAT;
  narration: NarrationSpec;
}

export interface NarrationBriefImportSuccess {
  ok: true;
  brief: NarrationBriefEnvelope;
  script: ScriptGenerationResult;
  narrator: NarratorConfig;
  contextDoc: ContextDoc;
  instructions: string;
  warnings: string[];
}

export interface NarrationBriefImportFailure {
  ok: false;
  error: string;
}

export type NarrationBriefParseResult =
  | NarrationBriefImportSuccess
  | NarrationBriefImportFailure;

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MAX_SEGMENTS = 200;
const MAX_SEGMENT_TEXT_LEN = 4_000;
const MAX_TOTAL_TEXT_LEN = 100_000;
const MAX_PRONUNCIATIONS = 40;
const MAX_DO_NOT_ITEMS = 16;

const ENVELOPE_KEYS = new Set(['format', 'narration']);
const NARRATION_KEYS = new Set([
  'version',
  'slug',
  'title',
  'kind',
  'worldAesthetic',
  'mood',
  'voiceProfile',
  'pronunciations',
  'directorNotes',
  'segments',
  'gmNotes',
]);
const VOICE_PROFILE_KEYS = new Set([
  'speaker',
  'timbre',
  'cadence',
  'register',
  'accentOrOrigin',
  'doNot',
  'voiceCast',
]);
const VOICE_CAST_KEYS = new Set([
  'voiceName',
  'provider',
  'externalVoiceId',
  'locked',
  'ttsPrompt',
]);
const SEGMENT_KEYS = new Set([
  'id',
  'text',
  'delivery',
  'pauseAfterMs',
  'sfxCue',
  'hidden',
]);

function checkAllowedKeys(
  obj: Record<string, unknown>,
  allowed: Set<string>,
  label: string,
): string | null {
  for (const key of Object.keys(obj)) {
    if (!allowed.has(key)) {
      return `Unexpected field "${key}" in ${label}.`;
    }
  }
  return null;
}

function readRequiredString(
  obj: Record<string, unknown>,
  key: string,
  label: string,
  maxLen: number,
): { ok: true; value: string } | { ok: false; error: string } {
  const val = obj[key];
  if (typeof val !== 'string' || !val.trim()) {
    return { ok: false, error: `${label}.${key} must be a non-empty string.` };
  }
  if (val.length > maxLen) {
    return { ok: false, error: `${label}.${key} exceeds maximum length of ${maxLen} characters.` };
  }
  return { ok: true, value: val };
}

function readOptionalString(
  obj: Record<string, unknown>,
  key: string,
  label: string,
  maxLen: number,
  allowEmpty = true,
): { ok: true; value: string | undefined } | { ok: false; error: string } {
  if (!(key in obj) || obj[key] === undefined) {
    return { ok: true, value: undefined };
  }
  const val = obj[key];
  if (typeof val !== 'string') {
    return { ok: false, error: `${label}.${key} must be a string.` };
  }
  if (!allowEmpty && !val.trim()) {
    return { ok: false, error: `${label}.${key} must be a non-empty string.` };
  }
  if (val.length > maxLen) {
    return { ok: false, error: `${label}.${key} exceeds maximum length of ${maxLen} characters.` };
  }
  return { ok: true, value: val };
}

function isOneOf<T extends string>(value: unknown, list: readonly T[]): value is T {
  return typeof value === 'string' && (list as readonly string[]).includes(value);
}

/** Remove Obsidian wiki-link brackets while preserving spoken labels and TTS tags. */
function stripWikiLinks(text: string): string {
  return text.replace(/\[\[([^[\]|]+)\|([^[\]]+)\]\]/g, '$2').replace(/\[\[([^[\]]+)\]\]/g, '$1');
}

function buildVoiceStyle(profile: NarrationVoiceProfile): string {
  const parts = [
    profile.timbre.trim(),
    profile.cadence.trim(),
    profile.register.trim(),
    profile.accentOrOrigin?.trim() || '',
    profile.voiceCast?.ttsPrompt?.trim() || '',
  ].filter(Boolean);
  if (profile.doNot && profile.doNot.length > 0) {
    parts.push(`Avoid: ${profile.doNot.map((rule) => rule.trim()).filter(Boolean).join('; ')}`);
  }
  return parts.join('. ');
}

function buildInstructions(narration: NarrationSpec): string {
  const sections: string[] = [];

  if (narration.pronunciations && Object.keys(narration.pronunciations).length > 0) {
    const lines = Object.entries(narration.pronunciations).map(
      ([term, phonetic]) => `- ${term}: ${phonetic}`,
    );
    sections.push(`Pronunciations:\n${lines.join('\n')}`);
  }

  if (narration.directorNotes?.trim()) {
    sections.push(`Director Notes:\n${narration.directorNotes.trim()}`);
  }

  if (narration.voiceProfile.accentOrOrigin?.trim()) {
    sections.push(`Accent / Origin:\n${narration.voiceProfile.accentOrOrigin.trim()}`);
  }

  if (narration.voiceProfile.doNot && narration.voiceProfile.doNot.length > 0) {
    const rules = narration.voiceProfile.doNot
      .map((rule) => rule.trim())
      .filter(Boolean)
      .map((rule) => `- ${rule}`);
    if (rules.length > 0) {
      sections.push(`Delivery Constraints:\n${rules.join('\n')}`);
    }
  }

  return sections.join('\n\n');
}

export function parseNarrationBrief(raw: unknown): NarrationBriefParseResult {
  if (!isPlainObject(raw)) {
    return { ok: false, error: 'Narration brief must be a JSON object.' };
  }

  const envelopeKeyErr = checkAllowedKeys(raw, ENVELOPE_KEYS, 'narration brief');
  if (envelopeKeyErr) return { ok: false, error: envelopeKeyErr };

  if (raw.format !== NARRATION_BRIEF_FORMAT) {
    return {
      ok: false,
      error: `Narration brief format must be "${NARRATION_BRIEF_FORMAT}".`,
    };
  }

  if (!isPlainObject(raw.narration)) {
    return { ok: false, error: 'Narration brief must include a "narration" object.' };
  }
  const narObj = raw.narration;
  const narKeyErr = checkAllowedKeys(narObj, NARRATION_KEYS, 'narration');
  if (narKeyErr) return { ok: false, error: narKeyErr };

  if (narObj.version !== 1 || typeof narObj.version !== 'number' || !Number.isInteger(narObj.version)) {
    return { ok: false, error: 'narration.version must be integer 1.' };
  }

  const slugRes = readRequiredString(narObj, 'slug', 'narration', 80);
  if (!slugRes.ok) return slugRes;
  if (!SLUG_RE.test(slugRes.value)) {
    return {
      ok: false,
      error: 'narration.slug must be lowercase kebab-case (a-z, 0-9, hyphens).',
    };
  }

  const titleRes = readRequiredString(narObj, 'title', 'narration', 200);
  if (!titleRes.ok) return titleRes;

  if (!isOneOf(narObj.kind, NARRATION_KINDS)) {
    return {
      ok: false,
      error: `narration.kind must be one of: ${NARRATION_KINDS.join(', ')}.`,
    };
  }

  let worldAesthetic: WorldAesthetic | undefined;
  if ('worldAesthetic' in narObj && narObj.worldAesthetic !== undefined) {
    if (!isOneOf(narObj.worldAesthetic, WORLD_AESTHETICS)) {
      return {
        ok: false,
        error: `narration.worldAesthetic must be one of: ${WORLD_AESTHETICS.join(', ')}.`,
      };
    }
    worldAesthetic = narObj.worldAesthetic;
  }

  const moodRes = readOptionalString(narObj, 'mood', 'narration', 120);
  if (!moodRes.ok) return moodRes;

  const directorNotesRes = readOptionalString(narObj, 'directorNotes', 'narration', 4_000);
  if (!directorNotesRes.ok) return directorNotesRes;

  const gmNotesRes = readOptionalString(narObj, 'gmNotes', 'narration', 12_000);
  if (!gmNotesRes.ok) return gmNotesRes;

  if (!isPlainObject(narObj.voiceProfile)) {
    return { ok: false, error: 'narration.voiceProfile must be an object.' };
  }
  const vpObj = narObj.voiceProfile;
  const vpKeyErr = checkAllowedKeys(vpObj, VOICE_PROFILE_KEYS, 'narration.voiceProfile');
  if (vpKeyErr) return { ok: false, error: vpKeyErr };

  const speakerRes = readRequiredString(vpObj, 'speaker', 'narration.voiceProfile', 120);
  if (!speakerRes.ok) return speakerRes;
  const timbreRes = readRequiredString(vpObj, 'timbre', 'narration.voiceProfile', 240);
  if (!timbreRes.ok) return timbreRes;
  const cadenceRes = readRequiredString(vpObj, 'cadence', 'narration.voiceProfile', 240);
  if (!cadenceRes.ok) return cadenceRes;
  const registerRes = readRequiredString(vpObj, 'register', 'narration.voiceProfile', 240);
  if (!registerRes.ok) return registerRes;
  const accentRes = readOptionalString(vpObj, 'accentOrOrigin', 'narration.voiceProfile', 240);
  if (!accentRes.ok) return accentRes;

  let doNot: string[] | undefined;
  if ('doNot' in vpObj && vpObj.doNot !== undefined) {
    if (!Array.isArray(vpObj.doNot)) {
      return { ok: false, error: 'narration.voiceProfile.doNot must be an array of strings.' };
    }
    if (vpObj.doNot.length > MAX_DO_NOT_ITEMS) {
      return {
        ok: false,
        error: `narration.voiceProfile.doNot must contain at most ${MAX_DO_NOT_ITEMS} items.`,
      };
    }
    doNot = [];
    for (let i = 0; i < vpObj.doNot.length; i++) {
      const rule = vpObj.doNot[i];
      if (typeof rule !== 'string' || !rule.trim() || rule.length > 240) {
        return {
          ok: false,
          error: `narration.voiceProfile.doNot[${i}] must be a non-empty string up to 240 characters.`,
        };
      }
      doNot.push(rule);
    }
  }

  let voiceCast: NarrationVoiceCast | undefined;
  if ('voiceCast' in vpObj && vpObj.voiceCast !== undefined) {
    if (!isPlainObject(vpObj.voiceCast)) {
      return { ok: false, error: 'narration.voiceProfile.voiceCast must be an object.' };
    }
    const vcObj = vpObj.voiceCast;
    const vcKeyErr = checkAllowedKeys(vcObj, VOICE_CAST_KEYS, 'narration.voiceProfile.voiceCast');
    if (vcKeyErr) return { ok: false, error: vcKeyErr };

    const vcVoiceNameRes = readOptionalString(
      vcObj,
      'voiceName',
      'narration.voiceProfile.voiceCast',
      80,
      false,
    );
    if (!vcVoiceNameRes.ok) return vcVoiceNameRes;

    let provider: VoiceCastProvider | undefined;
    if ('provider' in vcObj && vcObj.provider !== undefined) {
      if (!isOneOf(vcObj.provider, VOICE_CAST_PROVIDERS)) {
        return {
          ok: false,
          error: `narration.voiceProfile.voiceCast.provider must be one of: ${VOICE_CAST_PROVIDERS.join(', ')}.`,
        };
      }
      provider = vcObj.provider;
    }

    const externalVoiceIdRes = readOptionalString(
      vcObj,
      'externalVoiceId',
      'narration.voiceProfile.voiceCast',
      120,
      false,
    );
    if (!externalVoiceIdRes.ok) return externalVoiceIdRes;

    let locked: boolean | undefined;
    if ('locked' in vcObj && vcObj.locked !== undefined) {
      if (typeof vcObj.locked !== 'boolean') {
        return { ok: false, error: 'narration.voiceProfile.voiceCast.locked must be a boolean.' };
      }
      locked = vcObj.locked;
    }

    const ttsPromptRes = readOptionalString(
      vcObj,
      'ttsPrompt',
      'narration.voiceProfile.voiceCast',
      600,
    );
    if (!ttsPromptRes.ok) return ttsPromptRes;

    voiceCast = {
      ...(vcVoiceNameRes.value !== undefined ? { voiceName: vcVoiceNameRes.value } : {}),
      ...(provider !== undefined ? { provider } : {}),
      ...(externalVoiceIdRes.value !== undefined ? { externalVoiceId: externalVoiceIdRes.value } : {}),
      ...(locked !== undefined ? { locked } : {}),
      ...(ttsPromptRes.value !== undefined ? { ttsPrompt: ttsPromptRes.value } : {}),
    };
  }

  let pronunciations: Record<string, string> | undefined;
  if ('pronunciations' in narObj && narObj.pronunciations !== undefined) {
    if (!isPlainObject(narObj.pronunciations)) {
      return { ok: false, error: 'narration.pronunciations must be an object mapping terms to phonetic hints.' };
    }
    const entries = Object.entries(narObj.pronunciations);
    if (entries.length > MAX_PRONUNCIATIONS) {
      return {
        ok: false,
        error: `narration.pronunciations must contain at most ${MAX_PRONUNCIATIONS} entries.`,
      };
    }
    pronunciations = {};
    for (const [term, phonetic] of entries) {
      if (!term.trim() || term.length > 120) {
        return { ok: false, error: 'narration.pronunciations keys must be non-empty strings up to 120 characters.' };
      }
      if (typeof phonetic !== 'string' || !phonetic.trim() || phonetic.length > 200) {
        return {
          ok: false,
          error: `narration.pronunciations["${term}"] must be a non-empty string up to 200 characters.`,
        };
      }
      pronunciations[term] = phonetic;
    }
  }

  if (!Array.isArray(narObj.segments) || narObj.segments.length === 0) {
    return { ok: false, error: 'narration.segments must be a non-empty array.' };
  }
  if (narObj.segments.length > MAX_SEGMENTS) {
    return { ok: false, error: `narration.segments must contain at most ${MAX_SEGMENTS} segments.` };
  }

  const seenIds = new Set<string>();
  const allSegments: NarrationSegment[] = [];
  let totalTextLen = 0;

  for (let i = 0; i < narObj.segments.length; i++) {
    const rawSeg = narObj.segments[i];
    const segLabel = `narration.segments[${i}]`;
    if (!isPlainObject(rawSeg)) {
      return { ok: false, error: `${segLabel} must be an object.` };
    }
    const segKeyErr = checkAllowedKeys(rawSeg, SEGMENT_KEYS, segLabel);
    if (segKeyErr) return { ok: false, error: segKeyErr };

    const idRes = readRequiredString(rawSeg, 'id', segLabel, 80);
    if (!idRes.ok) return idRes;
    if (seenIds.has(idRes.value)) {
      return { ok: false, error: `${segLabel}.id "${idRes.value}" duplicates another segment ID.` };
    }
    seenIds.add(idRes.value);

    const textRes = readRequiredString(rawSeg, 'text', segLabel, MAX_SEGMENT_TEXT_LEN);
    if (!textRes.ok) return textRes;
    totalTextLen += textRes.value.length;
    if (totalTextLen > MAX_TOTAL_TEXT_LEN) {
      return {
        ok: false,
        error: `Narration brief total segment text exceeds ${MAX_TOTAL_TEXT_LEN.toLocaleString()} characters.`,
      };
    }

    const deliveryRes = readOptionalString(rawSeg, 'delivery', segLabel, 240);
    if (!deliveryRes.ok) return deliveryRes;

    let pauseAfterMs: number | undefined;
    if ('pauseAfterMs' in rawSeg && rawSeg.pauseAfterMs !== undefined) {
      if (
        typeof rawSeg.pauseAfterMs !== 'number' ||
        !Number.isInteger(rawSeg.pauseAfterMs) ||
        rawSeg.pauseAfterMs < 0 ||
        rawSeg.pauseAfterMs > 5_000
      ) {
        return {
          ok: false,
          error: `${segLabel}.pauseAfterMs must be an integer between 0 and 5000.`,
        };
      }
      pauseAfterMs = rawSeg.pauseAfterMs;
    }

    const sfxCueRes = readOptionalString(rawSeg, 'sfxCue', segLabel, 240);
    if (!sfxCueRes.ok) return sfxCueRes;

    let hidden: boolean | undefined;
    if ('hidden' in rawSeg && rawSeg.hidden !== undefined) {
      if (typeof rawSeg.hidden !== 'boolean') {
        return { ok: false, error: `${segLabel}.hidden must be a boolean.` };
      }
      hidden = rawSeg.hidden;
    }

    allSegments.push({
      id: idRes.value,
      text: textRes.value,
      ...(deliveryRes.value !== undefined ? { delivery: deliveryRes.value } : {}),
      ...(pauseAfterMs !== undefined ? { pauseAfterMs } : {}),
      ...(sfxCueRes.value !== undefined ? { sfxCue: sfxCueRes.value } : {}),
      ...(hidden !== undefined ? { hidden } : {}),
    });
  }

  const warnings: string[] = [];
  const visibleSegments = allSegments.filter((seg) => !seg.hidden);
  const hiddenCount = allSegments.length - visibleSegments.length;
  if (visibleSegments.length === 0) {
    return {
      ok: false,
      error: 'Narration brief contains no player-visible segments to narrate.',
    };
  }
  if (hiddenCount > 0) {
    warnings.push(
      `Omitted ${hiddenCount} hidden GM-only segment${hiddenCount === 1 ? '' : 's'} from the imported script and context document.`,
    );
  }
  if (gmNotesRes.value?.trim()) {
    warnings.push('Omitted gmNotes from the imported script, instructions, and context document.');
  }

  // Resolve Gemini Studio voice with warning fallback to 'Puck'.
  const requestedVoice = voiceCast?.voiceName?.trim();
  let voiceName: VoiceName = 'Puck';
  if (requestedVoice && isOneOf(requestedVoice, VOICE_NAMES)) {
    voiceName = requestedVoice;
  } else if (requestedVoice) {
    const providerLabel = voiceCast?.provider ? ` (provider: ${voiceCast.provider})` : '';
    warnings.push(
      `Voice "${requestedVoice}"${providerLabel} is not a supported Gemini Studio voice (${VOICE_NAMES.join(', ')}); defaulted to "Puck".`,
    );
  } else {
    warnings.push(
      `No Gemini Studio voice was specified in voiceProfile.voiceCast.voiceName; defaulted to "Puck".`,
    );
  }

  const voiceProfile: NarrationVoiceProfile = {
    speaker: speakerRes.value,
    timbre: timbreRes.value,
    cadence: cadenceRes.value,
    register: registerRes.value,
    ...(accentRes.value !== undefined ? { accentOrOrigin: accentRes.value } : {}),
    ...(doNot !== undefined ? { doNot } : {}),
    ...(voiceCast !== undefined ? { voiceCast } : {}),
  };

  // Player-safe sanitized envelope (no hidden segments, no gmNotes).
  const sanitizedNarration: NarrationSpec = {
    version: 1,
    slug: slugRes.value,
    title: titleRes.value,
    kind: narObj.kind,
    ...(worldAesthetic !== undefined ? { worldAesthetic } : {}),
    ...(moodRes.value !== undefined ? { mood: moodRes.value } : {}),
    voiceProfile,
    ...(pronunciations !== undefined ? { pronunciations } : {}),
    ...(directorNotesRes.value !== undefined ? { directorNotes: directorNotesRes.value } : {}),
    segments: visibleSegments,
  };
  const brief: NarrationBriefEnvelope = {
    format: NARRATION_BRIEF_FORMAT,
    narration: sanitizedNarration,
  };

  const combinedStyle = buildVoiceStyle(voiceProfile);

  const transcriptBlocks = visibleSegments.map((seg) => {
    const cleanText = stripWikiLinks(seg.text).trim();
    const delivery = seg.delivery?.trim();
    return delivery ? `[${delivery}] ${cleanText}` : cleanText;
  });
  const transcript = transcriptBlocks.join('\n\n');

  const seenDeliveries = new Set<string>();
  const suggestedTags: string[] = [];
  for (const seg of visibleSegments) {
    const cue = seg.delivery?.trim();
    if (cue && !seenDeliveries.has(cue)) {
      seenDeliveries.add(cue);
      suggestedTags.push(cue);
    }
  }

  const sfxCues = Array.from(
    new Set(
      visibleSegments
        .map((seg) => seg.sfxCue?.trim())
        .filter((cue): cue is string => Boolean(cue)),
    ),
  );
  const soundscapeParts = [
    moodRes.value?.trim() ? `Mood: ${moodRes.value.trim()}` : '',
    worldAesthetic ? `World aesthetic: ${worldAesthetic}` : '',
    directorNotesRes.value?.trim() || '',
    sfxCues.length > 0 ? `SFX cues: ${sfxCues.join('; ')}` : '',
  ].filter(Boolean);

  const script: ScriptGenerationResult = {
    transcript,
    speaker: {
      name: voiceProfile.speaker,
      voiceName,
      style: combinedStyle,
      role: sanitizedNarration.kind,
      pacing: voiceProfile.cadence,
    },
    soundscapeNotes: soundscapeParts.join('. '),
    contextRelevance: `Imported ${NARRATION_BRIEF_FORMAT} (${sanitizedNarration.slug})`,
    characterIntent: sanitizedNarration.title,
    ...(suggestedTags.length > 0 ? { suggestedTags } : {}),
  };

  const narratorMeta = [worldAesthetic, moodRes.value?.trim()].filter(Boolean).join(', ');
  const narrator: NarratorConfig = {
    id: `brief_${sanitizedNarration.slug}`,
    name: voiceProfile.speaker,
    role: sanitizedNarration.kind,
    voiceName,
    style: combinedStyle,
    description: narratorMeta
      ? `${sanitizedNarration.title} (${narratorMeta})`
      : sanitizedNarration.title,
    isCustom: true,
  };

  const content = JSON.stringify(brief, null, 2);
  const pronunciationSummary =
    pronunciations && Object.keys(pronunciations).length > 0
      ? ` — Pronunciations: ${Object.entries(pronunciations)
          .map(([term, phonetic]) => `${term} (${phonetic})`)
          .join(', ')}`
      : '';
  const contextDoc: ContextDoc = {
    id: `doc_brief_${sanitizedNarration.slug}`,
    name: `${sanitizedNarration.slug}.narration-brief.json`,
    type: 'json',
    content,
    size: Buffer.byteLength(content, 'utf8'),
    description: `${sanitizedNarration.title}${pronunciationSummary}`,
  };

  const instructions = buildInstructions(sanitizedNarration);

  return {
    ok: true,
    brief,
    script,
    narrator,
    contextDoc,
    instructions,
    warnings,
  };
}
