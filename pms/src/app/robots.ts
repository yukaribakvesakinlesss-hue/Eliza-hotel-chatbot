import type { MetadataRoute } from 'next';

/** The PMS is a private hotel tool: keep search engine crawlers out so they don't render every page on the server. */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: '*', disallow: '/' } };
}
