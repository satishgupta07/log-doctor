const { makeEntry } = require('./types');

const LEVEL_RE = /\b(FATAL|ERROR|WARN(?:ING)?|INFO|DEBUG|TRACE)\b/i;
const STACK_SPLIT_RE = /\n\s+at\s+/;
const PREFIX_STRIP_RE = /^(?:FATAL|ERROR|WARN(?:ING)?|INFO|DEBUG|TRACE)\s*[:\-]?\s*/i;

class PlainTextParser {
  parse(rawText) {
    const text = String(rawText ?? '');

    let message;
    let stackTrace = null;
    const stackIdx = text.search(STACK_SPLIT_RE);
    if (stackIdx >= 0) {
      message = text.slice(0, stackIdx).trim();
      stackTrace = text.slice(stackIdx).trim();
    } else {
      message = text.trim();
    }

    const lvlMatch = text.match(LEVEL_RE);
    const level = lvlMatch ? lvlMatch[1] : 'info';

    message = message.replace(PREFIX_STRIP_RE, '');

    return makeEntry({ level, message, stackTrace, rawText });
  }
}

module.exports = PlainTextParser;
