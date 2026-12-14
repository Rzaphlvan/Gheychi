import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = "https://tiyma.ir";
  return [
    { url: base, lastModified: new Date(), changeFrequency: "weekly", priority: 1 }
  ];
}
