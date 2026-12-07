import { expect, test } from 'vite-plus/test';
import { entityOg, ogCard, pageHead } from '../src/lib/head';

const BACKDROP_W780 = 'https://image.tmdb.org/t/p/w780/backdrop.jpg';
const BACKDROP_W1280 = 'https://image.tmdb.org/t/p/w1280/backdrop.jpg';
const PROFILE = 'https://image.tmdb.org/t/p/h632/profile.jpg';

test('emits site-wide Open Graph and Twitter card defaults', () => {
  const { meta } = pageHead();
  expect(meta).toContainEqual({ title: 'Watchly' });
  expect(meta).toContainEqual({
    name: 'description',
    content: 'Discover movies, TV series, and the people behind them.',
  });
  expect(meta).toContainEqual({ property: 'og:site_name', content: 'Watchly' });
  expect(meta).toContainEqual({ property: 'og:type', content: 'website' });
  expect(meta).toContainEqual({ property: 'og:image', content: 'https://watchly.owenvey.com/og/default.jpg' });
  expect(meta).toContainEqual({ property: 'og:image:width', content: '1200' });
  expect(meta).toContainEqual({ property: 'og:image:height', content: '630' });
  expect(meta).toContainEqual({ name: 'twitter:card', content: 'summary_large_image' });
});

test('uses a site page card', () => {
  const { meta } = pageHead('Movies', undefined, { ogImage: ogCard('movies') });
  expect(meta).toContainEqual({ property: 'og:image', content: 'https://watchly.owenvey.com/og/movies.jpg' });
});

test('uses the TMDB backdrop for titles and collections', () => {
  const { meta } = pageHead(
    'Fight Club',
    'An insomniac office worker forms an underground fight club.',
    entityOg('movie', BACKDROP_W780),
  );

  expect(meta).toContainEqual({ title: 'Fight Club — Watchly' });
  expect(meta).toContainEqual({ property: 'og:type', content: 'video.movie' });
  expect(meta).toContainEqual({ property: 'og:title', content: 'Fight Club — Watchly' });
  expect(meta).toContainEqual({ property: 'og:image', content: BACKDROP_W1280 });
  expect(meta).toContainEqual({ property: 'og:image:width', content: '1280' });
  expect(meta).toContainEqual({ property: 'og:image:height', content: '720' });
  expect(meta).toContainEqual({ name: 'twitter:image', content: BACKDROP_W1280 });
  expect(meta).toContainEqual({ name: 'twitter:card', content: 'summary_large_image' });
  expect(meta).toContainEqual({
    name: 'description',
    content: 'An insomniac office worker forms an underground fight club.',
  });
  expect(entityOg('series', BACKDROP_W780).ogType).toBe('video.tv_show');
});

test('uses a person portrait as a small 2:3 thumbnail', () => {
  const { meta } = pageHead('Brad Pitt', undefined, entityOg('person', PROFILE));
  expect(meta).toContainEqual({ property: 'og:type', content: 'profile' });
  expect(meta).toContainEqual({ property: 'og:image', content: PROFILE });
  expect(meta).toContainEqual({ name: 'twitter:card', content: 'summary' });
  expect(meta).toContainEqual({ property: 'og:image:width', content: '421' });
  expect(meta).toContainEqual({ property: 'og:image:height', content: '632' });
});

test('falls back to the default card when TMDB has no image', () => {
  for (const options of [entityOg('collection', null), entityOg('person', undefined)]) {
    const { meta } = pageHead('Untitled', undefined, options);
    expect(meta).toContainEqual({ property: 'og:image', content: 'https://watchly.owenvey.com/og/default.jpg' });
    expect(meta).toContainEqual({ name: 'twitter:card', content: 'summary_large_image' });
  }
});

test('truncates long descriptions and falls back to the default when omitted', () => {
  const { meta: truncatedMeta } = pageHead('Title', 'a'.repeat(200));
  const description = truncatedMeta.find((entry) => 'name' in entry && entry.name === 'description');
  expect(description && 'content' in description && description.content).toHaveLength(160);
  expect(description && 'content' in description && description.content.endsWith('…')).toBe(true);

  const { meta: fallbackMeta } = pageHead('Cast');
  expect(fallbackMeta).toContainEqual({
    property: 'og:description',
    content: 'Discover movies, TV series, and the people behind them.',
  });
});
