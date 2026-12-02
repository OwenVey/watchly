import { createMiddleware } from '@tanstack/react-start';
import { appendResponseHeader, getRequest, setResponseHeader } from '@tanstack/react-start/server';
import { cacheControl, type CacheTier } from '@/lib/cache';

const SERVER_FN_VARY = 'X-TSR-ServerFn, Sec-Fetch-Site, Origin, Referer, Content-Type';

export const createCacheMiddleware = (tier: CacheTier) =>
  createMiddleware({ type: 'function' }).server(async ({ next }) => {
    const request = getRequest();
    const rpcBase = process.env.TSS_SERVER_FN_BASE;
    const isHttpServerFn =
      request.method === 'GET' && Boolean(rpcBase && new URL(request.url).pathname.startsWith(rpcBase));

    if (isHttpServerFn) {
      // Default to no-store so thrown errors and null/undefined results are never cached.
      setResponseHeader('Cache-Control', 'no-store');
      appendResponseHeader('Vary', SERVER_FN_VARY);
    }

    const response = await next();
    const result = 'result' in response ? response.result : undefined;

    if (isHttpServerFn && result !== null && result !== undefined) {
      setResponseHeader('Cache-Control', cacheControl(tier));
    }

    return response;
  });
