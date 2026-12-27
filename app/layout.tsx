import type { CSSProperties } from "react";
import type { Metadata, Viewport } from "next";
import { Ubuntu } from "next/font/google";
import { CodeCopy } from "@/components/code-copy";
import { DeferredAnalytics } from "@/components/deferred-analytics";
import { RagChat } from "@/components/rag-chat";
import { getDesign, getPortfolio, siteUrl } from "@/lib/portfolio";
import { getThemeScript } from "@/lib/theme";
import "./globals.css";

const ubuntu = Ubuntu({
  subsets: ["latin"],
  weight: ["300", "400", "500", "700"],
  display: "swap",
  preload: true,
  adjustFontFallback: true,
  variable: "--font-ubuntu",
});

const description = "Career portfolio of Muthumanickam — Data, ML & AI Engineer with 3 years of experience shipping production models, AutoML, and LLM systems.";

// Pages set a short title (e.g. "Blog") and the template adds the name. The link-preview image comes from opengraph-image.tsx.
export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  alternates: { canonical: "/" },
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
      className={ubuntu.variable}
      data-font-preset={design.fontPreset}
      data-font-scale={design.fontScale}
      data-density={design.density}
      data-radius={design.radius}
      style={designStyle}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: getThemeScript(design.defaultTheme) }} />
        <noscript>
          <style>{".reveal{opacity:1!important;transform:none!important}"}</style>
        </noscript>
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
