const { makeEntry } = require('./types');

const ERROR_TYPE_RE = /(?:Error|Exception|Warning)\b/;
const STACK_LINE_RE = /^\s+at\s+/;

class StackTraceParser {
  parse(rawText) {
    const text = String(rawText ?? '');
    const lines = text.split('\n');

    const firstNonEmpty = lines.find((l) => l.trim() !== '') || '';
    const message = firstNonEmpty.trim();

    const stackLines = lines.filter((l) => STACK_LINE_RE.test(l));
    const stackTrace = stackLines.length
      ? stackLines.map((l) => l.trim()).join('\n')
      : null;

    const level = ERROR_TYPE_RE.test(message) ? 'error' : 'info';

    return makeEntry({ level, message, stackTrace, rawText });
  }
}

module.exports = StackTraceParser;
