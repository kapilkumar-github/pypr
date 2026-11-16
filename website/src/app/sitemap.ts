import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: "https://pypr.work", changeFrequency: "monthly", priority: 1 }];
}
