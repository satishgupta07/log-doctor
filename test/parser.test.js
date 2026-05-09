const fs = require('fs');
const path = require('path');
const {
  Parser,
  FormatDetector,
  JsonParser,
  PinoParser,
  WinstonParser,
  PlainTextParser,
  StackTraceParser,
} = require('../src/parser');

const fixture = (name) =>
  fs.readFileSync(path.join(__dirname, 'fixtures', name), 'utf8').trim();

describe('FormatDetector', () => {
  const detector = new FormatDetector();

  test('detects winston format', () => {
    expect(detector.detect('2024-01-15 10:23:01 [error]: oops')).toBe('winston');
  });

  test('detects pino (numeric level) as pino', () => {
    expect(detector.detect('{"level":50,"time":1234,"msg":"timeout"}')).toBe('pino');
  });

  test('detects json (string level) as json', () => {
    expect(detector.detect('{"level":"error","message":"auth"}')).toBe('json');
  });

  test('detects plaintext for unrecognized', () => {
    expect(detector.detect('Just some text')).toBe('plaintext');
  });

  test('detects stack trace primary', () => {
    expect(detector.detect('TypeError: x is undefined\n    at foo (a.js:1:1)')).toBe('stacktrace');
  });

  test('handles empty / non-string input as plaintext', () => {
    expect(detector.detect('')).toBe('plaintext');
    expect(detector.detect(null)).toBe('plaintext');
    expect(detector.detect(undefined)).toBe('plaintext');
  });

  test('falls back to plaintext when JSON-looking text is invalid', () => {
    expect(detector.detect('{not json')).toBe('plaintext');
  });
});

describe('JsonParser', () => {
  const parser = new JsonParser();

  test('extracts level, message, timestamp, and context', () => {
    const r = parser.parse(fixture('sample-json.log'));
    expect(r.level).toBe('error');
    expect(r.message).toBe('Auth failed');
    expect(r.timestamp).toBe('2024-01-15T10:23:01.000Z');
    expect(r.context.userId).toBe('u_123');
    expect(r.context.route).toBe('/api/login');
  });

  test('handles malformed JSON gracefully', () => {
    const r = parser.parse('{not json');
    expect(r.level).toBe('info');
    expect(r.message).toBe('{not json');
  });

  test('reads stack from `error.stack`', () => {
    const r = parser.parse(JSON.stringify({
      level: 'error',
      message: 'boom',
      error: { stack: 'Error: boom\n    at foo (a.js:1:1)' },
    }));
    expect(r.stackTrace).toMatch(/at foo/);
  });
});

describe('PinoParser', () => {
  const parser = new PinoParser();

  test('parses pino fixture', () => {
    const r = parser.parse(fixture('sample-pino.log'));
    expect(r.level).toBe('error');
    expect(r.message).toBe('Connection timeout');
    expect(r.timestamp).toBe('2024-01-15T10:16:21.000Z');
    expect(r.context.hostname).toBe('app-1');
    expect(r.context.pid).toBe(1234);
    expect(r.context.reqId).toBe('req-7');
  });

  test('maps numeric levels correctly', () => {
    const cases = [
      [60, 'error'],
      [50, 'error'],
      [40, 'warn'],
      [30, 'info'],
      [20, 'debug'],
      [10, 'debug'],
    ];
    for (const [num, expected] of cases) {
      const r = parser.parse(JSON.stringify({ level: num, msg: 'x' }));
      expect(r.level).toBe(expected);
    }
  });
});

describe('WinstonParser', () => {
  const parser = new WinstonParser();

  test('parses winston fixture', () => {
    const r = parser.parse(fixture('sample-winston.log'));
    expect(r.level).toBe('error');
    expect(r.message).toBe('Database connection refused');
    expect(r.timestamp).toBe('2024-01-15T10:23:01.000Z');
  });

  test('extracts embedded stack trace from body', () => {
    const r = parser.parse(
      '2024-01-15 10:23:01 [error]: Cannot read x\n    at foo (a.js:1:1)\n    at bar (b.js:2:2)'
    );
    expect(r.message).toBe('Cannot read x');
    expect(r.stackTrace).toMatch(/at foo/);
    expect(r.stackTrace).toMatch(/at bar/);
  });
});

describe('PlainTextParser', () => {
  const parser = new PlainTextParser();

  test('detects ERROR keyword and strips prefix', () => {
    const r = parser.parse(fixture('sample-plain.log'));
    expect(r.level).toBe('error');
    expect(r.message).toBe("Cannot read property 'x' of undefined");
  });

  test('defaults to info when no level keyword', () => {
    const r = parser.parse('Just a plain message');
    expect(r.level).toBe('info');
    expect(r.message).toBe('Just a plain message');
  });

  test('extracts embedded stack trace', () => {
    const r = parser.parse('ERROR: boom\n    at foo (a.js:1:1)');
    expect(r.stackTrace).toMatch(/at foo/);
    expect(r.message).toBe('boom');
  });
});

describe('StackTraceParser', () => {
  const parser = new StackTraceParser();

  test('parses stack trace fixture', () => {
    const r = parser.parse(fixture('sample-stacktrace.log'));
    expect(r.level).toBe('error');
    expect(r.message).toMatch(/^TypeError:/);
    expect(r.stackTrace).toMatch(/UserList/);
    expect(r.stackTrace.split('\n').length).toBe(3);
  });
});

describe('Parser (orchestrator)', () => {
  const parser = new Parser();

  test.each([
    ['sample-winston.log',     'error', /Database connection refused/],
    ['sample-pino.log',        'error', /Connection timeout/],
    ['sample-json.log',        'error', /Auth failed/],
    ['sample-plain.log',       'error', /Cannot read property/],
    ['sample-stacktrace.log',  'error', /^TypeError:/],
  ])('parses %s as level=%s with matching message', (file, level, msgRe) => {
    const r = parser.parse(fixture(file));
    expect(r.level).toBe(level);
    expect(r.message).toMatch(msgRe);
  });

  test('returns the normalized shape with all fields', () => {
    const r = parser.parse('plain text log');
    expect(r).toEqual(expect.objectContaining({
      timestamp: null,
      level: 'info',
      message: 'plain text log',
      stackTrace: null,
      context: {},
      rawText: 'plain text log',
    }));
  });

  test('honours format hint', () => {
    const r = parser.parse('not really winston', 'plaintext');
    expect(r.level).toBe('info');
    expect(r.message).toBe('not really winston');
  });
});
