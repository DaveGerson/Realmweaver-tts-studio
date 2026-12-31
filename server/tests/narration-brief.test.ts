import assert from 'node:assert/strict';
import http from 'node:http';
import test from 'node:test';
import { createApp } from '../../server.ts';
import { parseNarrationBrief } from '../narrationBrief.ts';

function startTestApp() {
  const app = createApp();
  return new Promise<{ server: http.Server; port: number }>((resolve) => {
    const server = app.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      if (!addr || typeof addr === 'string') throw new Error('expected address object');
      resolve({ server, port: addr.port });
    });
  });
}

function requestJson(
  port: number,
  method: string,
  path: string,
  body?: unknown,
  headers: Record<string, string> = {},
): Promise<{ status: number; json: any }> {
  return new Promise((resolve, reject) => {
    const payload = body === undefined ? undefined : JSON.stringify(body);
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port,
        method,
        path,
        headers: {
          ...(payload !== undefined
            ? {
                'Content-Type': 'application/json',
                'Content-Length': String(Buffer.byteLength(payload)),
              }
            : {}),
          ...headers,
        },
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => {
          const raw = Buffer.concat(chunks).toString('utf8');
          resolve({ status: res.statusCode ?? 0, json: JSON.parse(raw) });
        });
      },
    );
    req.on('error', reject);
    if (payload !== undefined) req.write(payload);
    req.end();
  });
}

function buildValidBrief(overrides: Record<string, unknown> = {}) {
  const baseNarration = {
    version: 1,
    slug: 'harbor-bell-readaloud',
    title: 'Fog Over Bell Wharf',
    kind: 'scene-narration',
    worldAesthetic: 'grounded-medieval',
    mood: 'tense anticipation',
    voiceProfile: {
      speaker: 'Harbor Chronicler',
      timbre: 'Low baritone with salt-rasped warmth',
      cadence: 'Measured maritime pacing',
      register: 'Evocative second-person read-aloud',
      accentOrOrigin: 'Coastal lowland lilt',
      doNot: ['Never read wiki brackets aloud'],
      voiceCast: {
        voiceName: 'Charon',
        provider: 'gemini',
        locked: true,
        ttsPrompt: 'Unhurried brass-bell gravity',
      },
    },
    pronunciations: {
      Corin: 'KOR-in',
      'Bell Wharf': 'bel worf',
    },
    directorNotes: 'Hold breath before the watch-lantern line.',
    segments: [
      {
        id: 'opening-fog',
        text: 'A salt-heavy fog drifts across [[Bell Wharf]].',
        delivery: 'Low, unhurried',
        pauseAfterMs: 900,
        sfxCue: 'distant harbor bell',
      },
      {
        id: 'corin-line',
        text: '[[Harbor Master Corin|Corin]] taps the lantern box. "You are late."',
        delivery: 'Dry authority',
        pauseAfterMs: 600,
      },
    ],
  };

  return {
    format: 'rw.narration-brief/1',
    narration: {
      ...baseNarration,
      ...overrides,
    },
  };
}

test('POST /api/import-narration-brief converts a valid canonical brief with supported Gemini voice', async () => {
  const { server, port } = await startTestApp();
  try {
    const brief = buildValidBrief();
    const res = await requestJson(port, 'POST', '/api/import-narration-brief', brief);
    assert.equal(res.status, 200);
    assert.equal(res.json.success, true);
    assert.equal('ok' in res.json, false);
    assert.deepEqual(res.json.warnings, []);
    assert.equal(res.json.script.speaker.voiceName, 'Charon');
    assert.equal(res.json.narrator.voiceName, 'Charon');
    assert.equal(res.json.narrator.id, 'brief_harbor-bell-readaloud');
    assert.equal(res.json.narrator.isCustom, true);
    assert.equal(res.json.contextDoc.type, 'json');
    assert.equal(res.json.contextDoc.name, 'harbor-bell-readaloud.narration-brief.json');
    assert.ok(res.json.contextDoc.description.includes('Corin (KOR-in)'));
    assert.ok(res.json.script.transcript.includes('[Low, unhurried] A salt-heavy fog drifts across Bell Wharf.'));
    assert.ok(res.json.script.transcript.includes('[Dry authority] Corin taps the lantern box. "You are late."'));
    assert.deepEqual(res.json.script.suggestedTags, ['Low, unhurried', 'Dry authority']);
    assert.ok(res.json.script.soundscapeNotes.includes('tense anticipation'));
    assert.ok(res.json.script.soundscapeNotes.includes('grounded-medieval'));
    assert.ok(res.json.script.soundscapeNotes.includes('distant harbor bell'));
    assert.equal(res.json.script.contextRelevance, 'Imported rw.narration-brief/1 (harbor-bell-readaloud)');
    assert.equal(res.json.script.characterIntent, 'Fog Over Bell Wharf');
    assert.ok(res.json.instructions.includes('Corin: KOR-in'));
    assert.ok(res.json.instructions.includes('Hold breath before the watch-lantern line.'));

    // Wrapped { brief } payload produces the same result
    const wrapped = await requestJson(port, 'POST', '/api/import-narration-brief', { brief });
    assert.equal(wrapped.status, 200);
    assert.equal(wrapped.json.success, true);
    assert.equal(wrapped.json.script.speaker.voiceName, 'Charon');
  } finally {
    await new Promise<void>((r) => server.close(() => r()));
  }
});

