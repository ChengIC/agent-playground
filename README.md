# agent-playground

A tiny playground for building agents and exercising them with a lightweight harness.

## Install

```bash
npm install
```

## Run tests

```bash
npm test
```

## Example

```js
const { createKeywordAgent, runScenario } = require('./index');

async function main() {
  const agent = createKeywordAgent({
    rules: [
      { match: 'hello', reply: 'Hi there!' },
      { match: /weather/i, reply: 'It is always sunny in the playground.' },
    ],
    fallback: 'Try teaching me a new rule.',
  });

  const result = await runScenario({
    agent,
    scenario: [
      { input: 'hello', expect: 'Hi there!' },
      { input: 'weather', expect: /sunny/ },
    ],
  });

  console.log(result);
}

main();
```
