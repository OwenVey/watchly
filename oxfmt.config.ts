import { defineConfig } from 'oxfmt';

export default defineConfig({
  ignorePatterns: ['routeTree.gen.ts', 'env.d.ts', '.agents/skills/**', '.claude/skills/**'],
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
});
