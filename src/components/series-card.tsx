import { PosterCard, type PosterCardOptions } from '@/components/poster-card';
import type { SeriesCardItem } from '@/lib/tmdb-payloads';
import { Route as SeriesIdRoute } from '@/routes/(series)/series_/$seriesId';

type Props = PosterCardOptions & { series: SeriesCardItem };

export function SeriesCard({ series, ...options }: Props) {
  return (
    <PosterCard
      {...options}
      media="series"
      link={{ to: SeriesIdRoute.to, params: { seriesId: series.id } }}
      title={series.name}
      date={series.first_air_date}
      poster={series.poster_path}
      rating={series.vote_average}
      voteCount={series.vote_count}
      overview={series.overview}
      transitionName={`series-poster-${series.id}`}
    />
  );
}
