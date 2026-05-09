/**
 * test-groq.js
 *
 * Run this script to verify your Groq API key is working correctly.
 *
 * Usage:
 *   node test-groq.js
 */

require('dotenv').config();
const axios = require('axios');

const GROQ_API_KEY = process.env.GROQ_API_KEY;
const GROQ_URL     = 'https://api.groq.com/openai/v1/chat/completions';
const MODEL        = 'llama-3.1-70b-versatile';

async function testGroqConnection() {
  console.log('---------------------------------------');
  console.log('  log-doctor — Groq Connection Test');
  console.log('---------------------------------------\n');

  // Step 1: Check API key exists
  if (!GROQ_API_KEY || GROQ_API_KEY === 'your_groq_api_key_here') {
    console.error('ERROR: GROQ_API_KEY is not set in your .env file.');
    console.error('       Open .env and paste your key from console.groq.com\n');
    process.exit(1);
  }

  console.log('✓  API key found in .env');
  console.log(`✓  Model: ${MODEL}`);
  console.log('   Sending test request to Groq...\n');

  // Step 2: Send a real request to Groq
  try {
    const response = await axios.post(
      GROQ_URL,
      {
        model:    MODEL,
        messages: [
          {
            role:    'system',
            content: 'You are a helpful assistant. Reply with only valid JSON.'
          },
          {
            role:    'user',
            content: 'Return this exact JSON: { "status": "ok", "message": "Groq is working" }'
          }
        ],
        temperature: 0,
        max_tokens:  50
      },
      {
        headers: {
          'Authorization': `Bearer ${GROQ_API_KEY}`,
          'Content-Type':  'application/json'
        }
      }
    );

    const content = response.data.choices[0].message.content;
    const usage   = response.data.usage;

    console.log('✓  Groq responded successfully');
    console.log(`✓  Response : ${content.trim()}`);
    console.log(`✓  Tokens   : ${usage.prompt_tokens} prompt + ${usage.completion_tokens} completion`);
    console.log(`✓  Model    : ${response.data.model}`);
    console.log('\n---------------------------------------');
    console.log('  All checks passed! Ready to build.');
    console.log('---------------------------------------\n');

  } catch (error) {
    if (error.response) {
      const status = error.response.status;
      const msg    = error.response.data?.error?.message || 'Unknown error';

      console.error(`ERROR: Groq API returned ${status}`);

      if (status === 401) {
        console.error('       Your API key is invalid or expired.');
        console.error('       Generate a new key at console.groq.com\n');
      } else if (status === 429) {
        console.error('       Rate limit hit. Wait a moment and try again.\n');
      } else {
        console.error(`       ${msg}\n`);
      }
    } else {
      console.error('ERROR: Could not reach Groq API.');
      console.error('       Check your internet connection.\n');
      console.error(error.message);
    }

    process.exit(1);
  }
}

testGroqConnection();
