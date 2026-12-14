import type { Metadata, Viewport } from "next";
import { Vazirmatn } from "next/font/google";
import "./globals.css";

/* Self-hosted via next/font: zero runtime requests, zero layout shift — best Core Web Vitals. */
const vazirmatn = Vazirmatn({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
  variable: "--font-sans",
  display: "swap",
  adjustFontFallback: true
});

const SITE = "https://tiyma.ir";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: {
    default: "تایما | مدیریت آرایشگاه مردانه",
    template: "%s | تایما"
  },
  description:
    "تایما ابزار مدیریت نوبت‌ها، خدمات، شعب و کارهای روزمره‌ی آرایشگاه مردانه است؛ فارسی، راست‌چین و در دسترس از وب و اندروید.",
  keywords: [
    "مدیریت آرایشگاه مردانه", "نوبت‌دهی آرایشگاه مردانه", "مدیریت آرایشگاه", "نوبت‌دهی آرایشگاه",
    "نرم‌افزار آرایشگاه مردانه", "مدیریت نوبت", "تایما", "tiyma"
  ],
  applicationName: "تایما",
  authors: [{ name: "Tiyma", url: SITE }],
  creator: "Tiyma",
  publisher: "Tiyma",
  category: "business",
  alternates: { canonical: "/" },
  appleWebApp: {
    capable: true,
    title: "تایما",
    statusBarStyle: "default"
  },
  formatDetection: { telephone: false },
  openGraph: {
    type: "website",
    locale: "fa_IR",
    url: SITE,
    siteName: "تایما",
    title: "تایما | مدیریت آرایشگاه مردانه",
    description: "نوبت‌ها، خدمات، شعب و کارهای آرایشگاه مردانه را در پنل فارسی تایما مدیریت کنید.",
    images: [{ url: "/brand/tiyma-og.png", width: 1200, height: 630, alt: "لوگوی تایما" }]
  },
  twitter: {
    card: "summary_large_image",
    title: "تایما | مدیریت آرایشگاه مردانه",
    description: "مدیریت نوبت و کارهای روزمره‌ی آرایشگاه مردانه، با حال‌وهوای خودِ شما.",
    images: ["/brand/tiyma-og.png"]
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 }
  },
  icons: {
    icon: [
      { url: "/brand/tiyma-logo.png", sizes: "640x640", type: "image/png" }
    ],
    shortcut: ["/brand/tiyma-logo.png"],
    apple: [{ url: "/apple-icon.png", sizes: "1024x1024", type: "image/png" }]
  }
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5f5f7" },
    { media: "(prefers-color-scheme: dark)", color: "#000000" }
  ],
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover"
};

/* Applies the saved mode and accent colour before paint — prevents a flash. */
const themeInit = `(function(){try{var t=localStorage.getItem("tiyma-theme");var d=t==="dark"||(!t&&window.matchMedia("(prefers-color-scheme: dark)").matches);if(d)document.documentElement.classList.add("dark");var a=localStorage.getItem("tiyma-accent");if(a&&["violet","blue","green","orange","rose"].indexOf(a)>=0){document.documentElement.setAttribute("data-accent",a);}}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInit }} />
      </head>
      <body className={`${vazirmatn.variable} font-sans`}>{children}</body>
    </html>
  );
}
