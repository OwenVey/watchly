import { useCallback, useEffect, useEffectEvent, useRef } from 'react';

type UseIntersectionObserverOptions = {
  root?: Element | Document | null;
  rootMargin?: string;
  threshold?: number | number[];
  freezeOnceVisible?: boolean;
  onChange?: (isIntersecting: boolean, entry: IntersectionObserverEntry) => void;
};

export function useIntersectionObserver({
  threshold = 0,
  root = null,
  rootMargin = '0%',
  freezeOnceVisible = false,
  onChange,
}: UseIntersectionObserverOptions = {}) {
  const observerRef = useRef<IntersectionObserver | null>(null);
  const nodeRef = useRef<Element | null>(null);
  const frozenRef = useRef(false);

  const onIntersectionChange = useEffectEvent((isIntersecting: boolean, entry: IntersectionObserverEntry) => {
    onChange?.(isIntersecting, entry);
  });

  const thresholdKey = Array.isArray(threshold) ? threshold.join(',') : String(threshold);

  const disconnect = useCallback(() => {
    observerRef.current?.disconnect();
    observerRef.current = null;
  }, []);

  const observeNode = useCallback(
    (node: Element | null) => {
      disconnect();
      if (!node || frozenRef.current) return;
      if (typeof window === 'undefined' || !('IntersectionObserver' in window)) return;

      const observer = new IntersectionObserver(
        (entries) => {
          const thresholds = Array.isArray(observer.thresholds) ? observer.thresholds : [observer.thresholds];

          for (const entry of entries) {
            const isIntersecting =
              entry.isIntersecting &&
              thresholds.some((observerThreshold) => entry.intersectionRatio >= observerThreshold);

            onIntersectionChange(isIntersecting, entry);

            if (isIntersecting && freezeOnceVisible) {
              frozenRef.current = true;
              observer.disconnect();
              observerRef.current = null;
            }
          }
        },
        { threshold, root, rootMargin },
      );

      observer.observe(node);
      observerRef.current = observer;
    },
    // oxlint-disable-next-line react-hooks/exhaustive-deps
    [disconnect, freezeOnceVisible, root, rootMargin, thresholdKey],
  );

  const ref = useCallback(
    (node: Element | null) => {
      if (nodeRef.current !== node) {
        frozenRef.current = false;
      }
      nodeRef.current = node;
      observeNode(node);
    },
    [observeNode],
  );

  useEffect(() => {
    observeNode(nodeRef.current);
    return disconnect;
  }, [disconnect, observeNode]);

  return { ref };
}
