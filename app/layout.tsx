import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { siteUrl } from "@/lib/portfolio";
import { themeScript } from "@/lib/theme";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
});

const description = "Career portfolio of Muthumanickam — Data, ML & AI Engineer with 3 years of experience shipping production models, AutoML, and LLM systems.";

// Pages set a short title (e.g. "Blog") and the template adds the name. The link-preview image comes from opengraph-image.tsx.
export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "Muthumanickam — Data, ML & AI Engineer", template: "%s — Muthumanickam" },
  description,
  openGraph: { type: "website", siteName: "Muthumanickam", title: "Muthumanickam — Data, ML & AI Engineer", description },
  twitter: { card: "summary_large_image" },
};

// No maximum-scale or user-scalable=no, so browser zoom and pinch-zoom keep working. Theme colour tints the Chrome/Edge/Safari toolbar.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  colorScheme: "light dark",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#000000" },
  ],
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={inter.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
