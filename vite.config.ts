import { cloudflare } from '@cloudflare/vite-plugin';
import tailwindcss from '@tailwindcss/vite';
import { devtools } from '@tanstack/devtools-vite';
import { tanstackStart } from '@tanstack/react-start/plugin/vite';
import react from '@vitejs/plugin-react';
import { fontless } from 'fontless';
import { defineConfig, lazyPlugins } from 'vite-plus';

const AGENT_SKILL_PATTERNS = ['.agents/skills/**', '.claude/skills/**'];

export default defineConfig(({ mode }) => ({
  fmt: {
    ignorePatterns: ['routeTree.gen.ts', ...AGENT_SKILL_PATTERNS],
    jsdoc: true,
    printWidth: 120,
    singleQuote: true,
    sortImports: {
      newlinesBetween: false,
    },
    sortPackageJson: {
      sortScripts: true,
    },
    sortTailwindcss: {
      stylesheet: 'src/styles.css',
    },
  },
  lint: {
    ignorePatterns: AGENT_SKILL_PATTERNS,
    env: {
      browser: true,
    },
    jsPlugins: [
      { name: 'vite-plus', specifier: 'vite-plus/oxlint-plugin' },
      '@tanstack/eslint-plugin-router',
      '@tanstack/eslint-plugin-query',
    ],
    options: {
      typeAware: true,
      typeCheck: true,
    },
    plugins: [
      'eslint',
      'typescript',
      'unicorn',
      'oxc',
      'react',
      'react-perf',
      'import',
      'jsdoc',
      'jsx-a11y',
      'promise',
    ],
    rules: {
      '@tanstack/query/exhaustive-deps': 'error',
      '@tanstack/query/infinite-query-property-order': 'error',
      '@tanstack/query/mutation-property-order': 'error',
      '@tanstack/query/no-rest-destructuring': 'error',
      '@tanstack/query/no-unstable-deps': 'error',
      '@tanstack/query/no-void-query-fn': 'error',
      '@tanstack/query/stable-query-client': 'error',
      '@tanstack/router/create-route-property-order': 'error',
      'vite-plus/prefer-vite-plus-imports': 'error',
    },
    categories: {
      correctness: 'error',
    },
  },
  staged: {
    '*': 'vp check --fix',
  },
  // Unit tests exercise plain modules; the app plugins (notably Cloudflare's worker runtime) can't boot under Vitest.
  plugins: lazyPlugins(() =>
    mode === 'test'
      ? []
      : [
          devtools({
            consolePiping: {
              enabled: false,
            },
          }),
          cloudflare(),
          tailwindcss(),
          fontless({
            defaults: {
              preload: true,
            },
          }),
          tanstackStart(),
          react({ compiler: true }),
        ],
  ),
  resolve: { tsconfigPaths: true },
}));
