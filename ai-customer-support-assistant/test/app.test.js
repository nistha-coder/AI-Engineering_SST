import assert from 'node:assert/strict';
import { once } from 'node:events';
import { test } from 'node:test';
import { createApp } from '../src/app.js';

const valid = {
  customerName: 'Rahul',
  complaint: 'My parcel arrived damaged.',
  tone: 'professional',
};

async function start(t, draftReply) {
  const server = createApp({ draftReply }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise((resolve) => server.close(resolve)));
  return (body) => fetch(`http://127.0.0.1:${server.address().port}/support/reply`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

test('accepts all three tones and returns only the reply text', async (t) => {
  const calls = [];
  const draft = 'Damaged products are eligible for replacement after verification.';
  const post = await start(t, async (input) => {
    calls.push(input);
    return `  ${draft}  `;
  });

  const tones = ['professional', 'friendly', 'apologetic'];
  for (const tone of tones) {
    const res = await post({ ...valid, customerName: ' Rahul ', tone });
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { response: draft });
  }
  assert.deepEqual(calls, tones.map((tone) => ({ ...valid, tone })));
});

test('invalid requests return 400 without calling Gemini', async (t) => {
  let calls = 0;
  const post = await start(t, async () => { calls += 1; });
  const invalid = [
    { ...valid, complaint: '' },
    { ...valid, complaint: '   ' },
    { ...valid, complaint: 42 },
    { ...valid, customerName: undefined },
    { ...valid, customerName: ' ' },
    { ...valid, tone: undefined },
    { ...valid, tone: false },
    { ...valid, tone: 'angry' },
    { ...valid, tone: 'toString' },
    [],
    'null',
    '{broken',
  ];
  for (const body of invalid) {
    const res = await post(body);
    assert.equal(res.status, 400, JSON.stringify(body));
    assert.equal(typeof (await res.json()).error, 'string');
  }
  assert.equal(calls, 0);
});

test('model errors and empty replies return generic 502 errors', async (t) => {
  let calls = 0;
  const post = await start(t, async () => {
    calls += 1;
    if (calls === 1) throw new Error('Provider details');
    return '  ';
  });
  for (let i = 0; i < 2; i += 1) {
    const res = await post(valid);
    assert.equal(res.status, 502);
    assert.deepEqual(await res.json(), { error: 'Unable to generate a support reply.' });
  }
});
