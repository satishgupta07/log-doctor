const WINSTON_RE = /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})?\s*\[\w+\]/;
const STACKTRACE_RE = /^[A-Za-z_$][\w$]*(?:Error|Exception|Warning)?:[^\n]*\n\s+at\s+/;

class FormatDetector {
  detect(rawText) {
    if (!rawText || typeof rawText !== 'string') return 'plaintext';
    const text = rawText.trim();
    if (!text) return 'plaintext';

    if (text.startsWith('{')) {
      try {
        const obj = JSON.parse(text);
        if (typeof obj.level === 'number') return 'pino';
        return 'json';
      } catch {
        // fall through
      }
    }

    if (WINSTON_RE.test(text)) return 'winston';
    if (STACKTRACE_RE.test(text)) return 'stacktrace';

    return 'plaintext';
  }
}

module.exports = FormatDetector;
