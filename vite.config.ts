import { cloudflare } from '@cloudflare/vite-plugin';
import tailwindcss from '@tailwindcss/vite';
import { devtools } from '@tanstack/devtools-vite';
import { tanstackStart } from '@tanstack/react-start/plugin/vite';
import react from '@vitejs/plugin-react';
import { fontless } from 'fontless';
import { defineConfig } from 'vite';

const config = defineConfig({
  plugins: [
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
  resolve: { tsconfigPaths: true },
});

export default config;
