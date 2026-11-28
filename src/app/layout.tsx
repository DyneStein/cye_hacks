import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

// Self-hosted at build time by next/font: no request to Google from the browser.
const inter = Inter({ subsets: ["latin"], display: "swap", variable: "--font-inter" });

export const metadata: Metadata = {
  title: "Mezbaan · Front-of-house platform for restaurants",
  description:
    "Live floor, no double booking, a waiting list guests join from their phone, and no-show protection for restaurants.",
};

export const viewport: Viewport = { themeColor: "#1b2f73", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="flex min-h-screen flex-col bg-background text-gray-12 antialiased">
        {children}
      </body>
    </html>
  );
}
