import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import {
  generateDramaticScript,
  createNarratorPersona,
  synthesizeGeminiSpeech,
} from './server/geminiService.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = parseInt(process.env.PORT || '3000', 10);

// Increase JSON limit for PDF base64 payloads
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Health and key check
app.get('/api/health', (req, res) => {
  const hasKey = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY');
  res.json({
    status: 'ok',
    hasApiKey: hasKey,
    model: 'gemini-3.8-flash & gemini-3.8-flash-tts',
  });
});

// Generate dramatic transcript with vocal bursts and stage cues
app.post('/api/generate-dramatic-script', async (req, res) => {
  try {
    const { contextDocs = [], instructions = '', optionalText = '', narrator = null, dramaticTone = 'Dramatic RPG' } = req.body;
    const result = await generateDramaticScript({
      contextDocs,
      instructions,
      optionalText,
      narrator,
      dramaticTone,
      includeSecondarySpeaker: req.body.includeSecondarySpeaker,
    });
    res.json({ success: true, ...result });
  } catch (err: any) {
    console.error('Error generating dramatic script:', err);
    res.status(500).json({
      success: false,
      error: err.message || 'Failed to generate dramatic script.',
    });
  }
});

// Create custom narrator persona based on context
app.post('/api/create-narrator', async (req, res) => {
  try {
    const { conceptPrompt = '', contextDocs = [] } = req.body;
    const narrator = await createNarratorPersona({
      conceptPrompt,
      contextDocs,
    });
    res.json({ success: true, narrator });
  } catch (err: any) {
    console.error('Error creating narrator persona:', err);
    res.status(500).json({
      success: false,
      error: err.message || 'Failed to create narrator persona.',
    });
  }
});

// Synthesize speech with Gemini 3.8 Flash TTS
app.post('/api/synthesize-speech', async (req, res) => {
  try {
    const { transcript, speakerName, voiceName, style, secondarySpeaker } = req.body;
    if (!transcript) {
      res.status(400).json({ success: false, error: 'Transcript is required for speech synthesis.' });
      return;
    }

    const audioResult = await synthesizeGeminiSpeech({
      transcript,
      speakerName: speakerName || 'Speaker',
      voiceName: voiceName || 'Puck',
      style: style || 'Dramatic',
      secondarySpeaker,
    });

    res.json({ success: true, ...audioResult });
  } catch (err: any) {
    console.error('Error synthesizing speech:', err);
    res.status(500).json({
      success: false,
      error: err.message || 'Failed to synthesize speech.',
    });
  }
});

// Bundled sample RPG context documents
app.get('/api/sample-docs', (req, res) => {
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

// Vite middleware in dev or static files in production
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Realmweaver Dramatic TTS Studio running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
});
