import { DiscoverTVType, MovieReleaseType, type LanguageISO6391 } from '@lorenzopant/tmdb';
import type { Option } from '@/types';

/** Max items rendered in detail-page preview carousels; full lists live on dedicated routes. */
export const MAX_CAROUSEL_ITEMS = 20;

/** Eager card budget for above-the-fold list grids (covers two desktop rows). */
export const EAGER_LIST_ITEMS = 12;

/** Rating score bands (percent) that pick the score color: high is green, below low is red. */
export const HIGH_SCORE_THRESHOLD = 75;
export const SOLID_SCORE_THRESHOLD = 60;
export const LOW_SCORE_THRESHOLD = 40;

/** Share of the visible tab row that the season tab arrow buttons scroll by. */
export const SEASON_TAB_SCROLL_FRACTION = 0.7;

/** Episodes shown before a season's list collapses behind a "Show all" button. */
export const EPISODE_PREVIEW_COUNT = 10;

/** Upper bound on skeleton rows while a season's episodes load. */
export const MAX_SKELETON_EPISODES = 4;

/** TMDB numbers the "Specials" pseudo-season 0. */
export const SPECIALS_SEASON_NUMBER = 0;

/** Prefetch infinite-scroll pages before the user reaches the bottom of the list. */
export const INFINITE_SCROLL_ROOT_MARGIN = '800px 0px';

export const DEFAULT_CARD_VIEW = {
  cardSize: 'medium' as const,
  showNames: false,
  showRatings: false,
  showYears: false,
};

export type CardSize = 'small' | 'medium' | 'large';

export const CARD_GRID_SIZE_CLASSES: Record<CardSize, string> = {
  small: 'grid-cols-[repeat(auto-fill,minmax(8rem,1fr))]',
  medium: 'grid-cols-[repeat(auto-fill,minmax(10rem,1fr))]',
  large: 'grid-cols-[repeat(auto-fill,minmax(13rem,1fr))]',
};

export const DEFAULT_DISCOVERY_SEARCH = {
  adult: false,
  genres: [] as number[],
  /** A URL without a match mode keeps the original behavior of requiring every selected genre. */
  genresMatch: 'all',
  keywords: [] as Option[],
  originalLanguage: undefined,
  ratingMax: 10,
  ratingMin: 0,
  sort: 'popularity',
  sortDir: 'desc',
  studios: [] as Option[],
  voteCountMax: 10_000,
  voteCountMin: 0,
  watchProviders: [] as number[],
} as const;

export const DEFAULT_MOVIE_SEARCH = {
  ...DEFAULT_DISCOVERY_SEARCH,
  releaseTypes: [] as MovieReleaseType[],
  releasedAfter: undefined,
  releasedBefore: undefined,
  runtimeMax: 300,
  runtimeMin: 0,
} as const;

export const DEFAULT_SERIES_SEARCH = {
  ...DEFAULT_DISCOVERY_SEARCH,
  firstAirDateAfter: undefined,
  firstAirDateBefore: undefined,
  networks: [] as Option[],
  status: '',
  types: [] as DiscoverTVType[],
} as const;

/** Strips result ordering so only real filters are counted and reset. */
function omitSort<Search extends { sort: unknown; sortDir: unknown }>({
  sort: _sort,
  sortDir: _sortDir,
  ...filters
}: Search): Omit<Search, 'sort' | 'sortDir'> {
  return filters;
}

export const MOVIE_FILTER_DEFAULTS = omitSort(DEFAULT_MOVIE_SEARCH);
export const SERIES_FILTER_DEFAULTS = omitSort(DEFAULT_SERIES_SEARCH);

export const MOVIE_GENRES_MAP = {
  10_402: 'Music',
  10_749: 'Romance',
  10_751: 'Family',
  10_752: 'War',
  10_770: 'TV Movie',
  12: 'Adventure',
  14: 'Fantasy',
  16: 'Animation',
  18: 'Drama',
  27: 'Horror',
  28: 'Action',
  35: 'Comedy',
  36: 'History',
  37: 'Western',
  53: 'Thriller',
  80: 'Crime',
  878: 'Science Fiction',
  9648: 'Mystery',
  99: 'Documentary',
} satisfies Record<number, string>;

export const SERIES_GENRES_MAP = {
  10_751: 'Family',
  10_759: 'Action & Adventure',
  10_762: 'Kids',
  10_763: 'News',
  10_764: 'Reality',
  10_765: 'Sci-Fi & Fantasy',
  10_766: 'Soap',
  10_767: 'Talk',
  10_768: 'War & Politics',
  16: 'Animation',
  18: 'Drama',
  35: 'Comedy',
  37: 'Western',
  80: 'Crime',
  9648: 'Mystery',
  99: 'Documentary',
} satisfies Record<number, string>;

