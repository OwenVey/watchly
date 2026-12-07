import { expect, test } from 'vite-plus/test';
import { isSocialUnfurler, matchUnfurlTarget, renderUnfurlHtml } from '../src/lib/og-unfurl';

test('detects social link-preview bots while ignoring browsers and search crawlers', () => {
  const unfurlers = [
    'Mozilla/5.0 (compatible; Discordbot/2.0; +https://discordapp.com)',
    'Twitterbot/1.0',
    'Slackbot-LinkExpanding 1.0 (+https://api.slack.com/robots)',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_11_1) AppleWebKit/601.2.4 (KHTML, like Gecko) Version/9.0.1 Safari/601.2.4 facebookexternalhit/1.1 Facebot Twitterbot/1.0',
    'WhatsApp/2.23.20.0',
    'TelegramBot (like TwitterBot)',
    'LinkedInBot/1.0 (compatible; Mozilla/5.0; Apache-HttpClient +http://www.linkedin.com)',
  ];

  for (const ua of unfurlers) {
    expect(isSocialUnfurler(ua)).toBe(true);
  }

  const nonUnfurlers = [
    null,
    '',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
    'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
    'Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)',
    'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; GPTBot/1.2',
  ];

  for (const ua of nonUnfurlers) {
    expect(isSocialUnfurler(ua)).toBe(false);
  }
});

test('matches client-only detail and search routes and ignores discovery or invalid paths', () => {
  expect(matchUnfurlTarget(new URL('https://watchly.owenvey.com/movies/550'))).toStrictEqual({
    kind: 'entity',
    type: 'movie',
    id: 550,
  });
  expect(matchUnfurlTarget(new URL('https://watchly.owenvey.com/movies/550/cast'))).toStrictEqual({
    kind: 'entity',
    type: 'movie',
    id: 550,
    subpage: 'cast',
  });
  expect(matchUnfurlTarget(new URL('https://watchly.owenvey.com/series/1396/recommendations'))).toStrictEqual({
    kind: 'entity',
    type: 'series',
    id: 1396,
    subpage: 'recommendations',
  });
  expect(matchUnfurlTarget(new URL('https://watchly.owenvey.com/people/287'))).toStrictEqual({
    kind: 'entity',
    type: 'person',
    id: 287,
  });
  expect(matchUnfurlTarget(new URL('https://watchly.owenvey.com/collections/10'))).toStrictEqual({
    kind: 'entity',
    type: 'collection',
    id: 10,
  });
  expect(matchUnfurlTarget(new URL('https://watchly.owenvey.com/search?query=dune'))).toStrictEqual({
    kind: 'search',
    query: 'dune',
  });
  expect(matchUnfurlTarget(new URL('https://watchly.owenvey.com/search'))).toStrictEqual({
    kind: 'search',
    query: undefined,
  });

  const ignoredUrls = [
    'https://watchly.owenvey.com/',
    'https://watchly.owenvey.com/trending',
    'https://watchly.owenvey.com/movies',
    'https://watchly.owenvey.com/series',
    'https://watchly.owenvey.com/people',
    'https://watchly.owenvey.com/movies/abc',
    'https://watchly.owenvey.com/movies/0',
    'https://watchly.owenvey.com/movies/550/unknown',
    'https://watchly.owenvey.com/people/287/cast',
    'https://watchly.owenvey.com/og/movie/550',
  ];

  for (const url of ignoredUrls) {
    expect(matchUnfurlTarget(new URL(url))).toBeNull();
  }
});

test('renders escaped Open Graph and Twitter metadata HTML', () => {
  const html = renderUnfurlHtml({
    title: 'Tom & Jerry: "The Movie"',
    description: 'A <classic> rivalry.',
    ogImage: '/og/movie/550',
    ogType: 'video.movie',
    canonicalPath: '/movies/550',
  });

  expect(html).toContain('<title>Tom &amp; Jerry: &quot;The Movie&quot; — Watchly</title>');
  expect(html).toContain('<link rel="canonical" href="https://watchly.owenvey.com/movies/550" />');
  expect(html).toContain('<meta property="og:url" content="https://watchly.owenvey.com/movies/550" />');
  expect(html).toContain('<meta property="og:type" content="video.movie" />');
  expect(html).toContain('<meta property="og:image" content="https://watchly.owenvey.com/og/movie/550" />');
  expect(html).toContain('<meta property="og:description" content="A &lt;classic&gt; rivalry." />');
  expect(html).toContain('<meta name="twitter:card" content="summary_large_image" />');
  expect(html).toContain('<meta name="twitter:image" content="https://watchly.owenvey.com/og/movie/550" />');
});
