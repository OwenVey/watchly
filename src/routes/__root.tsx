import { TanStackDevtools } from '@tanstack/react-devtools';
import type { QueryClient } from '@tanstack/react-query';
import { ReactQueryDevtoolsPanel } from '@tanstack/react-query-devtools';
import { HeadContent, Scripts, createRootRouteWithContext, useRouter } from '@tanstack/react-router';
import { TanStackRouterDevtoolsPanel } from '@tanstack/react-router-devtools';
import { preloads } from 'fontless/runtime';
import { preconnect } from 'react-dom';
import { Navbar } from '@/components/navbar';
import { StatusPage } from '@/components/status-page';
import { THEME_COLORS, ThemeProvider } from '@/components/theme-provider';
import { TooltipProvider } from '@/components/ui/tooltip';
import { rootSocialMeta } from '@/lib/head';
import appCss from '../styles.css?url';

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  notFoundComponent: () => (
    <StatusPage code="404" title="Page not found" description="Sorry, we couldn't find the page you're looking for." />
  ),
  errorComponent: RootErrorComponent,
  shellComponent: RootDocument,
  head: () => ({
    links: [
      ...preloads.map(({ crossorigin, ...attrs }) => ({
        ...attrs,
        crossOrigin: crossorigin,
      })),
      {
        href: appCss,
        rel: 'stylesheet',
      },
      {
        rel: 'icon',
        href: '/favicon.svg',
        type: 'image/svg+xml',
      },
    ],
    meta: [
      {
        charSet: 'utf-8',
      },
      {
        content: 'width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content',
        name: 'viewport',
      },
      {
        content: 'light dark',
        name: 'color-scheme',
      },
      {
        title: 'Watchly',
      },
      ...rootSocialMeta(),
    ],
  }),
});

function RootErrorComponent({ error }: { error: unknown }) {
  const router = useRouter();

  return (
    <StatusPage
      code="500"
      title="Something went wrong"
      description="Sorry, an unexpected error has occurred."
      details={
        <pre className="max-w-full overflow-x-auto rounded bg-muted p-4 text-left text-sm wrap-anywhere whitespace-pre-wrap text-destructive">
          {error instanceof Error ? error.message : String(error)}
        </pre>
      }
      onRetry={() => void router.invalidate()}
    />
  );
}

function RootDocument({ children }: { children: React.ReactNode }) {
  preconnect('https://image.tmdb.org');

  return (
    <html lang="en" suppressHydrationWarning className="overscroll-y-none">
      <head>
        <HeadContent />
        <meta name="theme-color" media="(prefers-color-scheme: light)" content={THEME_COLORS.light} />
        <meta name="theme-color" media="(prefers-color-scheme: dark)" content={THEME_COLORS.dark} />
      </head>
      <body>
        <ThemeProvider defaultTheme="system" storageKey="theme">
          <TooltipProvider>
            <Navbar />
            <div className="flex">{children}</div>
            <TanStackDevtools
              config={{
                position: 'bottom-right',
              }}
              plugins={[
                {
                  name: 'Tanstack Router',
                  render: <TanStackRouterDevtoolsPanel />,
                },
                {
                  name: 'Tanstack Query',
                  render: <ReactQueryDevtoolsPanel />,
                },
              ]}
            />
          </TooltipProvider>
        </ThemeProvider>
        <Scripts />
      </body>
    </html>
  );
}
