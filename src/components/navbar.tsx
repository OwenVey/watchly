import { Accordion } from '@base-ui/react/accordion';
import { Link } from '@tanstack/react-router';
import { FilmIcon, MenuIcon, TrendingUpIcon, TvIcon, UsersIcon, XIcon } from 'lucide-react';
import { useState } from 'react';
import { WatchlyLogo } from '@/components/logos/watchly-logo';
import { NavbarSearch } from '@/components/navbar-search';
import { ThemeToggle } from '@/components/theme-toggle';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { DEFAULT_MOVIE_SEARCH, DEFAULT_SERIES_SEARCH } from '@/lib/constants';

export const NAV_LINKS = [
  {
    icon: FilmIcon,
    label: 'Movies',
    to: '/movies',
    search: DEFAULT_MOVIE_SEARCH,
  },
  {
    icon: TvIcon,
    label: 'Series',
    to: '/series',
    search: DEFAULT_SERIES_SEARCH,
  },
  {
    icon: UsersIcon,
    label: 'People',
    to: '/people',
  },
  {
    icon: TrendingUpIcon,
    label: 'Trending',
    to: '/trending',
  },
];

export function Navbar() {
  const [menuValue, setMenuValue] = useState<string[]>([]);

  return (
    <Accordion.Root
      value={menuValue}
      onValueChange={setMenuValue}
      className="group sticky top-0 z-10 px-4 pt-[calc(1rem+env(safe-area-inset-top,0px))] pb-0"
    >
      <Accordion.Item value="menu">
        <div className="absolute inset-0 -z-10 bg-linear-to-b from-background from-[1rem]" />
        <Card className="bg-card/80 px-4 py-3 shadow-sm">
          {/* On small screens an open search takes over the row, hiding the logo and menu button. */}
          <div className="group/navbar flex items-center justify-between gap-2">
            <div className="flex shrink-0 items-center group-has-data-[search=open]/navbar:max-md:hidden">
              <Link
                to="/"
                className="-m-1 flex shrink-0 items-center gap-2.5 rounded-lg p-1 font-heading text-lg font-bold tracking-[0.02em] text-foreground"
              >
                <WatchlyLogo className="size-8 shrink-0 text-primary" />
                Watchly
              </Link>

              <div className="ml-8 hidden items-center gap-2 text-sm md:flex">
                {NAV_LINKS.map((link) => (
                  <Link
                    key={link.to}
                    to={link.to}
                    search={link.search}
                    className="flex items-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition-[scale,background-color,color] duration-150 ease-out active:scale-[0.97] motion-reduce:transition-colors motion-reduce:active:scale-100"
                    inactiveProps={{
                      className: 'text-muted-foreground hover:bg-muted hover:text-foreground',
                    }}
                    activeProps={{ className: 'bg-primary/12 text-primary dark:bg-primary/15' }}
                    activeOptions={{
                      includeSearch: false,
                    }}
                  >
                    <link.icon className="size-5" />
                    {link.label}
                  </Link>
                ))}
              </div>
            </div>

            <div className="flex flex-1 justify-end gap-2">
              <NavbarSearch onOpen={() => setMenuValue([])} />

              <div className="hidden md:block">
                <ThemeToggle />
              </div>
            </div>

            <Accordion.Header className="flex group-has-data-[search=open]/navbar:hidden md:hidden">
              <Accordion.Trigger
                render={
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Toggle navigation menu"
                    className="group text-muted-foreground hover:text-foreground"
                  >
                    <span aria-hidden="true" className="grid place-items-center">
                      <MenuIcon className="col-start-1 row-start-1 size-6 transition-opacity duration-200 ease-out group-data-panel-open:opacity-0" />
                      <XIcon className="col-start-1 row-start-1 size-6 opacity-0 transition-opacity duration-200 ease-out group-data-panel-open:opacity-100" />
                    </span>
                  </Button>
                }
              ></Accordion.Trigger>
            </Accordion.Header>
          </div>

          <Accordion.Panel className="-mx-2 h-(--accordion-panel-height) overflow-hidden transition-[height,opacity] duration-200 ease-out data-ending-style:opacity-0 data-starting-style:opacity-0 motion-safe:data-ending-style:h-0 motion-safe:data-starting-style:h-0 motion-reduce:transition-opacity md:hidden">
            <div className="mt-3 space-y-1 border-t border-border/60 pt-2">
              {NAV_LINKS.map((link) => (
                <Accordion.Trigger
                  key={link.to}
                  render={
                    <Link
                      to={link.to}
                      search={link.search}
                      className="flex items-center gap-3.5 rounded-lg px-3 py-2 text-base font-medium"
                      inactiveProps={{
                        className: 'text-muted-foreground hover:bg-muted hover:text-foreground',
                      }}
                      activeProps={{ className: 'bg-primary/12 text-primary dark:bg-primary/15' }}
                      activeOptions={{
                        includeSearch: false,
                      }}
                    >
                      <link.icon className="size-6" />
                      {link.label}
                    </Link>
                  }
                ></Accordion.Trigger>
              ))}
            </div>
            <div className="mt-2 flex items-center justify-between border-t border-border/60 pt-2.5 pr-2 pl-3 text-sm font-medium text-muted-foreground">
              <span>Theme</span>
              <ThemeToggle />
            </div>
          </Accordion.Panel>
        </Card>
      </Accordion.Item>
    </Accordion.Root>
  );
}
