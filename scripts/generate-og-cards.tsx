/**
 * Renders the Watchly-branded Open Graph cards for site pages into `public/og/<page>.jpg`.
 *
 * Run `vp run og:cards` after changing a card's copy, the theme tokens in `src/styles.css`, the fonts or the logo, and
 * commit the regenerated images. Detail pages use TMDB images instead (see `entityOg` in `src/lib/head.ts`).
 */
/// <reference types="node" />
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { ImageResponse } from 'takumi-js/response';
import { WatchlyLogo } from '../src/components/logos/watchly-logo';
import { OG_IMAGE_HEIGHT, OG_IMAGE_WIDTH, SITE_DOMAIN } from '../src/lib/constants';
import { OG_CARD_PAGES, type OgCardPage } from '../src/lib/head';

const OUTPUT_DIR = new URL('../public/og/', import.meta.url);
const STYLES_URL = new URL('../src/styles.css', import.meta.url);
const JPEG_QUALITY = 85;

const DEFAULT_TAGLINE = 'Discover movies, TV series, and the people behind them.';

const CARDS: Record<Exclude<OgCardPage, 'default'>, { title: string; subtitle: string }> = {
  trending: {
    title: 'Trending on Watchly',
    subtitle: 'See the movies, TV series, and people everyone is watching right now.',
  },
  movies: {
    title: 'Discover Movies',
    subtitle: 'Filter films by genre, rating, release date, runtime, and where to stream.',
  },
  series: {
    title: 'Discover TV Series',
    subtitle: 'Filter shows by genre, network, status, rating, and streaming providers.',
  },
  people: {
    title: 'Popular People',
    subtitle: 'Explore actors, directors, writers, and crew across film and television.',
  },
  search: {
    title: 'Search Watchly',
    subtitle: 'Find movies, TV series, people, and collections in one place.',
  },
};

// Gradients take raw CSS, but their colors still come from the theme tokens.
const BRAND_GLOW =
  'radial-gradient(circle at 85% 15%, color-mix(in oklab, var(--primary) 28%, transparent) 0%, color-mix(in oklab, var(--primary) 6%, transparent) 38%, transparent 70%)';

/** The logo and wordmark, sized by `size` (the logo's height in px). */
function Lockup({ size, textClass }: { size: number; textClass: string }) {
  return (
    <div tw="flex items-center gap-[0.25em] text-primary" style={{ fontSize: size }}>
      <WatchlyLogo width={size} height={size} />
      <span tw={`font-heading leading-none font-bold tracking-tight text-foreground ${textClass}`}>Watchly</span>
    </div>
  );
}

/**
 * Shared layout: the logo row at the top, then a title and subtitle, then the domain. The default card puts a large
 * lockup in the title's place instead, so "Watchly" appears once.
 */
function Card({ page }: { page: OgCardPage }) {
  const isDefault = page === 'default';

  return (
    <div tw="relative flex h-full w-full overflow-hidden bg-background font-sans text-foreground">
      <div tw="absolute inset-0" style={{ backgroundImage: BRAND_GLOW }} />
      <div tw="relative flex h-full w-full flex-col justify-between px-16 py-14">
        {isDefault ? <div tw="flex" /> : <Lockup size={64} textClass="text-[44px]" />}
        {isDefault ? (
          <div tw="flex flex-col gap-6">
            <Lockup size={104} textClass="text-[104px]" />
            <div tw="max-w-[920px] text-[32px] leading-[1.4] text-foreground/85">{DEFAULT_TAGLINE}</div>
          </div>
        ) : (
          <div tw="flex flex-col gap-5">
            <div tw="font-heading text-[76px] leading-[1.05] font-bold tracking-tight">{CARDS[page].title}</div>
            <div tw="max-w-[920px] text-[30px] leading-[1.4] text-foreground/85">{CARDS[page].subtitle}</div>
          </div>
        )}
        <span tw="text-[19px] text-muted-foreground">{SITE_DOMAIN}</span>
      </div>
    </div>
  );
}

/** The app stylesheet with its dark tokens applied, so `tw` classes like `bg-background` match the dark theme. */
async function loadThemeCss(): Promise<string[]> {
  const appCss = await readFile(STYLES_URL, 'utf8');
  const darkTokens = /\.dark\s*\{([^}]*)\}/.exec(appCss)?.[1];
  if (!darkTokens) {
    throw new Error('OG cards need the `.dark { … }` token block in src/styles.css.');
  }
  return [appCss, `:root {${darkTokens}}`];
}

/** The app's fonts (`font-sans`, `font-heading`). The cards' copy is ASCII, so the latin subsets cover it. */
async function loadFonts() {
  const font = async (name: string, file: string) => ({ name, data: await readFile(new URL(file)) });
  return Promise.all([
    font('Inter', import.meta.resolve('@fontsource-variable/inter/files/inter-latin-wght-normal.woff2')),
    font(
      'Bricolage Grotesque',
      import.meta.resolve('@fontsource-variable/bricolage-grotesque/files/bricolage-grotesque-latin-wght-normal.woff2'),
    ),
  ]);
}

const [css, fonts] = await Promise.all([loadThemeCss(), loadFonts()]);
await mkdir(OUTPUT_DIR, { recursive: true });

for (const page of OG_CARD_PAGES) {
  const response = new ImageResponse(<Card page={page} />, {
    width: OG_IMAGE_WIDTH,
    height: OG_IMAGE_HEIGHT,
    format: 'jpeg',
    quality: JPEG_QUALITY,
    css,
    fonts,
  });
  await writeFile(new URL(`${page}.jpg`, OUTPUT_DIR), new Uint8Array(await response.arrayBuffer()));
}
