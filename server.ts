import 'dotenv/config';
import { VOICE_NAMES, type VoiceName } from './shared/voices.ts';
import express, { type Request, type Response, type NextFunction } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import {
  generateDramaticScript,
  createNarratorPersona,
  synthesizeGeminiSpeech,
  ProviderValidationError,
} from './server/geminiService.ts';
import {
  loopbackGuard,
  isPlainObject,
  validateContextDocs,
  validateOptionalString,
  validateTranscript,
} from './server/security.ts';
import { parseNarrationBrief } from './server/narrationBrief.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export interface StudioService {
  generateDramaticScript: typeof generateDramaticScript;
  createNarratorPersona: typeof createNarratorPersona;
  synthesizeGeminiSpeech: typeof synthesizeGeminiSpeech;
}

const DEFAULT_SERVICE: StudioService = {
  generateDramaticScript,
  createNarratorPersona,
  synthesizeGeminiSpeech,
};

function safeApiError(res: Response, err: unknown, label: string, fallback: string): void {
  console.error(`Error ${label}:`, err);
  if (err instanceof ProviderValidationError) {
    res.status(502).json({
      success: false,
      error: 'The AI provider returned an unexpected response format. Please try again.',
      code: err.code,
    });
    return;
  }
  const status = typeof (err as any)?.status === 'number'
    ? (err as any).status
    : typeof (err as any)?.statusCode === 'number'
      ? (err as any).statusCode
      : 500;
  if (status === 429) {
    res.status(429).json({
      success: false,
      error: 'The AI provider is temporarily rate-limiting requests. Please retry shortly.',
      code: 'RATE_LIMITED',
    });
    return;
  }
  if (status === 401 || status === 403) {
    res.status(502).json({
      success: false,
      error: 'The server AI credential was rejected by the provider.',
      code: 'PROVIDER_AUTH_ERROR',
    });
    return;
  }
  if ((err as any)?.name === 'TimeoutError') {
    res.status(504).json({
      success: false,
      error: 'The AI provider request timed out. Please try again.',
      code: 'PROVIDER_TIMEOUT',
    });
    return;
  }
  res.status(500).json({
    success: false,
    error: fallback,
    code: 'INTERNAL_ERROR',
  });
}

