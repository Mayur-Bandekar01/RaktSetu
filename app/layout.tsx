import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Inter } from "next/font/google";
import type { ReactNode } from "react";
import { Providers } from "@/components/Providers";
import { INTRO_SCRIPT } from "@/lib/intro";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
// Variable display face: optical size + width axes give tighter, punchier large headings.
const display = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-display-face", display: "swap", axes: ["opsz", "wdth"] });

export const metadata: Metadata = {
  title: "RaktSetu · Neighbourhood Blood Donor & Emergency Network",
  description:
    "Find available blood donors by blood group and locality in seconds, post urgent blood requests, and reach emergency services with one tap.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#0b0f1a" },
    { media: "(prefers-color-scheme: light)", color: "#faf7f2" },
  ],
};

// Runs before paint so the saved theme never flashes.
const themeScript = `try{var t=localStorage.getItem('raktsetu:theme');var d=t?t==='dark':matchMedia('(prefers-color-scheme: dark)').matches;document.documentElement.classList.toggle('dark',d)}catch(e){document.documentElement.classList.add('dark')}`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-IN" suppressHydrationWarning className={`${inter.variable} ${display.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript + INTRO_SCRIPT }} />
      </head>
      <body className="min-h-dvh bg-bg pb-[calc(4.5rem+env(safe-area-inset-bottom))] font-sans text-fg antialiased lg:pb-0">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
