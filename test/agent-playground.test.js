const test = require('node:test');
const assert = require('node:assert/strict');

const { createKeywordAgent, runScenario } = require('../index');

test('createKeywordAgent matches string and regex rules before falling back', async () => {
  const agent = createKeywordAgent({
    rules: [
      { match: 'hello', reply: 'hi there' },
      { match: /status/i, reply: 'all systems go' },
    ],
    fallback: 'not sure yet',
  });

  await assert.doesNotReject(async () => {
    const firstReply = await agent.respond({ messages: [{ role: 'user', content: 'say hello' }] });
    const secondReply = await agent.respond({ messages: [{ role: 'user', content: 'status report' }] });
    const fallbackReply = await agent.respond({ messages: [{ role: 'user', content: 'goodbye' }] });

    assert.equal(firstReply, 'hi there');
    assert.equal(secondReply, 'all systems go');
    assert.equal(fallbackReply, 'not sure yet');
  });
});

test('runScenario records transcript and expectation results', async () => {
  const agent = createKeywordAgent({
    rules: [
      { match: 'name', reply: 'I am the playground agent.' },
      { match: 'ping', reply: 'pong' },
    ],
    fallback: 'No rule matched.',
  });

  const result = await runScenario({
    agent,
    initialMessages: [{ role: 'system', content: 'You are helpful.' }],
    scenario: [
      { input: 'what is your name?', expect: 'I am the playground agent.' },
      { input: 'ping', expect: /^po/ },
      { input: 'unknown', expect: (output, transcript) => output === 'No rule matched.' && transcript.length === 7 },
    ],
  });

  assert.equal(result.passed, true);
  assert.deepEqual(
    result.steps.map(({ input, output, passed }) => ({ input, output, passed })),
    [
      { input: 'what is your name?', output: 'I am the playground agent.', passed: true },
      { input: 'ping', output: 'pong', passed: true },
      { input: 'unknown', output: 'No rule matched.', passed: true },
    ],
  );
  assert.deepEqual(result.transcript, [
    { role: 'system', content: 'You are helpful.' },
    { role: 'user', content: 'what is your name?' },
    { role: 'assistant', content: 'I am the playground agent.' },
    { role: 'user', content: 'ping' },
    { role: 'assistant', content: 'pong' },
    { role: 'user', content: 'unknown' },
    { role: 'assistant', content: 'No rule matched.' },
  ]);
});
