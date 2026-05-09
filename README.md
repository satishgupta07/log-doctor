# log-doctor

> AI-powered log analyzer — diagnose errors instantly using Groq, Ollama, or any OpenAI-compatible API.

`log-doctor` reads your error logs, sends them to a Large Language Model, and returns a structured diagnosis: root cause, severity, fix suggestion, and a corrected code snippet. It works with raw strings, files, streams, or live-tailed log files.

---

## Table of Contents

- [Why log-doctor](#why-log-doctor)
- [Status](#status)
- [Install](#install)
- [Quick Start](#quick-start)
- [Configuration](#configuration)
- [API Reference](#api-reference)
- [Diagnosis Object](#diagnosis-object)
- [Providers](#providers)
- [Supported Log Formats](#supported-log-formats)
- [Output Reporters](#output-reporters)
- [CLI Usage](#cli-usage)
- [Recipes](#recipes)
- [Caching](#caching)
- [Environment Variables](#environment-variables)
- [Roadmap](#roadmap)
- [License](#license)

---

## Why log-doctor

Reading stack traces is slow. `log-doctor` does the first pass for you:

- **Auto-detects format** — JSON, Winston, Pino, Morgan, plain text, multi-line stack traces.
- **Free by default** — uses [Groq](https://console.groq.com) (free tier, fast Llama 3.1 70B inference). Swap to local Ollama for zero-network/private setups.
- **Structured output** — every diagnosis is a JSON object with the same shape, so you can pipe it into dashboards, alerts, or PR comments.
- **Caches by error hash** — the same error never costs you two API calls.
- **Real-time watching** — tail a log file and get diagnoses as new errors stream in.
- **Pluggable** — provider, parser, and reporter layers are independent. BYO model, BYO format, BYO output.

---

## Status

`log-doctor` is in active development. Phase milestones are tracked in [`docs/ROADMAP.md`](docs/ROADMAP.md). The public API in this README reflects the **target v1.0** surface — some methods may be stubbed in pre-1.0 releases. Check `package.json` version and the [Roadmap](#roadmap) section below for what works in your installed version.

---

## Install

```bash
npm install log-doctor
```

**Requirements:** Node.js `>= 18` (native `fetch`, modern stream APIs).

You will also need an API key from your chosen provider — see [Providers](#providers).

---

## Quick Start

```js
const { LogDoctor } = require('log-doctor');

const doctor = new LogDoctor({
  provider: 'groq',
  apiKey: process.env.GROQ_API_KEY,
});

const result = await doctor.analyze(`
  TypeError: Cannot read properties of undefined (reading 'map')
    at UserList (/app/components/UserList.jsx:42:18)
`);

console.log(result);
//  {
//    rootCause:  "'users' prop is undefined on first render",
//    severity:   'high',
//    fix:        "Provide a default value: ({ users = [] }) => ...",
//    codeSnippet: "function UserList({ users = [] }) { ... }",
//    possibleCauses: [
//      'Parent component renders before fetch resolves',
//      'API returned null instead of an array'
//    ],
//    explanation: "React tries to call .map() on `users` before the fetch...",
//  }
```

That's it. One config object, one method call, one structured diagnosis.

---

## Configuration

```js
new LogDoctor({
  provider: 'groq',           // 'groq' | 'ollama' | 'custom'
  apiKey: 'gsk_...',          // required for cloud providers
  model: 'llama-3.1-70b-versatile',
  baseUrl: undefined,         // override for ollama / custom
  cache: true,                // in-memory MD5 cache (default: true)
  alerts: {                   // optional alerting on critical errors
    slackWebhook: process.env.SLACK_WEBHOOK_URL,
  },
});
```

| Option | Type | Default | Description |
|---|---|---|---|
| `provider` | `string` | `'groq'` | One of `'groq'`, `'ollama'`, `'custom'`. |
| `apiKey` | `string` | — | API key for cloud providers. Required for Groq. |
| `model` | `string` | provider-specific | Model name. Groq default: `llama-3.1-70b-versatile`. Ollama default: `llama3`. |
| `baseUrl` | `string` | provider-specific | Override API endpoint. Useful for Ollama (`http://localhost:11434`) or any OpenAI-compatible service. |
| `cache` | `boolean` \| `object` | `true` | Disable, or pass `{ ttl, maxSize }` for fine-grained control. |
| `alerts` | `object` | `null` | `{ slackWebhook?, email?, webhook? }`. Fires on `severity === 'critical'`. |
| `temperature` | `number` | `0.1` | Lower = more consistent JSON output. Don't raise unless you know why. |
| `maxTokens` | `number` | `1000` | Cap on response length. |

---

## API Reference

### `new LogDoctor(options)`

Create a doctor instance. See [Configuration](#configuration).

---

### `doctor.analyze(logString)` → `Promise<Diagnosis>`

Analyze a raw string of log text. Auto-detects format.

```js
const result = await doctor.analyze('ERROR: connection refused at db.js:12');
```

---

### `doctor.analyzeFile(filePath)` → `Promise<Diagnosis[] | Diagnosis>`

Read a log file from disk and analyze it. If the file contains multiple distinct errors, returns an array.

```js
const results = await doctor.analyzeFile('./logs/app.log');
results.forEach(r => console.log(r.severity, r.rootCause));
```

---

### `doctor.analyzeStream(readable)` → `Promise<Diagnosis[]>`

Consume a Node.js `Readable` stream until it ends, then analyze.

```js
const fs = require('fs');
const stream = fs.createReadStream('./logs/app.log');
const results = await doctor.analyzeStream(stream);
```

---

### `doctor.analyzeBatch(logs)` → `Promise<Diagnosis[]>`

Analyze an array of log strings. Similar errors are grouped (one AI call per group).

```js
const results = await doctor.analyzeBatch([
  'TypeError: x is undefined',
  'TypeError: y is undefined',
  'ECONNREFUSED 127.0.0.1:5432',
]);
```

---

### `doctor.watch(filePath, options)` → `Watcher`

Tail a log file in real time. Each new error fires `onDiagnosis`.

```js
const watcher = doctor.watch('./logs/app.log', {
  onDiagnosis: (d) => console.log(`[${d.severity}] ${d.rootCause}`),
  onError: (err) => console.error(err),
  filter: (entry) => entry.level === 'error', // optional
});

// Later:
watcher.stop();
```

---

## Diagnosis Object

Every method returns this shape (or an array of them):

```ts
{
  rootCause:      string;                 // why the error happened
  severity:       'critical' | 'high' | 'medium' | 'low';
  fix:            string;                 // how to fix it
  codeSnippet:    string;                 // corrected code example
  possibleCauses: string[];               // ranked list of theories
  explanation:    string;                 // plain-English breakdown

  // Added by the analysis engine:
  pattern?:       { isRecurring: boolean; occurrences: number; firstSeen: Date; lastSeen: Date };
  relatedErrors?: string[];               // hashes of similar errors

  // Original log entry (for traceability):
  source: {
    timestamp:  string | null;
    level:      'error' | 'warn' | 'info' | 'debug';
    message:    string;
    stackTrace: string | null;
    rawText:    string;
  };
}
```

---

## Providers

### Groq (default — free, cloud)

Get a free key at [console.groq.com](https://console.groq.com). Llama 3.1 70B is fast and excellent at code analysis.

```js
new LogDoctor({
  provider: 'groq',
  apiKey: process.env.GROQ_API_KEY,
  model: 'llama-3.1-70b-versatile', // or 'llama-3.1-8b-instant' for speed
});
```

### Ollama (free, local, private)

Run models on your own machine. No data leaves your network.

```bash
# Install Ollama: https://ollama.com
ollama pull llama3
ollama serve
```

```js
new LogDoctor({
  provider: 'ollama',
  model: 'llama3',
  baseUrl: 'http://localhost:11434', // default
});
```

### Custom (any OpenAI-compatible API)

Works with OpenAI, Together, Anyscale, vLLM, LM Studio, etc.

```js
new LogDoctor({
  provider: 'custom',
  apiKey: process.env.OPENAI_API_KEY,
  baseUrl: 'https://api.openai.com/v1',
  model: 'gpt-4o-mini',
});
```

---

## Supported Log Formats

| Format | Example |
|---|---|
| Plain text | `ERROR: Cannot read property 'x' of undefined` |
| JSON | `{"level":"error","msg":"DB failed","time":1700000000}` |
| Winston | `2024-01-15 10:23:01 [error]: Connection refused` |
| Pino | `{"level":50,"time":1700000000,"msg":"timeout"}` |
| Morgan (HTTP) | `GET /api/users 500 23ms` |
| Stack traces | Multi-line Node.js / browser stack traces |

Format detection is automatic. To force a parser, pass `{ format: 'winston' }` in options.

---

## Output Reporters

Reporters take a diagnosis and emit it somewhere.

```js
const { LogDoctor, reporters } = require('log-doctor');

const doctor = new LogDoctor({ provider: 'groq', apiKey: '...' });
const result = await doctor.analyze(logText);

// Console (colored)
new reporters.ConsoleReporter().print(result);

// JSON file
new reporters.JsonReporter().save(result, './reports/diagnosis.json');

// HTML report
new reporters.HtmlReporter().save(result, './reports/diagnosis.html');

// Slack alert (only on critical)
new reporters.AlertManager({
  slackWebhook: process.env.SLACK_WEBHOOK_URL,
}).onCritical(result);
```

**Console output preview:**

```
  LOG DOCTOR DIAGNOSIS
  ─────────────────────────────────────────
  Severity   : HIGH
  Root Cause : 'users' prop is undefined on first render
  Fix        : Add default value → ({ users = [] }) => ...
  ─────────────────────────────────────────
```

---

## CLI Usage

Install globally or use `npx`:

```bash
npx log-doctor analyze ./logs/app.log
npx log-doctor watch ./logs/app.log
npx log-doctor analyze "TypeError: x is undefined at app.js:10"
```

Set your API key once in a `.env` file at the project root:

```
GROQ_API_KEY=gsk_your_key_here
```

CLI flags:

| Flag | Description |
|---|---|
| `--provider <name>` | Override provider (`groq` \| `ollama` \| `custom`). |
| `--model <name>` | Override model. |
| `--format <fmt>` | Force a parser (`json` \| `winston` \| `pino` \| `plaintext`). |
| `--out <path>` | Write a JSON/HTML report instead of printing. |
| `--no-cache` | Skip the cache for this run. |

---

## Recipes

### Express error middleware

Auto-diagnose every uncaught error in your Express app:

```js
const express = require('express');
const { LogDoctor } = require('log-doctor');

const app = express();
const doctor = new LogDoctor({ provider: 'groq', apiKey: process.env.GROQ_API_KEY });

app.use((err, req, res, next) => {
  doctor
    .analyze(err.stack)
    .then(d => console.error('[log-doctor]', d.severity, d.rootCause))
    .catch(() => {});

  res.status(500).json({ error: 'Internal Server Error' });
});
```

### Real-time log watching with Slack alerts

```js
const { LogDoctor } = require('log-doctor');

const doctor = new LogDoctor({
  provider: 'groq',
  apiKey: process.env.GROQ_API_KEY,
  alerts: { slackWebhook: process.env.SLACK_WEBHOOK_URL },
});

doctor.watch('./logs/app.log', {
  onDiagnosis: (d) => {
    if (d.severity === 'critical') {
      console.error('CRITICAL:', d.rootCause);
    }
  },
});
```

### Batch-analyze yesterday's logs in CI

```js
const { LogDoctor } = require('log-doctor');
const fs = require('fs/promises');

const doctor = new LogDoctor({ provider: 'groq', apiKey: process.env.GROQ_API_KEY });
const lines = (await fs.readFile('./logs/yesterday.log', 'utf8')).split('\n');
const results = await doctor.analyzeBatch(lines.filter(Boolean));

const critical = results.filter(r => r.severity === 'critical');
if (critical.length > 0) {
  console.error(`${critical.length} critical issues found`);
  process.exit(1);
}
```

---

## Caching

`log-doctor` hashes each log entry's normalized message with MD5 and caches the diagnosis in memory. The same error never makes two API calls in a single process.

```js
new LogDoctor({
  cache: true,                 // default: in-memory, unbounded
  // or:
  cache: { maxSize: 500 },     // LRU eviction after 500 unique errors
  // or:
  cache: false,                // disable entirely
});
```

To clear manually:

```js
doctor.cache.clear();
```

---

## Environment Variables

| Variable | Purpose |
|---|---|
| `GROQ_API_KEY` | Groq provider key. |
| `OPENAI_API_KEY` | When using `provider: 'custom'` with OpenAI. |
| `LOG_DOCTOR_PROVIDER` | Override default provider. |
| `LOG_DOCTOR_MODEL` | Override default model. |
| `SLACK_WEBHOOK_URL` | Webhook for `AlertManager`. |

`log-doctor` does **not** call `dotenv.config()` for you — load env vars in your app entry point.

---

## Roadmap

See [`docs/ROADMAP.md`](docs/ROADMAP.md) for the full phase plan. Headline:

| Phase | Status |
|---|---|
| 1. Project Setup | ✅ Done |
| 2. Public API Design | ✅ Done |
| 3. Log Parser | ⏳ Next |
| 4. AI Engine (Groq) | ⏳ Pending |
| 5. Analysis Engine | ⏳ Pending |
| 6. Input & Output Layers | ⏳ Pending |
| 7. Testing | ⏳ Pending |
| 8. CLI Tool | ⏳ Pending |
| 9. Documentation | ⏳ Pending |
| 10. Publish to npm | ⏳ Pending |

---

## Contributing

Issues and PRs welcome. See [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) for the layer-by-layer design before submitting changes.

---

## License

[MIT](./LICENSE)
