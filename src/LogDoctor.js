const NOT_IMPLEMENTED = 'Not implemented yet — see docs/ROADMAP.md';

class LogDoctor {
  constructor(options = {}) {
    const {
      provider = 'groq',
      apiKey,
      model,
      cache = true,
      alerts = null,
    } = options;

    this.options = { provider, apiKey, model, cache, alerts };
  }

  async analyze(logString) {
    void logString;
    throw new Error(NOT_IMPLEMENTED);
  }

  async analyzeFile(filePath) {
    void filePath;
    throw new Error(NOT_IMPLEMENTED);
  }

  async analyzeStream(stream) {
    void stream;
    throw new Error(NOT_IMPLEMENTED);
  }

  async analyzeBatch(logs) {
    void logs;
    throw new Error(NOT_IMPLEMENTED);
  }

  watch(filePath, options) {
    void filePath;
    void options;
    throw new Error(NOT_IMPLEMENTED);
  }
}

module.exports = LogDoctor;
