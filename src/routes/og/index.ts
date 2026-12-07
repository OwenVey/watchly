import { createFileRoute } from '@tanstack/react-router';
import { createPageOgResponse, resolveOgPageKey } from '@/lib/og.server';

export const Route = createFileRoute('/og/')({
  server: {
    handlers: {
      GET: ({ request }) => {
        const page = resolveOgPageKey(new URL(request.url).searchParams.get('page'));
        return createPageOgResponse(page);
      },
    },
  },
});