test('unknown external voice falls back to Puck with warning, and hidden GM content is stripped', async () => {
  const { server, port } = await startTestApp();
  try {
    const brief = buildValidBrief({
      voiceProfile: {
        speaker: 'Crypt Archivist',
        timbre: 'Dry parchment whisper',
        cadence: 'Deliberate pauses',
        register: 'Formal',
        voiceCast: {
          voiceName: 'ElevenLabs-Custom',
          provider: 'elevenlabs',
          externalVoiceId: 'ext_991',
        },
      },
      segments: [
        {
          id: 'public-entry',
          text: 'The iron gate yawns open.',
          delivery: 'Hushed',
          hidden: false,
        },
        {
          id: 'gm-only-trap',
          text: 'CANARY_HIDDEN_TRAP_SECRET',
          hidden: true,
        },
      ],
      gmNotes: 'CANARY_GM_NOTES_SECRET',
    });

    const res = await requestJson(port, 'POST', '/api/import-narration-brief', { brief });
    assert.equal(res.status, 200);
    assert.equal(res.json.script.speaker.voiceName, 'Puck');
    assert.equal(res.json.narrator.voiceName, 'Puck');
    assert.ok(
      res.json.warnings.some((w: string) => w.includes('ElevenLabs-Custom') && w.includes('Puck')),
    );
    assert.ok(res.json.warnings.some((w: string) => w.includes('hidden GM-only segment')));
    assert.ok(res.json.warnings.some((w: string) => w.includes('gmNotes')));

    const serialized = JSON.stringify(res.json);
    assert.equal(serialized.includes('CANARY_HIDDEN_TRAP_SECRET'), false);
    assert.equal(serialized.includes('CANARY_GM_NOTES_SECRET'), false);
  } finally {
    await new Promise<void>((r) => server.close(() => r()));
  }
});

test('parseNarrationBrief and route reject invalid format, version, segments, and non-object bodies with 400', async () => {
  const invalidCases: Array<[string, unknown]> = [
    ['non-object string', 'not-an-object'],
    ['array body', []],
    ['wrong format', { ...buildValidBrief(), format: 'rw.artifact-diagram/1' }],
    ['missing narration wrapper', { format: 'rw.narration-brief/1', version: 1 }],
    ['wrong version', buildValidBrief({ version: 2 })],
    ['empty segments', buildValidBrief({ segments: [] })],
    ['only hidden segments', buildValidBrief({ segments: [{ id: 'h1', text: 'secret', hidden: true }] })],
    ['duplicate segment id', buildValidBrief({ segments: [{ id: 'dup', text: 'one' }, { id: 'dup', text: 'two' }] })],
    ['invalid slug', buildValidBrief({ slug: 'Bad Slug!' })],
    ['unknown field on narration', buildValidBrief({ extraField: 'nope' })],
  ];

  for (const [label, payload] of invalidCases) {
    const parsed = parseNarrationBrief(payload);
    assert.equal(parsed.ok, false, `expected parseNarrationBrief failure for ${label}`);
  }

  const { server, port } = await startTestApp();
  try {
    const bareStringRes = await requestJson(port, 'POST', '/api/import-narration-brief', 'not-an-object');
    assert.equal(bareStringRes.status, 400);
    assert.equal(bareStringRes.json.success, false);
    assert.equal(bareStringRes.json.code, 'INVALID_JSON');

    const routeInvalidCases: Array<[string, unknown]> = [
      ['wrapped non-object brief', { brief: 'not-an-object' }],
      ...invalidCases.slice(1),
    ];
    for (const [label, payload] of routeInvalidCases) {
      const res = await requestJson(port, 'POST', '/api/import-narration-brief', payload);
      assert.equal(res.status, 400, `expected 400 for ${label}`);
      assert.equal(res.json.success, false);
      assert.equal(res.json.code, 'INVALID_NARRATION_BRIEF');
    }
  } finally {
    await new Promise<void>((r) => server.close(() => r()));
  }
});

test('POST /api/import-narration-brief enforces loopback/Origin guard with 403', async () => {
  const { server, port } = await startTestApp();
  try {
    const res = await requestJson(port, 'POST', '/api/import-narration-brief', buildValidBrief(), {
      Origin: 'https://evil.example',
    });
    assert.equal(res.status, 403);
    assert.equal(res.json.code, 'FORBIDDEN_ORIGIN');
  } finally {
    await new Promise<void>((r) => server.close(() => r()));
  }
});
