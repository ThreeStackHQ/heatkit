import type { MetadataRoute } from "next"

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/sites", "/heatmaps", "/analytics", "/recordings", "/settings", "/api/"],
      },
    ],
    sitemap: "https://heatkit.threestack.io/sitemap.xml",
  }
}
