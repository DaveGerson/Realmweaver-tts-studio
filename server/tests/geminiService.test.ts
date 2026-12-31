import assert from 'node:assert/strict';
import test from 'node:test';
import { VOICE_LIST, VOICE_NAMES } from '../../shared/voices.ts';
import {
  ProviderValidationError,
  createNarratorPersona,
  generateDramaticScript,
  validatePersonaResult,
  validateScriptResult,
} from '../geminiService.ts';

test('generateDramaticScript constrains both primary and secondary voices in responseSchema', async () => {
  let capturedSchema: any;
  const fakeClient = {
    models: {
      generateContent: async (params: any) => {
        capturedSchema = params.config?.responseSchema;
        return {
          text: JSON.stringify({
            transcript: 'Watch: "Lantern low." Courier: "Storm ahead."',
            speaker: { name: 'Watch', voiceName: 'Charon', style: 'Stern', role: 'Guard', pacing: 'Measured' },
            secondarySpeaker: { name: 'Courier', voiceName: 'Zephyr', style: 'Urgent' },
          }),
        };
      },
    },
  };

  await generateDramaticScript(
    { contextDocs: [], instructions: 'Play the exchange.' },
    { client: fakeClient, maxRetries: 0, onTelemetry: () => {} },
  );

  const expected = `Must be one of ${VOICE_LIST}`;
  assert.equal(capturedSchema?.properties?.speaker?.properties?.voiceName?.description, expected);
  assert.equal(capturedSchema?.properties?.secondarySpeaker?.properties?.voiceName?.description, expected);
});

test('generateDramaticScript rejects malformed JSON and non-object payloads with ProviderValidationError', async () => {
  for (const text of ['', '{not json', '[]', '"text"']) {
    const fakeClient = {
      models: {
        generateContent: async () => ({ text }),
      },
    };
    await assert.rejects(
      generateDramaticScript(
        { contextDocs: [], instructions: 'Read it.' },
        { client: fakeClient, maxRetries: 0, onTelemetry: () => {} },
      ),
      ProviderValidationError,
    );
  }
});

test('validateScriptResult accepts every Studio voice for primary and secondary speakers', () => {
  for (const voice of VOICE_NAMES) {
    const parsed = validateScriptResult({
      transcript: '"Ready."',
      speaker: { name: 'Lead', voiceName: voice, style: 'Calm', role: 'Guide', pacing: 'Steady' },
      secondarySpeaker: { name: 'Echo', voiceName: voice, style: 'Quiet' },
    });
    assert.equal(parsed.speaker.voiceName, voice);
    assert.equal(parsed.secondarySpeaker?.voiceName, voice);
  }
});

test('validatePersonaResult and createNarratorPersona reject malformed output and fallback invalid voices', async () => {
  assert.throws(() => validatePersonaResult(null), ProviderValidationError);
  assert.throws(() => validatePersonaResult([]), ProviderValidationError);

  const normalized = validatePersonaResult({
    name: 'Lantern Keeper',
    voiceName: 'UnknownVoice',
    style: 'Whispered',
    role: 'Guide',
    description: 'Watches the pier.',
  });
  assert.equal(normalized.voiceName, 'Puck');
  assert.equal(normalized.name, 'Lantern Keeper');

  const badClient = {
    models: {
      generateContent: async () => ({ text: '{bad' }),
    },
  };
  await assert.rejects(
    createNarratorPersona(
      { conceptPrompt: 'Dockside keeper' },
      { client: badClient, maxRetries: 0, onTelemetry: () => {} },
    ),
    ProviderValidationError,
  );
});
