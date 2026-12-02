import { bindings, defineConfig } from 'cf/config';

export default defineConfig({
  worker: {
    name: 'watchly',
    entrypoint: './src/server.ts',
    compatibilityDate: '2026-08-01',
    compatibilityFlags: ['nodejs_compat'],
    workersDev: false,
    previewUrls: true,
    cache: { enabled: true },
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
