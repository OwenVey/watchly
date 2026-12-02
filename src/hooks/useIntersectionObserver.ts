import { useCallback, useEffectEvent, useRef, type RefCallback } from 'react';

type UseIntersectionObserverOptions = {
  root?: Element | Document | null;
  rootMargin?: string;
  threshold?: number | number[];
  freezeOnceVisible?: boolean;
  onChange?: (isIntersecting: boolean, entry: IntersectionObserverEntry) => void;
};

/**
 * Observes the element attached to `ref` without holding any React state, so intersection changes never re-render the
 * caller. The ref callback owns the observer lifecycle (React 19 ref cleanup), so re-attaching after an option change
 * creates exactly one new observer.
 */
export function useIntersectionObserver({
  threshold = 0,
  root = null,
  rootMargin = '0%',
  freezeOnceVisible = false,
  onChange,
}: UseIntersectionObserverOptions = {}): { ref: RefCallback<Element> } {
  // The node that became visible while `freezeOnceVisible` was set. Re-attaching the same node
  // (option changes, StrictMode double refs) stays frozen; a different node starts fresh.
  const frozenNodeRef = useRef<Element | null>(null);

  const onIntersectionChange = useEffectEvent((isIntersecting: boolean, entry: IntersectionObserverEntry) => {
    onChange?.(isIntersecting, entry);
  });

  const thresholdKey = Array.isArray(threshold) ? threshold.join(',') : String(threshold);

  const ref = useCallback(
    (node: Element | null) => {
      if (!node || frozenNodeRef.current === node) return;
      frozenNodeRef.current = null;
      if (typeof IntersectionObserver === 'undefined') return;

      const observer = new IntersectionObserver(
        (entries) => {
          const thresholds = observer.thresholds.length > 0 ? observer.thresholds : [0];

          for (const entry of entries) {
            const isIntersecting =
              entry.isIntersecting &&
              thresholds.some((observerThreshold) => entry.intersectionRatio >= observerThreshold);

            onIntersectionChange(isIntersecting, entry);

            if (isIntersecting && freezeOnceVisible) {
              frozenNodeRef.current = node;
              observer.disconnect();
              return;
            }
          }
        },
        { threshold, root, rootMargin },
      );

      observer.observe(node);
      return () => observer.disconnect();
    },
    // `thresholdKey` stands in for `threshold` so a new array literal each render doesn't re-observe.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
    [freezeOnceVisible, root, rootMargin, thresholdKey],
  );

  return { ref };
}
