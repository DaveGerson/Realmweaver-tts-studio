import assert from 'node:assert/strict';
import test from 'node:test';
import { pcmToWav } from '../wavHelper.ts';

test('pcmToWav wraps raw PCM with a standard 44-byte RIFF/WAVE header using defaults', () => {
  const pcm = Buffer.from([0x01, 0x02, 0x03, 0x04, 0x05, 0x06]);
  const wav = pcmToWav(pcm);

  assert.equal(wav.length, 44 + pcm.length);
  assert.equal(wav.toString('ascii', 0, 4), 'RIFF');
  assert.equal(wav.readUInt32LE(4), 36 + pcm.length);
  assert.equal(wav.toString('ascii', 8, 12), 'WAVE');
  assert.equal(wav.toString('ascii', 12, 16), 'fmt ');
  assert.equal(wav.readUInt32LE(16), 16);
  assert.equal(wav.readUInt16LE(20), 1);
  assert.equal(wav.readUInt16LE(22), 1);
  assert.equal(wav.readUInt32LE(24), 24000);
  assert.equal(wav.readUInt32LE(28), 48000);
  assert.equal(wav.readUInt16LE(32), 2);
  assert.equal(wav.readUInt16LE(34), 16);
  assert.equal(wav.toString('ascii', 36, 40), 'data');
  assert.equal(wav.readUInt32LE(40), pcm.length);
  assert.deepEqual(wav.subarray(44), pcm);
});

test('pcmToWav computes byteRate and blockAlign for custom audio parameters', () => {
  const pcm = Buffer.alloc(12, 0x7f);
  const wav = pcmToWav(pcm, 48000, 2, 24);

  assert.equal(wav.readUInt16LE(22), 2);
  assert.equal(wav.readUInt32LE(24), 48000);
  assert.equal(wav.readUInt32LE(28), 48000 * 2 * 3);
  assert.equal(wav.readUInt16LE(32), 6);
  assert.equal(wav.readUInt16LE(34), 24);
  assert.equal(wav.readUInt32LE(40), 12);
});

test('pcmToWav handles empty PCM input', () => {
  const wav = pcmToWav(Buffer.alloc(0));

  assert.equal(wav.length, 44);
  assert.equal(wav.readUInt32LE(4), 36);
  assert.equal(wav.readUInt32LE(40), 0);
});

test('pcmToWav returns existing WAV and MP3 buffers unchanged', () => {
  const existingWav = pcmToWav(Buffer.from([0x10, 0x20]));
  assert.equal(pcmToWav(existingWav), existingWav);

  const id3Mp3 = Buffer.from('ID3\x03\x00\x00\x00\x00\x00\x00abc');
  assert.equal(pcmToWav(id3Mp3), id3Mp3);

  const frameSyncMp3 = Buffer.from([0xff, 0xfb, 0x90, 0x64]);
  assert.equal(pcmToWav(frameSyncMp3), frameSyncMp3);
});

test('pcmToWav wraps non-WAV RIFF containers and non-sync 0xff buffers', () => {
  const webpLike = Buffer.from('RIFF\x04\x00\x00\x00WEBP1234');
  const wrappedWebp = pcmToWav(webpLike);
  assert.equal(wrappedWebp.length, 44 + webpLike.length);
  assert.equal(wrappedWebp.toString('ascii', 8, 12), 'WAVE');

  const nonSync = Buffer.from([0xff, 0xd0, 0x01, 0x02]);
  const wrappedNonSync = pcmToWav(nonSync);
  assert.equal(wrappedNonSync.length, 44 + nonSync.length);
  assert.deepEqual(wrappedNonSync.subarray(44), nonSync);
});
