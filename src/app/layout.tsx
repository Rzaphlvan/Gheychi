import type { Metadata, Viewport } from "next";
import { Vazirmatn, Markazi_Text } from "next/font/google";
import "./globals.css";

/* Self-hosted via next/font: zero runtime requests, zero layout shift — best Core Web Vitals. */
const vazirmatn = Vazirmatn({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
  variable: "--font-sans",
  display: "swap",
  adjustFontFallback: true
});

const markazi = Markazi_Text({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-display",
  display: "swap",
  adjustFontFallback: true
});

const SITE = "https://gheychi.app";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: {
    default: "قیچی | مدیریت آرایشگاه مردانه",
    template: "%s | قیچی"
  },
  description:
    "قیچی ابزار مدیریت نوبت‌ها، خدمات، شعب و کارهای روزمره‌ی آرایشگاه مردانه است؛ فارسی، راست‌چین و در دسترس از وب و اندروید.",
  keywords: [
    "مدیریت آرایشگاه مردانه", "نوبت‌دهی آرایشگاه مردانه", "مدیریت آرایشگاه", "نوبت‌دهی آرایشگاه",
    "نرم‌افزار آرایشگاه مردانه", "مدیریت نوبت", "قیچی", "gheychi"
  ],
  applicationName: "قیچی",
  authors: [{ name: "Gheychi", url: SITE }],
  creator: "Gheychi",
  publisher: "Gheychi",
  category: "business",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "fa_IR",
    url: SITE,
    siteName: "قیچی",
    title: "قیچی | مدیریت آرایشگاه مردانه",
    description: "نوبت‌ها، خدمات، شعب و کارهای آرایشگاه مردانه را در پنل فارسی قیچی مدیریت کنید."
  },
  twitter: {
    card: "summary_large_image",
    title: "قیچی | مدیریت آرایشگاه مردانه",
    description: "مدیریت نوبت و کارهای روزمره‌ی آرایشگاه مردانه، با حال‌وهوای خودِ شما."
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 }
  },
  icons: { icon: [{ url: "/icon.svg", type: "image/svg+xml" }] }
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f3f4f2" },
    { media: "(prefers-color-scheme: dark)", color: "#121a16" }
  ],
  width: "device-width",
  initialScale: 1
};

/* Applies saved theme before paint — prevents flash of wrong theme. */
const themeInit = `(function(){try{var t=localStorage.getItem("gheychi-theme");var d=t==="dark"||(!t&&window.matchMedia("(prefers-color-scheme: dark)").matches);if(d)document.documentElement.classList.add("dark");}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInit }} />
      </head>
      <body className={`${vazirmatn.variable} ${markazi.variable} font-sans`}>{children}</body>
    </html>
  );
}
