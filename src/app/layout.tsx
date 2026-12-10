import type { Metadata, Viewport } from "next";
import { Heebo } from "next/font/google";
import "./globals.css";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";

const heebo = Heebo({ subsets: ["latin"], variable: "--font-heebo", display: "swap" });

export const metadata: Metadata = {
  title: { default: "DPVM Course Registration | MyNautra", template: "%s | MyNautra" },
  description: "Register for the DPVM course, pay securely and send your documents.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { colorScheme: "light dark" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={heebo.variable} suppressHydrationWarning>
      <body className="flex min-h-dvh flex-col font-sans" suppressHydrationWarning>
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
