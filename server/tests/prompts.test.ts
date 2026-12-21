import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import test from 'node:test';
import {
  buildPersonaParts,
  buildScriptParts,
  buildSpeechRequest,
  templates,
  type ContextDoc,
} from '../prompts/index.ts';
import { VOICE_LIST, VOICE_NAMES, type VoiceName } from '../../shared/voices.ts';
import { VOICE_DESCRIPTIONS } from '../../src/data/voiceDescriptions.ts';
import { compileTemplate, loadTemplate } from '../prompts/template.ts';

const files = readdirSync(new URL('../prompts/', import.meta.url));
for (const [task, active] of Object.entries(templates)) {
  for (const file of files.filter(name => name.startsWith(task + '.') && name.endsWith('.md'))) {
    test(`${file} (${file === active.file ? 'active' : 'candidate'}) has the required fields`, () => {
      assert.match(file, /^(script|persona)\.v[1-9]\d*\.md$/);
      loadTemplate({ file, fields: active.fields });
    });
  }
}

test('the active script, persona and UI cover the Studio voices in provider order', () => {
  assert.equal(new Set(VOICE_NAMES).size, VOICE_NAMES.length);
  assert.equal(VOICE_LIST, VOICE_NAMES.join(', '));
  assert.deepEqual(Object.keys(VOICE_DESCRIPTIONS).sort(), [...VOICE_NAMES].sort());

  // Released Markdown keeps its own wording and names. Check only the voice lists.
  const script = buildScriptParts({ contextDocs: [], instructions: 'Read it.' })[0].text!;
  const persona = buildPersonaParts({ conceptPrompt: 'A pilot' })[0].text!;
  assert.deepEqual([...script.matchAll(/^- (\w+): /gm)].map(match => match[1]), VOICE_NAMES);
  assert.deepEqual([...persona.matchAll(/^- '(\w+)' /gm)].map(match => match[1]), VOICE_NAMES);
  assert.ok(script.includes(`('${VOICE_NAMES.join("', '")}')`));
  assert.ok(persona.includes(`${VOICE_NAMES.length} prebuilt Gemini voices`));
  assert.ok(persona.includes(`(${VOICE_NAMES.slice(0, -1).join(', ')}, or ${VOICE_NAMES.at(-1)})`));
});

test('a missing, duplicate, unknown or malformed field fails before any request', () => {
  for (const text of ['empty', '{{name}} {{name}}', '{{other}}', '{{ name }}', '{{name}} {{']) {
    assert.throws(() => compileTemplate(text, ['name'], 'example.md'), /example.md/);
  }
});

test('line endings are portable and substituted text is literal', () => {
  const render = compileTemplate('Hi {{name}}\r\n{{details}}', ['name', 'details'], 'example.md');
  assert.equal(render({ name: 'A $& {{details}}', details: '$1' }), 'Hi A $& {{details}}\n$1');
});

const docs: ContextDoc[] = [
  { id: '1', name: 'Chart', type: 'pdf', base64Data: 'YWJj' },
  { id: '2', name: 'Empty', type: 'text' },
  { id: '3', name: 'Log', type: 'markdown', content: 'The ship sailed at midnight.' },
];

test('script keeps attachments in order and scene details in the last part', () => {
  const parts = buildScriptParts({
    contextDocs: docs,
    instructions: 'Speak quietly {{details}} $&',
    optionalText: '  At sea.  ',
    narrator: { id: 'x', name: 'Skipper', voiceName: 'Kore', style: 'weary' },
    dramaticTone: 'Stormy',
  });
  assert.deepEqual(parts.slice(0, -1), [
    { inlineData: { mimeType: 'application/pdf', data: 'YWJj' } },
    { text: '[Context Document: Chart (PDF format attached above)]' },
    { text: '[Context Document: Log (markdown)]\nThe ship sailed at midnight.\n' },
  ]);
  const text = parts.at(-1)!.text!;
  assert.ok(text.includes('Speak quietly {{details}} $&'));
  assert.ok(text.includes('"""At sea."""'));
  assert.match(text, /Skipper \(Narrator\).*Kore.*weary.*Stormy/s);
  assert.ok(!text.includes(docs[2].content!));
});

test('empty directions use the fallback and skip optional sections', () => {
  const [part] = buildScriptParts({ contextDocs: [], instructions: '', optionalText: '   ' });
  assert.ok(part.text?.includes('Transform into a dramatic voice performance'));
  assert.doesNotMatch(part.text!, /Optional Raw Dialogue|Selected Speaker|Dramatic Tone|undefined/);
});

test('persona uses its own labels and keeps the concept literal', () => {
  const parts = buildPersonaParts({ contextDocs: docs, conceptPrompt: 'A $& {{concept}} sailor' });
  assert.deepEqual(parts.slice(0, -1), [
    { inlineData: { mimeType: 'application/pdf', data: 'YWJj' } },
    { text: '[Context Document: Chart]' },
    { text: '[Context Document: Log]\nThe ship sailed at midnight.\n' },
  ]);
  assert.ok(parts.at(-1)?.text?.includes('A $& {{concept}} sailor'));
  assert.ok(buildPersonaParts({ conceptPrompt: '' })[0].text?.includes('based on the context docs'));
});

const solo = { transcript: '<sigh> "Wait."', speakerName: 'Mate', voiceName: 'Kore', style: 'hushed' } as const;

test('the selected speech builder accepts and returns every Studio voice', () => {
  for (const voiceName of VOICE_NAMES) {
    const { config } = buildSpeechRequest({ ...solo, voiceName });
    const actual: VoiceName = config.speechConfig.voiceConfig!.prebuiltVoiceConfig.voiceName;
    assert.equal(actual, voiceName);
  }
});

test('solo speech preserves the edited transcript and separates voice direction', () => {
  const request = buildSpeechRequest(solo);
  assert.deepEqual(request.contents, [{
    role: 'user',
    parts: [{ text: solo.transcript, speechMetadata: { speaker: 'Mate', style: 'hushed' } }],
  }]);
  assert.deepEqual(request.config.speechConfig, { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } } });
});

test('dual speech binds voices to speaker names and ignores unnamed second speakers', () => {
  const second = { speakerName: 'Pilot', voiceName: 'Charon', style: 'stern' } as const;
  const request = buildSpeechRequest({ ...solo, secondarySpeaker: second });
  assert.deepEqual(request.config.speechConfig, {
    multiSpeakerVoiceConfig: {
      speakerVoiceConfigs: [
        { speaker: 'Mate', voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } } },
        { speaker: 'Pilot', voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Charon' } } },
      ],
    },
  });
  assert.deepEqual(request.contents, buildSpeechRequest(solo).contents);
  assert.deepEqual(
    buildSpeechRequest({ ...solo, secondarySpeaker: { ...second, speakerName: '' } }),
    buildSpeechRequest(solo),
  );
});
