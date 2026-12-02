import { createStartHandler, defaultStreamHandler } from '@tanstack/react-start/server';
import { createServerEntry } from '@tanstack/react-start/server-entry';
import { applyResponseCachePolicy } from '@/lib/cache';

const handleRequest = createStartHandler(defaultStreamHandler);

export default createServerEntry({
  async fetch(request, options) {
    return applyResponseCachePolicy(await handleRequest(request, options));
  },
});
