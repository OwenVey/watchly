import { MovieCard } from '@/components/movie-card';
import { PersonCard } from '@/components/person-card';
import type { PosterCardOptions } from '@/components/poster-card';
import { SeriesCard } from '@/components/series-card';
import type { MovieCardItem, PersonCardItem, SeriesCardItem } from '@/lib/tmdb-payloads';

type Media =
  | (MovieCardItem & { media_type: 'movie' })
  | (SeriesCardItem & { media_type: 'tv' })
  | (PersonCardItem & { media_type: 'person'; known_for_department?: string });

export function MixedMediaCard({ media, ...options }: PosterCardOptions & { media: Media }) {
  switch (media.media_type) {
    case 'movie':
      return <MovieCard movie={media} {...options} />;
    case 'tv':
      return <SeriesCard series={media} {...options} />;
    case 'person':
      return <PersonCard person={media} title={media.known_for_department} eager={options.eager} />;
  }
}
