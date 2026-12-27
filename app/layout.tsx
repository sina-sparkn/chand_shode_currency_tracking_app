import type React from "react";
import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";
import { Suspense } from "react";
import "./globals.css";
import { Bricolage_Grotesque, Instrument_Sans, Vazirmatn } from "next/font/google";
import { ThemeProvider } from "@/components/theme-provider";
import { PWAProvider } from "@/components/pwa-provider";

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-bricolage",
});

const instrument = Instrument_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-instrument",
});

const vazirmatn = Vazirmatn({
  subsets: ["arabic"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-vazirmatn",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#eceef2" },
    { media: "(prefers-color-scheme: dark)", color: "#0c0c0c" },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL("https://cheghadshod.ir"),
  title: {
    default: "Cheghad — Iran currency, gold and crypto prices",
    template: "%s | Cheghad",
  },
  description:
    "Live open-market exchange rates, gold, coins, and crypto prices in Iran with daily historical charts.",
  keywords: [
    "قیمت ارز",
    "قیمت یورو",
    "قیمت دلار",
    "قیمت طلا",
    "قیمت سکه",
    "نرخ ارز",
    "ارز دیجیتال",
    "currency prices",
    "gold prices",
    "Iran currency",
    "Iran gold",
    "cheghadshod",
    "چقدر شد",
  ],
  authors: [{ name: "Sina Zare", url: "https://github.com/sina-sparkn" }],
  creator: "Sina Zare",
  publisher: "Sina Zare",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  alternates: {
    canonical: "https://cheghadshod.ir",
  },
  openGraph: {
    title: "Cheghad — Iran currency, gold and crypto prices",
    description:
      "Live open-market exchange rates, gold, coins, and crypto prices in Iran with daily historical charts.",
    type: "website",
    locale: "fa_IR",
    siteName: "چقدر شد؟",
    url: "https://cheghadshod.ir",
    images: [
      {
        url: "https://cheghadshod.ir/screenshot.png",
        width: 1280,
        height: 720,
        alt: "Cheghad currency, gold and crypto tracker",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Cheghad — Iran currency, gold and crypto prices",
    description:
      "Live open-market exchange rates, gold, coins, and crypto prices in Iran.",
    images: ["https://cheghadshod.ir/screenshot.png"],
    creator: "@sina_sparkn",
  },
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "چقدر شد؟",
  },
  other: {
    "mobile-web-app-capable": "yes",
    "msapplication-TileColor": "#0b5fff",
    "msapplication-config": "/browserconfig.xml",
    "application-name": "چقدر شد؟",
    "msapplication-TileImage": "/web-app-manifest-192x192.png",
  },
  category: "finance",
  classification: "currency tracker, financial app",
  referrer: "origin-when-cross-origin",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${bricolage.variable} ${instrument.variable} ${vazirmatn.variable}`}
      suppressHydrationWarning
    >
      <head>
        <link rel="apple-touch-icon" href="/web-app-manifest-192x192.png" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "WebApplication",
              name: "چقدر شد؟",
              alternateName: "Cheghad Currency & Gold Tracker",
              description: "قیمت لحظه‌ای ارز، طلا و سکه در ایران",
              url: "https://cheghadshod.ir",
              applicationCategory: "FinanceApplication",
              operatingSystem: "Web Browser",
              offers: {
                "@type": "Offer",
                price: "0",
                priceCurrency: "IRR",
              },
              author: {
                "@type": "Person",
                name: "Sina Zare",
                url: "https://github.com/sina-sparkn",
              },
              publisher: {
                "@type": "Organization",
                name: "چقدر شد؟",
                url: "https://cheghadshod.ir",
              },
              sameAs: [
                "https://github.com/sina-sparkn/chand_shode_currency_tracking_app",
              ],
            }),
          }}
        />
      </head>
      <body>
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <PWAProvider>
            <Suspense fallback={null}>{children}</Suspense>
            <Analytics />
          </PWAProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
