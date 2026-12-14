import type { Metadata, Viewport } from "next";
import { Fraunces, Outfit } from "next/font/google";
import { HaloProvider } from "@/components/halo";
import "./globals.css";

const display = Fraunces({ subsets: ["latin"], variable: "--font-display", display: "swap" });
const sans = Outfit({ subsets: ["latin"], variable: "--font-sans", display: "swap" });

export const metadata: Metadata = {
  title: "Halo — the neighbourhood, delivered",
  description: "Order from local shops near you. Food, books, gifts, stationery, and more, brought to your door.",
};

export const viewport: Viewport = {
  themeColor: "#f3eee6",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${display.variable} ${sans.variable} antialiased`}>
        <HaloProvider>{children}</HaloProvider>
      </body>
    </html>
  );
}
