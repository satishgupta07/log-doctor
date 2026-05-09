# log-doctor

> AI-powered log analyzer — diagnose errors instantly using Groq.

## Install

```bash
npm install log-doctor
```

## Usage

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
// {
//   rootCause: "'users' prop is undefined on first render",
//   severity: 'high',
//   fix: "Provide a default value: ({ users = [] }) => ...",
//   codeSnippet: "function UserList({ users = [] }) { ... }",
//   possibleCauses: [...],
//   explanation: "..."
// }
```

### Analyze a log file

```js
const result = await doctor.analyzeFile('./logs/app.log');
```

### Watch a log file in real time

```js
doctor.watch('./logs/app.log', {
  onDiagnosis: (d) => console.log(`[${d.severity}] ${d.rootCause}`),
});
```

## Options

```js
new LogDoctor({
  provider: 'groq',           // 'groq' | 'ollama' | 'custom'
  apiKey: 'gsk_...',          // required for cloud providers
  model: 'llama-3.1-70b-versatile',
  cache: true,
});
```

Get a free Groq API key at [console.groq.com](https://console.groq.com).

## License

MIT
