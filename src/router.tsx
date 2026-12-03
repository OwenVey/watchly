import { QueryClient } from '@tanstack/react-query';
import { createRouter as createTanStackRouter, isNotFound } from '@tanstack/react-router';
import { setupRouterSsrQueryIntegration } from '@tanstack/react-router-ssr-query';
import { routeTree } from './routeTree.gen';

const DEFAULT_QUERY_RETRY_COUNT = 3;

export function getRouter() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        refetchOnWindowFocus: false,
        refetchOnReconnect: false,
        retry: (failureCount, error) => !isNotFound(error) && failureCount < DEFAULT_QUERY_RETRY_COUNT,
        staleTime: Number.POSITIVE_INFINITY,
      },
    },
  });

  const router = createTanStackRouter({
    context: { queryClient },
    defaultPreload: 'intent',
    defaultPreloadStaleTime: 0,
    routeTree,
    defaultStructuralSharing: true,
    scrollRestoration: true,
  });

  setupRouterSsrQueryIntegration({ queryClient, router });

  return router;
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}