export const LANGUAGES_MAP = {
  aa: 'Afar',
  ab: 'Abkhazian',
  ae: 'Avestan',
  af: 'Afrikaans',
  ak: 'Akan',
  am: 'Amharic',
  an: 'Aragonese',
  ar: 'Arabic',
  as: 'Assamese',
  av: 'Avaric',
  ay: 'Aymara',
  az: 'Azerbaijani',
  ba: 'Bashkir',
  be: 'Belarusian',
  bg: 'Bulgarian',
  bi: 'Bislama',
  bm: 'Bambara',
  bn: 'Bengali',
  bo: 'Tibetan',
  br: 'Breton',
  bs: 'Bosnian',
  ca: 'Catalan',
  ce: 'Chechen',
  ch: 'Chamorro',
  cn: 'Cantonese',
  co: 'Corsican',
  cr: 'Cree',
  cs: 'Czech',
  cu: 'Slavic',
  cv: 'Chuvash',
  cy: 'Welsh',
  da: 'Danish',
  de: 'German',
  dv: 'Divehi',
  dz: 'Dzongkha',
  ee: 'Ewe',
  el: 'Greek',
  en: 'English',
  eo: 'Esperanto',
  es: 'Spanish',
  et: 'Estonian',
  eu: 'Basque',
  fa: 'Persian',
  ff: 'Fulah',
  fi: 'Finnish',
  fj: 'Fijian',
  fo: 'Faroese',
  fr: 'French',
  fy: 'Frisian',
  ga: 'Irish',
  gd: 'Gaelic',
  gl: 'Galician',
  gn: 'Guarani',
  gu: 'Gujarati',
  gv: 'Manx',
  ha: 'Hausa',
  he: 'Hebrew',
  hi: 'Hindi',
  ho: 'Hiri Motu',
  hr: 'Croatian',
  ht: 'Haitian; Haitian Creole',
  hu: 'Hungarian',
  hy: 'Armenian',
  hz: 'Herero',
  ia: 'Interlingua',
  id: 'Indonesian',
  ie: 'Interlingue',
  ig: 'Igbo',
  ii: 'Yi',
  ik: 'Inupiaq',
  io: 'Ido',
  is: 'Icelandic',
  it: 'Italian',
  iu: 'Inuktitut',
  ja: 'Japanese',
  jv: 'Javanese',
  ka: 'Georgian',
  kg: 'Kongo',
  ki: 'Kikuyu',
  kj: 'Kuanyama',
  kk: 'Kazakh',
  kl: 'Kalaallisut',
  km: 'Khmer',
  kn: 'Kannada',
  ko: 'Korean',
  kr: 'Kanuri',
  ks: 'Kashmiri',
  ku: 'Kurdish',
  kv: 'Komi',
  kw: 'Cornish',
  ky: 'Kirghiz',
  la: 'Latin',
  lb: 'Letzeburgesch',
  lg: 'Ganda',
  li: 'Limburgish',
  ln: 'Lingala',
  lo: 'Lao',
  lt: 'Lithuanian',
  lu: 'Luba-Katanga',
  lv: 'Latvian',
  mg: 'Malagasy',
  mh: 'Marshall',
  mi: 'Maori',
  mk: 'Macedonian',
  ml: 'Malayalam',
  mn: 'Mongolian',
  mo: 'Moldavian',
  mr: 'Marathi',
  ms: 'Malay',
  mt: 'Maltese',
  my: 'Burmese',
  na: 'Nauru',
  nb: 'Norwegian Bokmål',
  nd: 'Ndebele',
  ne: 'Nepali',
  ng: 'Ndonga',
  nl: 'Dutch',
  nn: 'Norwegian Nynorsk',
  no: 'Norwegian',
  nr: 'Ndebele',
  nv: 'Navajo',
  ny: 'Chichewa; Nyanja',
  oc: 'Occitan',
  oj: 'Ojibwa',
  om: 'Oromo',
  or: 'Oriya',
  os: 'Ossetian; Ossetic',
  pa: 'Punjabi',
  pi: 'Pali',
  pl: 'Polish',
  ps: 'Pushto',
  pt: 'Portuguese',
  qu: 'Quechua',
  rm: 'Raeto-Romance',
  rn: 'Rundi',
  ro: 'Romanian',
  ru: 'Russian',
  rw: 'Kinyarwanda',
  sa: 'Sanskrit',
  sc: 'Sardinian',
  sd: 'Sindhi',
  se: 'Northern Sami',
  sg: 'Sango',
  sh: 'Serbo-Croatian',
  si: 'Sinhalese',
  sk: 'Slovak',
  sl: 'Slovenian',
  sm: 'Samoan',
  sn: 'Shona',
  so: 'Somali',
  sq: 'Albanian',
  sr: 'Serbian',
  ss: 'Swati',
  st: 'Sotho',
  su: 'Sundanese',
  sv: 'Swedish',
  sw: 'Swahili',
  ta: 'Tamil',
  te: 'Telugu',
  tg: 'Tajik',
  th: 'Thai',
  ti: 'Tigrinya',
  tk: 'Turkmen',
  tl: 'Tagalog',
  tn: 'Tswana',
  to: 'Tonga',
  tr: 'Turkish',
  ts: 'Tsonga',
  tt: 'Tatar',
  tw: 'Twi',
  ty: 'Tahitian',
  ug: 'Uighur',
  uk: 'Ukrainian',
  ur: 'Urdu',
  uz: 'Uzbek',
  ve: 'Venda',
  vi: 'Vietnamese',
  vo: 'Volapük',
  wa: 'Walloon',
  wo: 'Wolof',
  xh: 'Xhosa',
  xx: 'No Language',
  yi: 'Yiddish',
  yo: 'Yoruba',
  za: 'Zhuang',
  zh: 'Mandarin',
  zu: 'Zulu',
} satisfies Record<LanguageISO6391, string>;

/** Pressing this key outside a text field focuses the navbar search. */
export const SEARCH_FOCUS_SHORTCUT = '/';

/** Skeleton slides shown while a carousel loads (covers 6.5 visible slots on wide screens). */
export const CAROUSEL_SKELETON_ITEMS = 7;

export const SITE_DOMAIN = 'watchly.owenvey.com';
export const SITE_ORIGIN = `https://${SITE_DOMAIN}`;
export const OG_IMAGE_WIDTH = 1200;
export const OG_IMAGE_HEIGHT = 630;
/**
 * Version query on the site's OG card URLs. Bump it whenever you regenerate the cards with `vp run og:cards`, so
 * platforms that cache images by URL (Slack, Facebook, LinkedIn, …) fetch the new ones.
 */
export const OG_CARD_VERSION = 1;
