// @forge/resolver stub for integration tests: records definitions so
// tests can invoke resolver functions with fake payload/context, the
// same shape the UI Kit frontend sends via invoke().

export default class Resolver {
  constructor() {
    this.definitions = {};
  }

  define(name, fn) {
    this.definitions[name] = fn;
  }

  getDefinitions() {
    return this.definitions;
  }
}
