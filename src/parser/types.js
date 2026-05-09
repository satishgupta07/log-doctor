/**
 * @typedef {Object} NormalizedLogEntry
 * @property {string|null} timestamp   ISO 8601 timestamp, or null if absent
 * @property {'error'|'warn'|'info'|'debug'} level
 * @property {string} message          Primary error message
 * @property {string|null} stackTrace  Multi-line stack trace, or null
 * @property {Object} context          Extra metadata (provider-specific fields)
 * @property {string} rawText          Original text (for hashing & traceability)
 */

const LEVEL_ALIASES = {
  fatal:    'error',
  error:    'error',
  err:      'error',
  severe:   'error',
  critical: 'error',
  crit:     'error',
  emerg:    'error',
  alert:    'error',
  warn:     'warn',
  warning:  'warn',
  info:     'info',
  notice:   'info',
  log:      'info',
  debug:    'debug',
  trace:    'debug',
  verbose:  'debug',
};

// Pino numeric levels: https://github.com/pinojs/pino/blob/main/docs/api.md#levels
const PINO_LEVEL = {
  60: 'error', // fatal
  50: 'error',
  40: 'warn',
  30: 'info',
  20: 'debug',
  10: 'debug', // trace
};

function normalizeLevel(input) {
  if (input == null) return 'info';
  if (typeof input === 'number') return PINO_LEVEL[input] || 'info';
  const k = String(input).trim().toLowerCase();
  return LEVEL_ALIASES[k] || 'info';
}

function normalizeTimestamp(ts) {
  if (ts == null) return null;
  if (typeof ts === 'number') {
    // Heuristic: < 1e12 → seconds, otherwise milliseconds
    const ms = ts < 1e12 ? ts * 1000 : ts;
    const d = new Date(ms);
    return Number.isNaN(d.getTime()) ? null : d.toISOString();
  }
  if (typeof ts === 'string') {
    const d = new Date(ts);
    return Number.isNaN(d.getTime()) ? null : d.toISOString();
  }
  return null;
}

function makeEntry({
  timestamp = null,
  level = 'info',
  message = '',
  stackTrace = null,
  context = {},
  rawText = '',
} = {}) {
  return {
    timestamp: normalizeTimestamp(timestamp),
    level: normalizeLevel(level),
    message: String(message ?? ''),
    stackTrace: stackTrace || null,
    context: context || {},
    rawText: String(rawText ?? ''),
  };
}

module.exports = {
  LEVEL_ALIASES,
  PINO_LEVEL,
  normalizeLevel,
  normalizeTimestamp,
  makeEntry,
};
