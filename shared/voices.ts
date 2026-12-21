// Public Studio IDs only. Script and persona instructions stay on the server.
export const VOICE_NAMES = ['Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr'] as const;
export type VoiceName = (typeof VOICE_NAMES)[number];
export const VOICE_LIST = VOICE_NAMES.join(', ');
