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

test('matches client-only detail routes and ignores discovery or invalid paths', () => {
  expect(matchUnfurlTarget('/movies/550')).toStrictEqual({ type: 'movie', id: 550 });
  expect(matchUnfurlTarget('/movies/550/cast')).toStrictEqual({ type: 'movie', id: 550 });
  expect(matchUnfurlTarget('/series/1396/recommendations/')).toStrictEqual({ type: 'series', id: 1396 });
  expect(matchUnfurlTarget('/people/287')).toStrictEqual({ type: 'person', id: 287 });
  expect(matchUnfurlTarget('/collections/10')).toStrictEqual({ type: 'collection', id: 10 });

  const ignoredPaths = [
    '/',
    '/trending',
    '/search',
    '/movies',
    '/movies/abc',
    '/movies/0',
    '/movies/0550',
    '/movies/550/unknown',
    '/movies/550/cast/extra',
    '/people/287/cast',
    '/constructor/1',
    '/og/movie/550',
  ];

  for (const path of ignoredPaths) {
    expect(matchUnfurlTarget(path)).toBeNull();
  }
});

test('renders escaped Open Graph and Twitter metadata HTML', () => {
  const html = renderUnfurlHtml({
    target: { type: 'movie', id: 550 },
    title: 'Tom & Jerry: "The Movie"',
    description: 'A <classic> rivalry.',
    pathname: '/movies/550',
  });

  expect(html).toContain('<title>Tom &amp; Jerry: &quot;The Movie&quot; — Watchly</title>');
  expect(html).toContain('<link rel="canonical" href="https://watchly.owenvey.com/movies/550" />');
  expect(html).toContain('<meta property="og:url" content="https://watchly.owenvey.com/movies/550" />');
  expect(html).toContain('<meta property="og:type" content="video.movie" />');
  expect(html).toContain('<meta property="og:image" content="https://watchly.owenvey.com/og/movie/550" />');
  expect(html).toContain('<meta property="og:description" content="A &lt;classic&gt; rivalry." />');
  expect(html).toContain('<meta name="twitter:card" content="summary_large_image" />');
  expect(html).toContain('<meta name="twitter:image" content="https://watchly.owenvey.com/og/movie/550" />');
  expect(html.match(/og:image:width/g)).toHaveLength(1);
});
