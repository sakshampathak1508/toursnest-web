import { Syne, Outfit } from "next/font/google";
import type { Metadata } from "next";

import { Providers } from "@/components/providers";
import { SiteHeader } from "@/components/site-header";
import "./globals.css";

const display = Syne({
  subsets: ["latin"],
  variable: "--font-display",
  weight: ["600", "700", "800"],
});

const sans = Outfit({
  subsets: ["latin"],
  variable: "--font-sans",
});

export const metadata: Metadata = {
  title: "Tours Nest — Plan group trips together",
  description:
    "Collaborative tour planning: itineraries, costs, stays, and documents in one place.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${display.variable} ${sans.variable} font-sans antialiased`}>
        <Providers>
          <SiteHeader />
          <main className="min-h-[calc(100vh-4.5rem)]">{children}</main>
        </Providers>
      </body>
    </html>
  );
}
