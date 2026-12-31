import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Navigation from "./_components/Navigation";
import SmoothScroll from "./_components/SmoothScroll";
import { openGraph, SITE_DESCRIPTION, SITE_TITLE, SITE_URL } from "./siteInfo";
import "lenis/dist/lenis.css";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  // Only small labels deep in the home page use it.
  preload: false,
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: SITE_TITLE, template: "%s | ONEXA" },
  description: SITE_DESCRIPTION,
  applicationName: "ONEXA",
  openGraph,
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <SmoothScroll>
          <a href="#main-content" className="sr-only z-[100] rounded bg-[var(--electric-blue)] px-4 py-2 text-black focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Skip to content</a>
          <Navigation />
          {children}
        </SmoothScroll>
      </body>
    </html>
  );
}
