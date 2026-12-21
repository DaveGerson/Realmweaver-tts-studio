import type { VoiceName } from '../../shared/voices.ts';

interface VoiceDescription {
  archetype: string;
  timbre: string;
  option: string;
  guide: string;
  color: string;
}

export const VOICE_DESCRIPTIONS: Record<VoiceName, VoiceDescription> = {
  Puck: {
    archetype: 'High Energy / Theatrical',
    timbre: 'Raspy, youthful, mischievous, comedic, fast-paced minion or rogue',
    option: 'High energy, raspy, comedic minion, theatrical',
    guide: 'High-energy, theatrical raspy goblin, imp, rogue, comedic minion',
    color: 'text-amber-300',
  },
  Charon: {
    archetype: 'Deep / Grave / Hollow',
    timbre: 'Resonant, ancient, sepulchral, slow authority, necromancer or lich',
    option: 'Deep, resonant, grave, ancient lich, hollow',
    guide: 'Deep, sepulchral, hollow authority, ancient lich, doomed necromancer',
    color: 'text-purple-300',
  },
  Kore: {
    archetype: 'Warm / Articulate / Clear',
    timbre: 'Expressive, spirited, natural cadence, tavern bard, queen, campaign chronicler',
    option: 'Warm, articulate, animated tavern keeper / bard',
    guide: 'Warm, animated, clear, tavern bard, sovereign, campaign narrator',
    color: 'text-emerald-300',
  },
  Fenrir: {
    archetype: 'Gruff / Gravelly / Heavy',
    timbre: 'Weathered, battle-hardened, baritone rasp, dwarven commander or warrior',
    option: 'Gruff, gravelly, dwarven commander / battle-tested',
    guide: 'Gruff, gravelly, baritone grit, battle-hardened dwarven commander',
    color: 'text-blue-300',
  },
  Zephyr: {
    archetype: 'Ethereal / Soft / Mystic',
    timbre: 'Whispering, calm, enigmatic, breathy pauses, celestial oracle or prophet',
    option: 'Ethereal, whispered, celestial oracle, mystery',
    guide: 'Ethereal, whispered, solemn, mysterious celestial oracle or shadow weaver',
    color: 'text-cyan-300',
  },
};
