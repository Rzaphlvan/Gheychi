import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "تایما | مدیریت نوبت و کسب‌وکار",
    short_name: "تایما",
    description: "تایما پلتفرم رزرو آنلاین و مدیریت نوبت برای کسب‌وکارهای خدماتی است؛ فارسی، راست‌چین و در دسترس از وب و اندروید.",
    start_url: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f5f5f7",
    theme_color: "#2F2BFF",
    lang: "fa",
    dir: "rtl",
    categories: ["business", "productivity"],
    icons: [
      { src: "/brand/tiyma-logo.png", sizes: "640x640", type: "image/png", purpose: "any" }
    ]
  };
}
