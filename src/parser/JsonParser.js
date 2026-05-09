const { makeEntry } = require('./types');

class JsonParser {
  parse(rawText) {
    let obj;
    try {
      obj = JSON.parse(rawText);
    } catch {
      return makeEntry({ message: rawText, rawText });
    }

    const {
      level, severity,
      message, msg, error,
      timestamp, time, ts,
      stack, stackTrace,
      err,
      ...rest
    } = obj;

    const resolvedMessage =
      message ??
      msg ??
      (typeof error === 'string' ? error : error?.message) ??
      err?.message ??
      '';

    const resolvedStack =
      stack ??
      stackTrace ??
      (typeof error === 'object' ? error?.stack : null) ??
      err?.stack ??
      null;

    return makeEntry({
      timestamp: timestamp ?? time ?? ts ?? null,
      level: level ?? severity ?? 'info',
      message: resolvedMessage,
      stackTrace: resolvedStack,
      context: rest,
      rawText,
    });
  }
}

module.exports = JsonParser;
