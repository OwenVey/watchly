import { Skeleton } from '@/components/ui/skeleton';

const FILTER_PLACEHOLDER_COUNT = 8;

/**
 * Placeholder for the desktop filter sidebar until the client knows the viewport. Server HTML is shared by every device
 * (and edge-cached), so the full filter tree is only mounted once `matchMedia` confirms a desktop viewport, which keeps
 * phones from SSR-ing and hydrating it. It fills the sidebar's max height so the card doesn't resize when the real
 * filters mount.
 */
export function SidebarSkeleton() {
  return (
    <div aria-hidden="true" className="flex h-screen flex-col gap-6 overflow-hidden p-4">
      <Skeleton className="h-24 w-full" />
      <Skeleton className="h-7 w-24" />
      {Array.from({ length: FILTER_PLACEHOLDER_COUNT }, (_, index) => (
        <div key={index} className="flex flex-col gap-1.5">
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-9 w-full" />
        </div>
      ))}
    </div>
  );
}
