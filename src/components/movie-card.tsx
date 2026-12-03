import { PosterCard, type PosterCardOptions } from '@/components/poster-card';
import type { MovieCardItem } from '@/lib/tmdb-payloads';
import { Route as MovieIdRoute } from '@/routes/(movies)/movies_/$movieId';

type Props = PosterCardOptions & { movie: MovieCardItem };

export function MovieCard({ movie, ...options }: Props) {
  return (
    <PosterCard
      {...options}
      media="movie"
      link={{ to: MovieIdRoute.to, params: { movieId: movie.id } }}
      title={movie.title}
      date={movie.release_date}
      poster={movie.poster_path}
      rating={movie.vote_average}
      voteCount={movie.vote_count}
      overview={movie.overview}
      transitionName={`movie-poster-${movie.id}`}
    />
  );
}
