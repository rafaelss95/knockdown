import type { Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { appendFileSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import { namedPage } from '#source/client/named-page';

const API_ADDRESS = 'http://localhost:8787';
const API_REQUEST_PATTERN = String.raw`^/api/(?![\w-]+\.ts)`;
const ASSETS_FOLDER = 'assets/';
const CACHED_FOR_A_YEAR = 'public, max-age=31536000, immutable';
const HEADER_RULE_LIMIT = 100;
const MINIMUM_SHARE_COUNT = 5;
const CONTROLS_PATTERN = /node_modules[\\/]@(?:base-ui|floating-ui)[\\/]/u;
const DESIGN_SYSTEM_PATTERN = /source[\\/]client[\\/]design-system[\\/]/u;
const HEADERS_FILE = fileURLToPath(new URL('dist/_headers', import.meta.url));
const HEADER_RULE_PATTERN = /^\//gmu;
const importsByFile = new Map<string, ReadonlyArray<string>>();

export default defineConfig({
  base: '/',
  build: {
    emptyOutDir: true,
    outDir: fileURLToPath(new URL('dist', import.meta.url)),
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'vendor',
              priority: 8,
              tags: ['$initial'],
              test: /node_modules[\\/](?:react|react-dom|react-router|scheduler)[\\/]/u,
            },
            { name: 'initial', priority: 7, tags: ['$initial'] },
            {
              minShareCount: 2,
              name: 'rules',
              priority: 6,
              test: /source[\\/](?:application|contract|domain)[\\/]/u,
            },
            {
              minShareCount: MINIMUM_SHARE_COUNT,
              name: 'positioning',
              priority: 5,
              test: /node_modules[\\/]@(?:floating-ui[\\/]|base-ui[\\/]react[\\/](?:floating-ui-react|utils[\\/]popups|internals[\\/]useAnchorPositioning))/u,
            },
            {
              minShareCount: MINIMUM_SHARE_COUNT,
              name: 'controls',
              priority: 4,
              test: CONTROLS_PATTERN,
            },
            {
              minShareCount: MINIMUM_SHARE_COUNT,
              name: 'design-system',
              priority: 3,
              test: (file): boolean => DESIGN_SYSTEM_PATTERN.test(file) && !usesControls(file),
            },
            {
              minShareCount: MINIMUM_SHARE_COUNT,
              name: 'interactive',
              priority: 2,
              test: DESIGN_SYSTEM_PATTERN,
            },
            {
              minShareCount: MINIMUM_SHARE_COUNT,
              name: 'common',
              priority: 1,
              test: /source[\\/]client[\\/](?:texts[\\/]|features[\\/]common[\\/]|[^\\/]+\.tsx?$)/u,
            },
          ],
        },
      },
    },
  },
  css: { lightningcss: { drafts: { customMedia: true } }, transformer: 'lightningcss' },
  plugins: [react(), importGraph(), assetCache(), pageNames()],
  resolve: {
    alias: [
      { find: /^#source\//u, replacement: fileURLToPath(new URL('source/', import.meta.url)) },
    ],
  },
  root: fileURLToPath(new URL('source/client', import.meta.url)),
  server: { proxy: { [API_REQUEST_PATTERN]: { target: API_ADDRESS, ws: true } } },
});

function usesControls(file: string, visited: Set<string> = new Set<string>()): boolean {
  if (visited.has(file)) {
    return false;
  }
  visited.add(file);
  return (
    CONTROLS_PATTERN.test(file) ||
    (importsByFile.get(file) ?? []).some((importedFile) => usesControls(importedFile, visited))
  );
}

function importGraph(): Plugin {
  return {
    apply: 'build',
    moduleParsed: (parsed): void => {
      importsByFile.set(parsed.id, parsed.importedIds);
    },
    name: 'import-graph',
  };
}

function pageNames(): Plugin {
  return { name: 'page-names', transformIndexHtml: (html) => namedPage(html) };
}

function assetCache(): Plugin {
  return {
    apply: 'build',
    name: 'asset-cache',
    writeBundle: (_options, bundle): void => {
      const ruleCount = readFileSync(HEADERS_FILE, 'utf8').match(HEADER_RULE_PATTERN)?.length ?? 0;
      const files = Object.values(bundle)
        .flatMap((file) =>
          file.fileName.startsWith(ASSETS_FOLDER)
            ? [
                {
                  length: file.type === 'chunk' ? file.code.length : file.source.length,
                  name: file.fileName,
                },
              ]
            : [],
        )
        .toSorted((one, other) => other.length - one.length)
        .slice(0, HEADER_RULE_LIMIT - ruleCount);
      const rules = files.map((file) => `/${file.name}\n  Cache-Control: ${CACHED_FOR_A_YEAR}\n`);
      appendFileSync(HEADERS_FILE, rules.join(''));
    },
  };
}
