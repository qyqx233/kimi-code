import { builtinModules } from 'node:module';

import { defineConfig } from 'tsdown';

import { rawTextPlugin } from '../../build/raw-text-plugin.mjs';

const builtins = new Set([
  ...builtinModules,
  ...builtinModules.map((name) => `node:${name}`),
]);

const nativeDependencies = new Set(['node-pty']);

function shouldAlwaysBundle(id: string): boolean {
  if (builtins.has(id) || id.startsWith('node:')) return false;
  if (nativeDependencies.has(id)) return false;
  return true;
}

export default defineConfig({
  entry: ['./src/standalone.ts'],
  format: ['cjs'],
  outDir: 'dist-standalone/intermediates',
  clean: true,
  dts: false,
  fixedExtension: true,
  hash: false,
  platform: 'node',
  target: 'node24',
  banner: { js: '#!/usr/bin/env node' },
  minify: true,
  plugins: [rawTextPlugin()],
  deps: {
    alwaysBundle: shouldAlwaysBundle,
    neverBundle: [...nativeDependencies],
    onlyBundle: false,
  },
  outputOptions: {
    codeSplitting: false,
    entryFileNames: 'main.cjs',
  },
  checks: {
    legacyCjs: false,
  },
});
