import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "قیچی — نوبت‌دهی سلمانی",
    short_name: "قیچی",
    description: "نوبت‌دهی هوشمند سلمانی‌ها و آرایشگاه‌های مردانه",
    start_url: "/",
    display: "standalone",
    background_color: "#f3f4f2",
    theme_color: "#22503f",
    lang: "fa",
    dir: "rtl",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }]
  };
}
