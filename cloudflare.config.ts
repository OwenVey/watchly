import { bindings, defineConfig } from 'cf/config';

export default defineConfig({
  worker: {
    name: 'watchly',
    entrypoint: '@tanstack/react-start/server-entry',
    compatibilityDate: '2026-08-01',
    compatibilityFlags: ['nodejs_compat'],
    workersDev: false,
    previewUrls: false,
    env: {
      TMDB_API_KEY: bindings.secret(),
      OMDB_API_KEY: bindings.secret(),
    },
    observability: {
      logs: {
        enabled: true,
        invocationLogs: true,
      },
      traces: {
        enabled: false,
      },
    },
  },
});
