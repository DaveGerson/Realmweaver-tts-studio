import { ContextDoc, NarratorConfig } from '../types/index.ts';

export const INITIAL_CONTEXT_DOCS: ContextDoc[] = [
  {
    id: 'doc-boblin-tomb',
    name: "Tomb_of_Dar_Goon_Room4.md",
    type: 'markdown',
    description: "Encounter 4: Gilded Sarcophagus & Boblin's Delusions of Royalty",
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
    name: "Archmage_Vaelin_Obsidian_Grimoire.json",
    type: 'json',
    description: "Obsidian lore graph entry and stat block for an enigmatic celestial oracle.",
    content: JSON.stringify(
      {
        campaign: "Echoes of the Obsidian Crown",
        entity: "Archmage Vaelin",
        archetype: "Blind Prophet & Astral Archivist",
        voice_notes: {
          pitch: "soft whisper with resonating sub-harmonics",
          cadence: "unhurried, eerie, cryptic pauses",
          mannerisms: ["eyes veiled in silver silk", "gestures with crystalline tuning fork"]
        },
        lore: {
          origin: "Order of the Veiled Eclipse",
          prophecy: "When the red moon aligns with the shattered spire, the sleeper in the deep shall speak with three voices.",
          secrets: [
            "Vaelin traded both mortal eyes for the ability to hear timeline echoes.",
            "Knows the party paladin secretly carries the cursed amulet."
          ]
        },
        encounter_dialogue_cues: [
          "<whisper> The threads... they tremble under your boots, traveler.",
          "<sigh> <shiver> I told the Council six centuries ago, but mortals always love to burn."
        ]
      },
      null,
      2
    ),
  },
  {
    id: 'doc-whispering-bog',
    name: "The_Whispering_Bog_Lore.md",
    type: 'markdown',
    description: "Setting notes and sensory atmosphere for cursed marshland encounters.",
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
];

export const PRESET_NARRATORS: NarratorConfig[] = [
  {
    id: 'narrator-boblin',
    name: 'Boblin the Goblin Minion',
    voiceName: 'Puck',
    role: 'Tragicomic Minion / Dying Sovereign',
    style: 'High-pitched, theatrical raspy goblin with erratic emotional swings between manic cackling bravado, wheezing breaths, and tearful dying pathos',
    description: 'A delusional goblin claiming rightful heritage to ancient thrones. Perfect for manic, comedic, or tragic minion encounters.',
    avatarIcon: 'skull',
  },
  {
    id: 'narrator-malakar',
    name: 'Lord Malakar the Undying',
    voiceName: 'Charon',
    role: 'Ancient Lich / Crypt Sovereign',
    style: 'Deep, resonant, hollow, decayed necromancer voice with chilling pauses, sepulchral authority, and ominous resonance',
    description: 'Centuries-old sorcerer bound to an obsidian tomb. Commands dread with slow, hollow baritone delivery.',
    avatarIcon: 'flame',
  },
  {
    id: 'narrator-corinna',
    name: 'Corinna the Guild Chronicler',
    voiceName: 'Kore',
    role: 'Tavern Bard & Campaign Narrator',
    style: 'Warm, animated, conspiratorial tavern keeper leaning over the timber counter, pacing rhythmically like an experienced bard',
    description: 'Spirited storyteller who frames campaign recaps, tavern rumors, and lore exposition with vivid warmth.',
    avatarIcon: 'feather',
  },
  {
    id: 'narrator-ironbeard',
    name: 'Captain Thorin Ironbeard',
    voiceName: 'Fenrir',
    role: 'Grizzled Dwarven Commander',
    style: 'Gruff, booming, gravelly dwarven veteran, weathered by cavern sieges and saltwater, speaking with blunt rhythmic grit',
    description: 'Stalwart warrior with a voice like clashing anvils. Ideal for battle decrees, dwarf outposts, and combat encounters.',
    avatarIcon: 'shield',
  },
  {
    id: 'narrator-vaelin',
    name: 'Archmage Vaelin the Blind',
    voiceName: 'Zephyr',
    role: 'Astral Prophet & Veiled Oracle',
    style: 'Ethereal, whispered, solemn and mystical cadence with subtle uncanny pauses, as if hearing voices across multiple timelines',
    description: 'Veiled archivist who perceives timeline echoes. Perfect for eerie prophecies, eldritch encounters, and cosmic secrets.',
    avatarIcon: 'eye',
  },
];

export interface PromptPreset {
  id: string;
  title: string;
  category: string;
  associatedDocId?: string;
  narratorId: string;
  dramaticTone: string;
  instructions: string;
  optionalText: string;
  sampleTranscriptPreview: string;
}

export const PROMPT_PRESETS: PromptPreset[] = [
  {
    id: 'preset-boblin-demise',
    title: "Boblin's Tragicomic Demise",
    category: 'Combat / Minion Death',
    associatedDocId: 'doc-boblin-tomb',
    narratorId: 'narrator-boblin',
    dramaticTone: 'Tragicomic & Theatrical',
    instructions: 'Boblin the goblin is fatally struck by an arrow during the encounter in Room 4. He collapses against the plinth of Dar Goon, shifting from cackling defiance into tragic, coughing, grandiose last words about his stolen kingdom.',
    optionalText: 'Not this time adventurers! Fuck, you got me... all my dreams... now drifting away into dust. The throne of Dar Goon was meant to be mine!',
    sampleTranscriptPreview: '<cackle> "Not this time adventurers" <said with comedic timing as if hit by an arrow> <argh> "Fuck, you got me... <with a sad introspective almost remorseful tone as boblin the goblin lays down to die>all my dreams... now drifting away into dust. <coughing and sputtering as they say their last words. The last word is said as goblin slowly fades away this is their last sentence.> The throne of Dar Goon was meant to be mine!"',
  },
  {
    id: 'preset-lich-awakening',
    title: 'Lich Awakens from the Obsidian Crypt',
    category: 'Boss / Gothic Horror',
    associatedDocId: 'doc-boblin-tomb',
    narratorId: 'narrator-malakar',
    dramaticTone: 'Sepulchral Dread & Authority',
    instructions: 'Lord Malakar awakens as the sarcophagus seal cracks. He examines the intrusion of living adventurers with ancient, cold contempt, drawing dark necromantic energy into his withered lungs.',
    optionalText: 'Mortals... your beating hearts offend these silent stones. Did you truly believe copper nails could hold what eternity forgot?',
    sampleTranscriptPreview: '<low resonant rumble> <exhale of cold crypt dust> "Mortals... <chilling unhurried pause> your beating hearts offend these silent stones. <whisper turning into sepulchral authority> Did you truly believe copper nails could hold what eternity forgot?" <subtle hollow rattle in the throat>',
  },
  {
    id: 'preset-oracle-prophecy',
    title: "Vaelin's Eclipse Prophecy",
    category: 'Lore / Celestial Mystery',
    associatedDocId: 'doc-archmage-vaelin',
    narratorId: 'narrator-vaelin',
    dramaticTone: 'Mystical & Eerie',
    instructions: 'Archmage Vaelin senses the party approaching the threshold of the red eclipse. His voice echoes like wind through silver strings, revealing a cryptic vision of betrayal.',
    optionalText: 'The threads tremble under your boots, traveler. One among you walks with a borrowed shadow.',
    sampleTranscriptPreview: '<gentle chime tone> <whisper> "The threads... <shiver> they tremble under your boots, traveler. <sighing with ancient exhaustion> One among you walks with a borrowed shadow... <faint breath> and the red moon will not weep for fools."',
  },
  {
    id: 'preset-hag-bargain',
    title: "Mother Morwenna's Cursed Offer",
    category: 'Encounter / Social Suspense',
    associatedDocId: 'doc-whispering-bog',
    narratorId: 'narrator-boblin', // or custom hag
    dramaticTone: 'Creepy Folk Horror',
    instructions: 'Mother Morwenna stirs her bubbling kettle of swamp water and hemlock, offering safe passage through the mire in exchange for the paladins most cherished childhood memory.',
    optionalText: 'Such handsome young meat for the bog. Give Granny your sweet memory of sunshine, and the willow roots will let you pass.',
    sampleTranscriptPreview: '<wet phlegmy cough> <cackle echoing through marsh fog> "Such handsome young meat for the bog! <snort followed by wheezing laughter> Give Granny your sweet memory of sunshine, dearie... <smacking lips hungrily> and the willow roots will let you pass unharmed."',
  },
];
