// Module resolution hook for integration tests: redirects the Forge
// platform imports (@forge/kvs, @forge/resolver) to in-memory stubs so
// store/resolvers/actions can run under plain `node --test` with no
// Atlassian account. Registered from test/integration.test.js via
// module.register() before the app modules are dynamically imported.

const STUBS = {
  '@forge/kvs': './forge-kvs-stub.mjs',
  '@forge/resolver': './forge-resolver-stub.mjs',
};

export async function resolve(specifier, context, nextResolve) {
  const stub = STUBS[specifier];
  if (stub) {
    return {
      url: new URL(stub, import.meta.url).href,
      shortCircuit: true,
    };
  }
  return nextResolve(specifier, context);
}
