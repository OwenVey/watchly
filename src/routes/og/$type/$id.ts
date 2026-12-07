import { createFileRoute } from '@tanstack/react-router';
import { createEntityOgResponse } from '@/lib/og.server';

export const Route = createFileRoute('/og/$type/$id')({
  server: {
    handlers: {
      GET: ({ params }) => createEntityOgResponse(params.type, params.id),
    },
  },
});
