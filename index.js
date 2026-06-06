function toAgent(agent) {
  if (typeof agent === 'function') {
    return { respond: agent };
  }

  if (!agent || typeof agent.respond !== 'function') {
    throw new TypeError('An agent must be a function or expose a respond method.');
  }

  return agent;
}

function matchesRule(match, input, messages) {
  if (typeof match === 'function') {
    return Boolean(match(input, messages));
  }

  if (match instanceof RegExp) {
    match.lastIndex = 0;
    return match.test(input);
  }

  if (typeof match === 'string') {
    return input.includes(match);
  }

  return false;
}

function createKeywordAgent({ rules = [], fallback = 'No rule matched.' } = {}) {
  return {
    async respond({ messages }) {
      const latestUserMessage = [...messages].reverse().find((message) => message.role === 'user');
      const input = latestUserMessage?.content ?? '';
      const matchedRule = rules.find((rule) => matchesRule(rule.match, input, messages));
      return matchedRule ? matchedRule.reply : fallback;
    },
  };
}

function evaluateExpectation(expectation, output, transcript) {
  if (typeof expectation === 'undefined') {
    return true;
  }

  if (typeof expectation === 'function') {
    return Boolean(expectation(output, transcript));
  }

  if (expectation instanceof RegExp) {
    expectation.lastIndex = 0;
    return expectation.test(output);
  }

  if (typeof expectation === 'string') {
    return output === expectation;
  }

  throw new TypeError('Scenario expectations must be a string, RegExp, or function.');
}

async function runScenario({ agent, scenario = [], initialMessages = [] } = {}) {
  const runnableAgent = toAgent(agent);
  const transcript = [...initialMessages.map((message) => ({ ...message }))];
  const steps = [];

  for (const step of scenario) {
    const userMessage = { role: 'user', content: String(step.input ?? '') };
    transcript.push(userMessage);

    const output = await runnableAgent.respond({
      messages: transcript.map((message) => ({ ...message })),
      step,
      stepIndex: steps.length,
    });

    const assistantMessage = { role: 'assistant', content: String(output ?? '') };
    transcript.push(assistantMessage);

    steps.push({
      input: userMessage.content,
      output: assistantMessage.content,
      passed: evaluateExpectation(step.expect, assistantMessage.content, transcript.map((message) => ({ ...message }))),
    });
  }

  return {
    transcript,
    steps,
    passed: steps.every((step) => step.passed),
  };
}

module.exports = {
  createKeywordAgent,
  runScenario,
};
