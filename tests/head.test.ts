import { expect, test } from 'vite-plus/test';
import { entityOg, pageHead } from '../src/lib/head';

test('emits site-wide Open Graph and Twitter card defaults', () => {
  const { meta } = pageHead();
  expect(meta).toContainEqual({ title: 'Watchly' });
  expect(meta).toContainEqual({
    name: 'description',
    content: 'Discover movies, TV series, and the people behind them.',
  });
  expect(meta).toContainEqual({ property: 'og:site_name', content: 'Watchly' });
  expect(meta).toContainEqual({ property: 'og:type', content: 'website' });
  expect(meta).toContainEqual({ property: 'og:image', content: 'https://watchly.owenvey.com/og' });
  expect(meta).toContainEqual({ property: 'og:image:width', content: '1200' });
  expect(meta).toContainEqual({ property: 'og:image:height', content: '630' });
  expect(meta).toContainEqual({ name: 'twitter:card', content: 'summary_large_image' });
});

test('builds entity Open Graph and Twitter metadata', () => {
  const { meta } = pageHead(
    'Fight Club',
    'An insomniac office worker forms an underground fight club.',
    entityOg('movie', 550),
  );

  expect(meta).toContainEqual({ title: 'Fight Club — Watchly' });
  expect(meta).toContainEqual({ property: 'og:type', content: 'video.movie' });
  expect(meta).toContainEqual({ property: 'og:title', content: 'Fight Club — Watchly' });
  expect(meta).toContainEqual({ property: 'og:image', content: 'https://watchly.owenvey.com/og/movie/550' });
  expect(meta).toContainEqual({ name: 'twitter:image', content: 'https://watchly.owenvey.com/og/movie/550' });
  expect(meta).toContainEqual({
    name: 'description',
    content: 'An insomniac office worker forms an underground fight club.',
  });
  expect(entityOg('series', 1396)).toStrictEqual({ ogImage: '/og/series/1396', ogType: 'video.tv_show' });
  expect(entityOg('person', 287).ogType).toBe('profile');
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
