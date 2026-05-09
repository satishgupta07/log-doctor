require('dotenv').config();

const { LogDoctor } = require('../src');

const doctor = new LogDoctor({
  provider: 'groq',
  apiKey: process.env.GROQ_API_KEY,
  model: 'llama-3.1-70b-versatile',
});

async function main() {
  const sample = `
    TypeError: Cannot read properties of undefined (reading 'map')
      at UserList (/app/components/UserList.jsx:42:18)
  `;

  const result = await doctor.analyze(sample);
  console.log(result);
}

main().catch((err) => {
  console.error(err.message);
  process.exitCode = 1;
});