export function createApp(service: StudioService = DEFAULT_SERVICE) {
  const app = express();
  const bodyLimit = process.env.TTS_STUDIO_MAX_BODY || '16mb';

  app.use(express.json({ limit: bodyLimit }));
  app.use(express.urlencoded({ extended: true, limit: bodyLimit }));

  // Handle malformed JSON and oversized payloads cleanly as JSON.
  app.use((err: any, _req: Request, res: Response, next: NextFunction) => {
    if (err?.type === 'entity.too.large' || err?.status === 413) {
      res.status(413).json({
        success: false,
        error: 'Request payload exceeds the maximum allowed size.',
        code: 'PAYLOAD_TOO_LARGE',
      });
      return;
    }
    if (err instanceof SyntaxError && (err as any)?.status === 400) {
      res.status(400).json({
        success: false,
        error: 'Request body must be valid JSON.',
        code: 'INVALID_JSON',
      });
      return;
    }
    next(err);
  });

  // Restrict all API routes to loopback Host and Origin.
  app.use('/api', loopbackGuard);

  // Health and key check
  app.get('/api/health', (_req, res) => {
    const hasKey = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY');
    res.json({
      status: 'ok',
      hasApiKey: hasKey,
      model: 'gemini-3.8-flash & gemini-3.8-flash-tts',
    });
  });

  // Generate dramatic transcript with vocal bursts and stage cues
  app.post('/api/generate-dramatic-script', async (req, res) => {
    if (!isPlainObject(req.body)) {
      res.status(400).json({ success: false, error: 'Request body must be an object.', code: 'INVALID_BODY' });
      return;
    }
    const docsCheck = validateContextDocs(req.body.contextDocs);
    if (!docsCheck.ok) {
      res.status(400).json({ success: false, error: docsCheck.error, code: 'INVALID_INPUT' });
      return;
    }
    const instructions = validateOptionalString(req.body.instructions, 'instructions', 20_000);
    const optionalText = validateOptionalString(req.body.optionalText, 'optionalText', 100_000);
    const dramaticTone = validateOptionalString(req.body.dramaticTone ?? 'Dramatic RPG', 'dramaticTone', 500);
    if (instructions === null || optionalText === null || dramaticTone === null) {
      res.status(400).json({ success: false, error: 'Invalid script request fields.', code: 'INVALID_INPUT' });
      return;
    }
    const narrator = req.body.narrator === null || req.body.narrator === undefined
      ? null
      : isPlainObject(req.body.narrator)
        ? req.body.narrator
        : undefined;
    if (narrator === undefined) {
      res.status(400).json({ success: false, error: 'narrator must be an object or null.', code: 'INVALID_INPUT' });
      return;
    }
    try {
      const result = await service.generateDramaticScript({
        contextDocs: docsCheck.docs as any,
        instructions,
        optionalText,
        narrator: narrator as any,
        dramaticTone: dramaticTone || 'Dramatic RPG',
      });
      res.json({ success: true, ...result });
    } catch (err) {
      safeApiError(res, err, 'generating dramatic script', 'Failed to generate dramatic script.');
    }
  });

  // Create custom narrator persona based on context
  app.post('/api/create-narrator', async (req, res) => {
    if (!isPlainObject(req.body)) {
      res.status(400).json({ success: false, error: 'Request body must be an object.', code: 'INVALID_BODY' });
      return;
    }
    const docsCheck = validateContextDocs(req.body.contextDocs);
    if (!docsCheck.ok) {
      res.status(400).json({ success: false, error: docsCheck.error, code: 'INVALID_INPUT' });
      return;
    }
    const conceptPrompt = validateOptionalString(req.body.conceptPrompt, 'conceptPrompt', 20_000);
    if (conceptPrompt === null) {
      res.status(400).json({ success: false, error: 'Invalid conceptPrompt field.', code: 'INVALID_INPUT' });
      return;
    }
    try {
      const narrator = await service.createNarratorPersona({
        conceptPrompt,
        contextDocs: docsCheck.docs as any,
      });
      res.json({ success: true, narrator });
    } catch (err) {
      safeApiError(res, err, 'creating narrator persona', 'Failed to create narrator persona.');
    }
  });

  // Synthesize speech with Gemini 3.8 Flash TTS
  app.post('/api/synthesize-speech', async (req, res) => {
    if (!isPlainObject(req.body)) {
      res.status(400).json({ success: false, error: 'Request body must be an object.', code: 'INVALID_BODY' });
      return;
    }
    const transcript = validateTranscript(req.body.transcript);
    if (!transcript) {
      res.status(400).json({
        success: false,
        error: 'Transcript is required for speech synthesis.',
        code: 'INVALID_INPUT',
      });
      return;
    }
    const speakerName = validateOptionalString(req.body.speakerName, 'speakerName', 200);
    const style = validateOptionalString(req.body.style, 'style', 2_000);
    if (speakerName === null || style === null) {
      res.status(400).json({ success: false, error: 'Invalid speaker fields.', code: 'INVALID_INPUT' });
      return;
    }
    const rawSecondary = req.body.secondarySpeaker;
    const secondarySpeaker = rawSecondary === undefined || rawSecondary === null
      ? undefined
      : isPlainObject(rawSecondary)
        ? (rawSecondary as any)
        : null;
    if (secondarySpeaker === null) {
      res.status(400).json({ success: false, error: 'secondarySpeaker must be an object.', code: 'INVALID_INPUT' });
      return;
    }
    try {
      const rawVoice = req.body.voiceName;
      const voiceName: VoiceName =
        typeof rawVoice === 'string' && (VOICE_NAMES as readonly string[]).includes(rawVoice)
          ? (rawVoice as VoiceName)
          : 'Puck';
      const audioResult = await service.synthesizeGeminiSpeech({
        transcript,
        speakerName: speakerName || 'Speaker',
        voiceName,
        style: style || 'Dramatic',
        secondarySpeaker,
      });
      res.json({ success: true, ...audioResult });
    } catch (err) {
      safeApiError(res, err, 'synthesizing speech', 'Failed to synthesize speech.');
    }
  });

  // Import a portable rw.narration-brief/1 JSON brief offline (no provider call)
  app.post('/api/import-narration-brief', (req, res) => {
    if (!isPlainObject(req.body)) {
      res.status(400).json({
        success: false,
        error: 'Request body must be a JSON object.',
        code: 'INVALID_NARRATION_BRIEF',
      });
      return;
    }
    const rawBrief =
      Object.keys(req.body).length === 1 && 'brief' in req.body ? req.body.brief : req.body;
    const result = parseNarrationBrief(rawBrief);
    if (!result.ok) {
      res.status(400).json({
        success: false,
        error: result.error,
        code: 'INVALID_NARRATION_BRIEF',
      });
      return;
    }
    const { ok: _ok, ...payload } = result;
    res.json({ success: true, ...payload });
  });

  // Bundled sample RPG context documents
  app.get('/api/sample-docs', (_req, res) => {
    res.json({
      docs: [
        {
          id: 'doc-boblin-tomb',
          name: "Tomb of Dar'Goon - Room 4 Encounter.md",
          type: 'markdown',
          description: "Encounter notes detailing Room 4 and Boblin the Goblin's comedic and tragic demise.",
          content: `---
title: "Tomb of Dar'Goon - Encounter 4: The Gilded Sarcophagus"
tags: ["#encounter", "#dungeon/dar-goon", "#npc/boblin"]
location: "Sunken Crypts of Dar'Goon, Level 2"
challenge_rating: 3
---

# Encounter: The Gilded Sarcophagus & Boblin's Delusions

## Room Description
The air smells of ozone, damp moss, and centuries of undisturbed dust. In the center stands a cracked obsidian plinth crowned with a hollow copper sarcophagus. Faint blue runes pulse along the floor stones. 

## NPC Profile: Boblin the Goblin
- **Role**: Displaced goblin scout suffering from acute delusions of dynastic royalty.
- **Backstory**: Found a fake tarnished tin crown in the catacombs and convinced himself he is the destined sovereign of the fallen Dar'Goon empire.
- **Physical Traits**: Missing left ear tip, oversized patchwork tunic made from torn adventuring cloaks, carries a chipped iron dagger and a crude copper spoon.
- **Personality**: Erratic bravado masking deep existential dread. Shifts instantly from manic, cackling defiance to weeping self-pity when mortally wounded.
- **Key Motifs**: "The throne of Dar'Goon was promised to me!", "Not this time adventurers!"

## Combat Encounter Trigger
When the party inspects the sarcophagus, Boblin leaps from atop a crumbling stone gargoyle with a shrill war cry. If struck down by an arrow or lethal strike, he collapses against the base of the plinth, clutching his chest, attempting one final grandiose monologue before his spirit drifts into dust.
`,
        },
        {
          id: 'doc-archmage-vaelin',
          name: "Archmage Vaelin's Obsidian Grimoire.json",
          type: 'json',
          description: 'Obsidian lore graph entry and stat block for an enigmatic celestial oracle.',
          content: JSON.stringify(
            {
              campaign: 'Echoes of the Obsidian Crown',
              entity: 'Archmage Vaelin',
              archetype: 'Blind Prophet & Astral Archivist',
              voice_notes: {
                pitch: 'soft whisper with resonating sub-harmonics',
                cadence: 'unhurried, eerie, cryptic pauses',
                mannerisms: ['eyes veiled in silver silk', 'gestures with crystalline tuning fork'],
              },
              lore: {
                origin: 'Order of the Veiled Eclipse',
                prophecy: 'When the red moon aligns with the shattered spire, the sleeper in the deep shall speak with three voices.',
                secrets: [
                  'Vaelin traded both mortal eyes for the ability to hear timeline echoes.',
                  'Knows the party paladin secretly carries the cursed amulet.',
                ],
              },
              encounter_dialogue_cues: [
                '<whisper> The threads... they tremble under your boots, traveler.',
                '<sigh> <shiver> I told the Council six centuries ago, but mortals always love to burn.',
              ],
            },
            null,
            2
          ),
        },
        {
          id: 'doc-whispering-bog',
          name: 'The Whispering Bog - Hag Lore & Session Recap.md',
          type: 'markdown',
          description: 'Atmospheric setting notes for a cursed swamp encounter and ancient crones.',
          content: `---
title: "The Whispering Bog - Coven of the Willow Hag"
tags: ["#session-recap", "#worldbuilding/bog", "#npc/hag"]
climate: "Perpetual freezing drizzle, rotting cedar, thick sulfur fog"
---

# Environmental Tone
A dreary, waterlogged mire where sound behaves erratically. Every footstep squelches into mud that smells of sulfur and old bones. Will-o'-wisps flicker in the weeping willows.

## The Crone: Mother Morwenna
- **Appearance**: Hunched crone draped in Spanish moss and crow feathers, stirge beak necklace.
- **Voice**: Creaking floorboards, sudden harsh rasps, malicious delight punctuated by wet coughing and wheezing.
- **Encounter Goal**: Testing the adventurers' resolve by offering forbidden secrets in exchange for their happiest memory.
`,
        },
      ],
    });
  });

  return app;
}

const PORT = parseInt(process.env.PORT || '3000', 10);
const HOST = process.env.HOST || '127.0.0.1';

// Vite middleware in dev or static files in production
async function startServer() {
  const app = createApp();
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  app.listen(PORT, HOST, () => {
    console.log(`Realmweaver Dramatic TTS Studio running on http://${HOST}:${PORT}`);
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename)) {
  startServer().catch((err) => {
    console.error('Failed to start server:', err);
  });
}
