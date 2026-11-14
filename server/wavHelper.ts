/**
 * Helper to convert raw PCM audio data from Gemini TTS into a valid WAV buffer
 * with standard 44-byte RIFF header.
 */

export function pcmToWav(
  pcmData: Buffer,
  sampleRate: number = 24000,
  numChannels: number = 1,
  bitsPerSample: number = 16
): Buffer {
  // Check if buffer is already a valid WAV (starts with 'RIFF' and has 'WAVE')
  if (
    pcmData.length >= 12 &&
    pcmData.toString('ascii', 0, 4) === 'RIFF' &&
    pcmData.toString('ascii', 8, 12) === 'WAVE'
  ) {
    return pcmData;
  }

  // Also check if it's an MP3 or other container
  if (
    (pcmData.length >= 3 && pcmData.toString('ascii', 0, 3) === 'ID3') ||
    (pcmData.length >= 2 && pcmData[0] === 0xff && (pcmData[1] & 0xe0) === 0xe0)
  ) {
    return pcmData;
  }

  const byteRate = sampleRate * numChannels * (bitsPerSample / 8);
  const blockAlign = numChannels * (bitsPerSample / 8);
  const dataSize = pcmData.length;
  const header = Buffer.alloc(44);

  // RIFF header
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + dataSize, 4); // File size - 8
  header.write('WAVE', 8);

  // Format chunk
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16); // SubChunk1Size (16 for PCM)
  header.writeUInt16LE(1, 20); // AudioFormat (1 for PCM)
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);

  // Data chunk
  header.write('data', 36);
  header.writeUInt32LE(dataSize, 40);

  return Buffer.concat([header, pcmData]);
}
