import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";
import { AREA_SEO_PAGES, TOUR_SEO_PAGES } from "@/lib/seoCatalog";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return [
    {
      url: `${SITE_URL}/`,
      lastModified: now,
      changeFrequency: "hourly",
      priority: 1,
    },
    {
      url: `${SITE_URL}/guide`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/trails`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.85,
    },
    {
      url: `${SITE_URL}/agriculture`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.85,
    },
    ...TOUR_SEO_PAGES.map((p) => ({
      url: `${SITE_URL}/tour/${p.slug}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.85,
    })),
    ...AREA_SEO_PAGES.map((p) => ({
      url: `${SITE_URL}/area/${p.slug}`,
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.75,
    })),
    {
      url: `${SITE_URL}/opendata`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.7,
    },
    {
      url: `${SITE_URL}/status`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.4,
    },
  ];
}
