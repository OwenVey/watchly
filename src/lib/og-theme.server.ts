import '@tanstack/react-start/server-only';
import bricolageLatinExt from '@fontsource-variable/bricolage-grotesque/files/bricolage-grotesque-latin-ext-wght-normal.woff2?inline';
import bricolageLatin from '@fontsource-variable/bricolage-grotesque/files/bricolage-grotesque-latin-wght-normal.woff2?inline';
import interLatinExt from '@fontsource-variable/inter/files/inter-latin-ext-wght-normal.woff2?inline';
import interLatin from '@fontsource-variable/inter/files/inter-latin-wght-normal.woff2?inline';
import type { ImageResponseOptions } from 'takumi-js/response';
import appCss from '@/styles.css?raw';

type OgThemeOptions = Required<Pick<ImageResponseOptions, 'css' | 'fonts'>>;

// `unicode-range`s of Fontsource's latin and latin-ext subsets, so each codepoint uses the file that covers it.
const LATIN_RANGES: [number, number][] = [
  [0x0000, 0x00ff],
  [0x0131, 0x0131],
  [0x0152, 0x0153],
  [0x02bb, 0x02bc],
  [0x02c6, 0x02c6],
  [0x02da, 0x02da],
  [0x02dc, 0x02dc],
  [0x0304, 0x0304],
  [0x0308, 0x0308],
  [0x0329, 0x0329],
  [0x2000, 0x206f],
  [0x20ac, 0x20ac],
  [0x2122, 0x2122],
  [0x2191, 0x2191],
  [0x2193, 0x2193],
  [0x2212, 0x2212],
  [0x2215, 0x2215],
  [0xfeff, 0xfeff],
  [0xfffd, 0xfffd],
];
const LATIN_EXT_RANGES: [number, number][] = [
  [0x0100, 0x02ba],
  [0x02bd, 0x02c5],
  [0x02c7, 0x02cc],
  [0x02ce, 0x02d7],
  [0x02dd, 0x02ff],
  [0x1d00, 0x1dbf],
  [0x1e00, 0x1e9f],
  [0x1ef2, 0x1eff],
  [0x2020, 0x2020],
  [0x20a0, 0x20ab],
  [0x20ad, 0x20c0],
  [0x2113, 0x2113],
  [0x2c60, 0x2c7f],
  [0xa720, 0xa7ff],
];

function dataUrlToBytes(dataUrl: string): Uint8Array {
  const base64 = dataUrl.slice(dataUrl.indexOf(',') + 1);
  return Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
}

let cachedOptions: OgThemeOptions | undefined;

/**
 * Takumi render options that give OG cards the app's look: `src/styles.css` (so `tw` classes like `bg-background` and
 * `text-primary` resolve to the same theme tokens) with the dark-mode tokens applied, plus the app's Inter and
 * Bricolage Grotesque fonts (`font-sans`, `font-heading`).
 */
export function getOgThemeOptions(): OgThemeOptions {
  if (cachedOptions) {
    return cachedOptions;
  }

  const darkTokens = /\.dark\s*\{([^}]*)\}/.exec(appCss)?.[1];
  if (!darkTokens) {
    throw new Error('OG images need the `.dark { … }` token block in src/styles.css.');
  }

  cachedOptions = {
    css: [appCss, `:root {${darkTokens}}`],
    fonts: [
      { name: 'Inter', data: dataUrlToBytes(interLatin), unicodeRange: LATIN_RANGES },
      { name: 'Inter', data: dataUrlToBytes(interLatinExt), unicodeRange: LATIN_EXT_RANGES },
      { name: 'Bricolage Grotesque', data: dataUrlToBytes(bricolageLatin), unicodeRange: LATIN_RANGES },
      { name: 'Bricolage Grotesque', data: dataUrlToBytes(bricolageLatinExt), unicodeRange: LATIN_EXT_RANGES },
    ],
  };
  return cachedOptions;
}
