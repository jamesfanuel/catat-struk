const SITE_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://catat-struk.vercel.app';

export default function robots() {
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/demo', '/login', '/itinerary', '/social'],
        disallow: ['/api/', '/admin/'],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
