import type { AudioTake } from './types/index.ts';

// Use the same filesystem- and wikilink-safe name for both downloads.
// The take id keeps recordings distinct across studio sessions.
export function takeBasename(take: AudioTake) {
  const speaker = Array.from(take.speakerName.trim().replace(/[^\p{L}\p{M}\p{N}-]+/gu, '_'))
    .slice(0, 48).join('');
  return `realmweaver_${take.id}_${speaker || 'speaker'}`;
}
