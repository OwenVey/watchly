import { deepStrictEqual } from 'node:assert/strict';
import { test } from 'node:test';
import { buildExternalLinks } from '../src/lib/external-links.ts';

void test('builds profile links in display order and skips missing IDs', () => {
  deepStrictEqual(
    buildExternalLinks(
      { imdb_id: 'nm0000138', twitter_id: 'LeoDiCaprio', youtube_id: '' },
      'name',
      'https://leo.example/',
    ),
    [
      { id: 'imdb', label: 'IMDb', href: 'https://www.imdb.com/name/nm0000138/' },
      { id: 'x', label: 'X', href: 'https://x.com/LeoDiCaprio' },
      { id: 'homepage', label: 'Website', href: 'https://leo.example/' },
    ],
  );
});

void test('links YouTube channel IDs and handles differently', () => {
  const [channel] = buildExternalLinks({ youtube_id: 'UC_x5XG1OV2P6uZZ5FSM9Ttw' }, 'name');
  const [handle] = buildExternalLinks({ youtube_id: 'mkbhd' }, 'name');
  deepStrictEqual(channel?.href, 'https://www.youtube.com/channel/UC_x5XG1OV2P6uZZ5FSM9Ttw');
  deepStrictEqual(handle?.href, 'https://www.youtube.com/@mkbhd');
});

void test('drops homepages that are not http(s) links', () => {
  deepStrictEqual(buildExternalLinks({}, 'name', 'javascript:alert(1)'), []);
  deepStrictEqual(buildExternalLinks({}, 'name', 'not a url'), []);
});

void test('links movies and series to IMDb title pages', () => {
  deepStrictEqual(buildExternalLinks({ imdb_id: 'tt0137523' }, 'title'), [
    { id: 'imdb', label: 'IMDb', href: 'https://www.imdb.com/title/tt0137523/' },
  ]);
});

void test('encodes reserved path characters in social handles', () => {
  deepStrictEqual(buildExternalLinks({ twitter_id: 'user/name?foo=1#bar', tiktok_id: '@handle?x=1' }, 'name'), [
    { id: 'x', label: 'X', href: 'https://x.com/user%2Fname%3Ffoo%3D1%23bar' },
    { id: 'tiktok', label: 'TikTok', href: 'https://www.tiktok.com/@handle%3Fx%3D1' },
  ]);
});
