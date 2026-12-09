/**
 * Node's type-stripping test runner does not add `.ts` to extensionless
 * imports. The app resolves those through Vite. This hook is only for
 * `node --test` so server modules can be imported the same way.
 */
const REAL_EXT = /\.(tsx?|jsx?|mjs|cjs|json|css|sql|node|wasm)$/i;

export async function resolve(specifier, context, nextResolve) {
  const relative = specifier.startsWith("./") || specifier.startsWith("../");
  // `./garages.server` is not a file extension. Only skip specifiers that
  // already name a real module file.
  if (relative && !REAL_EXT.test(specifier)) {
    try {
      return await nextResolve(`${specifier}.ts`, context);
    } catch {
      // Fall through when the file is .mjs or .js.
    }
  }
  return nextResolve(specifier, context);
}
