const { makeEntry } = require('./types');

const WINSTON_RE = /^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})?)\s*\[(\w+)\]:?\s*([\s\S]*)$/;
const STACK_SPLIT_RE = /\n\s+at\s+/;

class WinstonParser {
  parse(rawText) {
    const match = rawText.match(WINSTON_RE);
    if (!match) {
      return makeEntry({ message: rawText, rawText });
    }
    const [, datePart, timePart, level, body] = match;

    let message = body;
    let stackTrace = null;
    const stackIdx = body.search(STACK_SPLIT_RE);
    if (stackIdx >= 0) {
      message = body.slice(0, stackIdx).trim();
      stackTrace = body.slice(stackIdx).trim();
    } else {
      message = body.trim();
    }

    return makeEntry({
      timestamp: `${datePart}T${timePart.includes('Z') || /[+-]\d{2}/.test(timePart) ? timePart : `${timePart}Z`}`,
      level,
      message,
      stackTrace,
      rawText,
    });
  }
}

module.exports = WinstonParser;
