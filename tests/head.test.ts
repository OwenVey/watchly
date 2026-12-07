import { expect, test } from 'vite-plus/test';
import { pageHead, resolveOgImageUrl, rootSocialMeta } from '../src/lib/head';

test('resolves relative OG image paths against the production origin', () => {
  expect(resolveOgImageUrl()).toBe('https://watchly.owenvey.com/og');
  expect(resolveOgImageUrl('/og/movie/550')).toBe('https://watchly.owenvey.com/og/movie/550');
  expect(resolveOgImageUrl('og/series/1396')).toBe('https://watchly.owenvey.com/og/series/1396');
  expect(resolveOgImageUrl('https://cdn.example.com/custom.png')).toBe('https://cdn.example.com/custom.png');
});

test('emits default Open Graph and Twitter card metadata for root', () => {
  const meta = rootSocialMeta();
  expect(meta).toContainEqual({ property: 'og:site_name', content: 'Watchly' });
  expect(meta).toContainEqual({ property: 'og:image', content: 'https://watchly.owenvey.com/og' });
  expect(meta).toContainEqual({ property: 'og:image:width', content: '1200' });
  expect(meta).toContainEqual({ property: 'og:image:height', content: '630' });
  expect(meta).toContainEqual({ name: 'twitter:card', content: 'summary_large_image' });
});

test('builds page-specific Open Graph and Twitter metadata', () => {
  const { meta } = pageHead('Fight Club', 'An insomniac office worker forms an underground fight club.', {
    ogImage: '/og/movie/550',
    ogType: 'video.movie',
  });

  expect(meta).toContainEqual({ title: 'Fight Club — Watchly' });
  expect(meta).toContainEqual({ property: 'og:type', content: 'video.movie' });
  expect(meta).toContainEqual({ property: 'og:title', content: 'Fight Club — Watchly' });
  expect(meta).toContainEqual({ property: 'og:image', content: 'https://watchly.owenvey.com/og/movie/550' });
  expect(meta).toContainEqual({ name: 'twitter:image', content: 'https://watchly.owenvey.com/og/movie/550' });
  expect(meta).toContainEqual({
    name: 'description',
    content: 'An insomniac office worker forms an underground fight club.',
  });
});

test('truncates long descriptions and falls back to default OG description when omitted', () => {
  const longDescription = 'a'.repeat(200);
  const { meta: truncatedMeta } = pageHead('Title', longDescription);
  const descriptionTag = truncatedMeta.find((entry) => 'name' in entry && entry.name === 'description');
  expect(descriptionTag).toBeDefined();
  expect('content' in descriptionTag! && descriptionTag.content.length).toBe(160);
  expect('content' in descriptionTag! && descriptionTag.content.endsWith('…')).toBe(true);

  const { meta: fallbackMeta } = pageHead('Cast');
  expect(fallbackMeta.some((entry) => 'name' in entry && entry.name === 'description')).toBe(false);
  expect(fallbackMeta).toContainEqual({
    property: 'og:description',
    content: 'Discover movies, TV series, and the people behind them.',
  });
});
