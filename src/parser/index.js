const FormatDetector = require('./FormatDetector');
const JsonParser = require('./JsonParser');
const PinoParser = require('./PinoParser');
const WinstonParser = require('./WinstonParser');
const PlainTextParser = require('./PlainTextParser');
const StackTraceParser = require('./StackTraceParser');

class Parser {
  constructor() {
    this.detector = new FormatDetector();
    this.parsers = {
      json:       new JsonParser(),
      pino:       new PinoParser(),
      winston:    new WinstonParser(),
      plaintext:  new PlainTextParser(),
      stacktrace: new StackTraceParser(),
    };
  }

  parse(rawText, format) {
    const fmt = format || this.detector.detect(rawText);
    const parser = this.parsers[fmt] || this.parsers.plaintext;
    return parser.parse(rawText);
  }
}

module.exports = {
  Parser,
  FormatDetector,
  JsonParser,
  PinoParser,
  WinstonParser,
  PlainTextParser,
  StackTraceParser,
};
