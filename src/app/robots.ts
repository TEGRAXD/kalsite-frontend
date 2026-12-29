import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://kalsite.me";

  return {
    rules: [
      {
        userAgent: "*",
        allow: [
          "/",
          "/games",
          "/zoom-out",
          "/whos-that-operator",
          "/how-to-play",
          "/operators",
          "/operators/",
          "/tools",
          "/tools/",
        ],
        disallow: [
          "/guess-who-am-i",
          "/guess-who-am-i/",
          "/rooms",
          "/rooms/",
          "/login",
          "/admin",
        ],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
