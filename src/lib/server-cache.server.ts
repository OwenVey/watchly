import { appendResponseHeader, getRequest, setResponseHeader } from '@tanstack/react-start/server';
import { waitUntil } from 'cloudflare:workers';
import { cacheControl, type CacheTier, withEdgeCache } from './server-cache';

export async function cacheServerFn<TData, TResult>(
  name: string,
  tier: CacheTier,
  data: TData,
  load: (data: TData) => Promise<TResult>,
): Promise<TResult> {
  const request = getRequest();
  const url = new URL(request.url);
  // SSR loaders share the request's HTML response headers.
  const rpcBase = process.env.TSS_SERVER_FN_BASE;
  const isHttpServerFn = request.method === 'GET' && rpcBase && url.pathname.startsWith(rpcBase);
  if (isHttpServerFn) {
    setResponseHeader('Cache-Control', 'no-store');
    appendResponseHeader('Vary', 'X-TSR-ServerFn, Sec-Fetch-Site, Origin, Referer, Content-Type');
  }

  const result = await withEdgeCache({ origin: url.origin, name, data, tier, waitUntil }, () => load(data));
  if (isHttpServerFn && result !== null && result !== undefined) {
    setResponseHeader('Cache-Control', cacheControl(tier));
  }
  return result;
}
