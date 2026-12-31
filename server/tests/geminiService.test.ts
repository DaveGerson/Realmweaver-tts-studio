import assert from 'node:assert/strict';
import test from 'node:test';
import { VOICE_LIST, VOICE_NAMES } from '../../shared/voices.ts';
import {
  SCRIPT_RESPONSE_SCHEMA,
  isVoiceName,
  parseScriptGenerationResult,
  resolveVoiceName,
} from '../geminiService.ts';

test('script response schema constrains both primary and secondary voices to the Studio voice list', () => {
  const expected = `Must be one of ${VOICE_LIST}`;
  assert.equal(SCRIPT_RESPONSE_SCHEMA.properties.speaker.properties.voiceName.description, expected);
  assert.equal(
    SCRIPT_RESPONSE_SCHEMA.properties.secondarySpeaker.properties.voiceName.description,
    expected
  );
});

test('isVoiceName and resolveVoiceName validate against VOICE_NAMES', () => {
  for (const voice of VOICE_NAMES) {
    assert.equal(isVoiceName(voice), true);
    assert.equal(resolveVoiceName(voice, 'Charon'), voice);
  }

  for (const invalid of ['Unknown', 'puck', '', null, undefined, 42, { name: 'Puck' }]) {
    assert.equal(isVoiceName(invalid), false);
    assert.equal(resolveVoiceName(invalid), 'Puck');
    assert.equal(resolveVoiceName(invalid, 'Kore'), 'Kore');
  }
});

test('parseScriptGenerationResult preserves valid single-speaker payloads', () => {
  const raw = JSON.stringify({
    transcript: '<sigh> "The tide waits for no lantern."',
    speaker: {
      name: 'Harbor Master',
      voiceName: 'Charon',
      style: 'Weathered and unhurried',
      role: 'Dockside Watchman',
      pacing: 'Measured',
    },
    soundscapeNotes: 'Creaking rope and distant bell buoy',
    contextRelevance: 'Ties to the missing barge report',
    characterIntent: 'Warn the crew without causing panic',
    suggestedTags: ['<sigh>', 'measured', 99],
  });

  const result = parseScriptGenerationResult(raw);
  assert.deepEqual(result, {
    transcript: '<sigh> "The tide waits for no lantern."',
    speaker: {
      name: 'Harbor Master',
      voiceName: 'Charon',
      style: 'Weathered and unhurried',
      role: 'Dockside Watchman',
      pacing: 'Measured',
    },
    soundscapeNotes: 'Creaking rope and distant bell buoy',
    contextRelevance: 'Ties to the missing barge report',
    characterIntent: 'Warn the crew without causing panic',
    suggestedTags: ['<sigh>', 'measured'],
  });
});

test('parseScriptGenerationResult validates dual-speaker voice names and falls back on invalid values', () => {
  const validDual = parseScriptGenerationResult(
    JSON.stringify({
      transcript: 'Watch: "Halt." Courier: "Only news from the pier."',
      speaker: { name: 'Watch', voiceName: 'InvalidPrimary', style: 'Stern', role: 'Guard', pacing: 'Brisk' },
      secondarySpeaker: { name: 'Courier', voiceName: 'Zephyr', style: 'Breathless' },
      soundscapeNotes: '',
      contextRelevance: '',
      characterIntent: '',
    })
  );
  assert.equal(validDual.speaker.voiceName, 'Puck');
  assert.deepEqual(validDual.secondarySpeaker, {
    name: 'Courier',
    voiceName: 'Zephyr',
    style: 'Breathless',
  });

  const invalidSecondaryVoice = parseScriptGenerationResult(
    JSON.stringify({
      transcript: 'Speaker: "Hello." Other: "Hi."',
      speaker: { name: 'Speaker', voiceName: 'Fenrir', style: 'Low', role: 'Scout', pacing: 'Slow' },
      secondarySpeaker: { name: 'Other', voiceName: 'NotARealVoice', style: 'Light' },
    })
  );
  assert.deepEqual(invalidSecondaryVoice.secondarySpeaker, {
    name: 'Other',
    voiceName: 'Kore',
    style: 'Light',
  });
  assert.deepEqual(invalidSecondaryVoice.suggestedTags, []);
});

test('parseScriptGenerationResult omits blank secondarySpeaker and fills blank speaker defaults', () => {
  const result = parseScriptGenerationResult(
    JSON.stringify({
      transcript: '"Lanterns lit."',
      speaker: { name: '  ', voiceName: 'Kore', style: '', role: '' },
      secondarySpeaker: { name: '   ', voiceName: 'BadVoice', style: 'unused' },
    })
  );

  assert.equal('secondarySpeaker' in result, false);
  assert.deepEqual(result.speaker, {
    name: 'Speaker',
    voiceName: 'Kore',
    style: 'Expressive theatrical RPG dialogue',
    role: 'Narrator',
    pacing: '',
  });
});

test('parseScriptGenerationResult rejects empty, malformed, or incomplete payloads', () => {
  const badInputs: Array<string | undefined | null> = [
    undefined,
    null,
    '',
    '   ',
    '{not json',
    '[]',
    '"just a string"',
    JSON.stringify({ speaker: { name: 'A' } }),
    JSON.stringify({ transcript: '   ', speaker: { name: 'A' } }),
    JSON.stringify({ transcript: 'Hi.' }),
    JSON.stringify({ transcript: 'Hi.', speaker: 'A' }),
    JSON.stringify({ transcript: 'Hi.', speaker: { name: 'A' }, secondarySpeaker: 'B' }),
  ];

  for (const input of badInputs) {
    assert.throws(() => parseScriptGenerationResult(input));
  }
});
