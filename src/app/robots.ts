import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: [
          "/",
          "/guide",
          "/tour/",
          "/area/",
          "/trails",
          "/agriculture",
          "/opendata",
          "/status",
          "/rss.xml",
        ],
        disallow: ["/api/", "/stats/"],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
