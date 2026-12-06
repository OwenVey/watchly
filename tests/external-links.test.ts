import { expect, test } from 'vite-plus/test';
import { buildExternalLinks } from '../src/lib/external-links.ts';

test('builds profile links in display order and skips missing IDs', () => {
  expect(
    buildExternalLinks(
      { imdb_id: 'nm0000138', twitter_id: 'LeoDiCaprio', youtube_id: '' },
      'name',
      'https://leo.example/',
    ),
  ).toStrictEqual([
    { id: 'imdb', label: 'IMDb', href: 'https://www.imdb.com/name/nm0000138/' },
    { id: 'x', label: 'X', href: 'https://x.com/LeoDiCaprio' },
    { id: 'homepage', label: 'Website', href: 'https://leo.example/' },
  ]);
});

test('links YouTube channel IDs and handles differently', () => {
  const [channel] = buildExternalLinks({ youtube_id: 'UC_x5XG1OV2P6uZZ5FSM9Ttw' }, 'name');
  const [handle] = buildExternalLinks({ youtube_id: 'mkbhd' }, 'name');
  expect(channel?.href).toStrictEqual('https://www.youtube.com/channel/UC_x5XG1OV2P6uZZ5FSM9Ttw');
  expect(handle?.href).toStrictEqual('https://www.youtube.com/@mkbhd');
});

test('drops homepages that are not http(s) links', () => {
  expect(buildExternalLinks({}, 'name', 'javascript:alert(1)')).toStrictEqual([]);
  expect(buildExternalLinks({}, 'name', 'not a url')).toStrictEqual([]);
});

test('links movies and series to IMDb title pages', () => {
  expect(buildExternalLinks({ imdb_id: 'tt0137523' }, 'title')).toStrictEqual([
    { id: 'imdb', label: 'IMDb', href: 'https://www.imdb.com/title/tt0137523/' },
  ]);
});

test('encodes reserved path characters in social handles', () => {
  expect(buildExternalLinks({ twitter_id: 'user/name?foo=1#bar', tiktok_id: '@handle?x=1' }, 'name')).toStrictEqual([
    { id: 'x', label: 'X', href: 'https://x.com/user%2Fname%3Ffoo%3D1%23bar' },
    { id: 'tiktok', label: 'TikTok', href: 'https://www.tiktok.com/@handle%3Fx%3D1' },
  ]);
});
