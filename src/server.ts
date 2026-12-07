import { createStartHandler, defaultStreamHandler } from '@tanstack/react-start/server';
import { createServerEntry } from '@tanstack/react-start/server-entry';
import { applyResponseCachePolicy } from '@/lib/cache';
import { maybeHandleSocialUnfurl } from '@/lib/og-unfurl.server';

const handleRequest = createStartHandler(defaultStreamHandler);

export default createServerEntry({
  async fetch(request, options) {
    const unfurlResponse = await maybeHandleSocialUnfurl(request);
    if (unfurlResponse) {
      return applyResponseCachePolicy(unfurlResponse);
    }
    return applyResponseCachePolicy(await handleRequest(request, options));
  },
});
