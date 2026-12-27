import type { CSSProperties } from "react";
import type { Metadata, Viewport } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import { CodeCopy } from "@/components/code-copy";
import { DeferredAnalytics } from "@/components/deferred-analytics";
import { RagChat } from "@/components/rag-chat";
import { getDesign, getPortfolio, siteUrl } from "@/lib/portfolio";
import { getThemeScript } from "@/lib/theme";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  preload: true,
  adjustFontFallback: true,
  variable: "--font-inter",
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  display: "swap",
  preload: true,
  adjustFontFallback: true,
  variable: "--font-display",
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
  const portfolio = getPortfolio();
  const design = getDesign();
  const designStyle = { "--accent-light": design.accent, "--accent-dark": design.accentDark } as CSSProperties;

  return (
    <html
      lang="en"
      className={`${inter.variable} ${plusJakarta.variable}`}
      data-font-preset={design.fontPreset}
      data-font-scale={design.fontScale}
      data-density={design.density}
      data-radius={design.radius}
      style={designStyle}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: getThemeScript(design.defaultTheme) }} />
      </head>
      <body>
        {children}
        <CodeCopy />
        <RagChat content={portfolio} />
        <DeferredAnalytics />
      </body>
    </html>
  );
}
