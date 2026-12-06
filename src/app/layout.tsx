import type { Metadata, Viewport } from "next";
import { GeistMono } from "geist/font/mono";
import { GeistSans } from "geist/font/sans";
import type { CSSProperties, ReactNode } from "react";

import "@/styles/globals.css";
import { ThemeProvider } from "@/components/providers/ThemeProvider";
import { Footer } from "@/components/shell/Footer";
import { TopBar } from "@/components/shell/TopBar";
import { TooltipProvider } from "@/components/ui/tooltip";
import { cssMotionVars } from "@/config/motion";
import { siteConfig } from "@/config/site";
import { liveVariantIds } from "@/data/registry";

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: {
    default: `${siteConfig.name}: an interactive, zoomable explainer of GPU architectures`,
    template: `%s · ${siteConfig.name}`,
  },
  description: siteConfig.description,
  applicationName: siteConfig.name,
  openGraph: { siteName: siteConfig.name, type: "website" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  colorScheme: "dark light",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${GeistSans.variable} ${GeistMono.variable}`}
      style={cssMotionVars() as CSSProperties}
    >
      <body className="flex min-h-dvh flex-col">
        <ThemeProvider>
          <TooltipProvider delayDuration={300}>
            <a
              href="#main"
              className="sr-only z-50 rounded-sm bg-fg px-3 py-2 text-bg focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
            >
              Skip to content
            </a>
            <TopBar variantIds={liveVariantIds} />
            <div id="main" className="flex flex-1 flex-col">
              {children}
            </div>
            <Footer />
          </TooltipProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
