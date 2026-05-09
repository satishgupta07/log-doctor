const { makeEntry } = require('./types');

class PinoParser {
  parse(rawText) {
    let obj;
    try {
      obj = JSON.parse(rawText);
    } catch {
      return makeEntry({ message: rawText, rawText });
    }

    const {
      level, time, msg,
      hostname, pid, name,
      err, stack,
      ...rest
    } = obj;

    return makeEntry({
      timestamp: time ?? null,
      level: level ?? 'info',
      message: msg ?? err?.message ?? '',
      stackTrace: stack ?? err?.stack ?? null,
      context: { hostname, pid, name, ...rest },
      rawText,
    });
  }
}

module.exports = PinoParser;
