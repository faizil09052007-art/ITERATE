import type { Metadata } from "next";
import {
  Exo,
  IBM_Plex_Mono,
  Kurale,
  Lora,
  Noto_Serif_Tamil,
  Syne,
  Tiro_Tamil,
} from "next/font/google";
import { StorefrontShell } from "@/components/layout/StorefrontShell";
import "./globals.css";

const syne = Syne({
  variable: "--font-syne",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  display: "swap",
});

const kurale = Kurale({
  variable: "--font-kurale",
  subsets: ["latin"],
  weight: ["400"],
  display: "swap",
});

const exo = Exo({
  variable: "--font-exo",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  variable: "--font-ibm-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
});

const notoSerifTamil = Noto_Serif_Tamil({
  variable: "--font-noto-serif-tamil",
  subsets: ["tamil"],
  weight: ["400", "500", "600"],
  display: "swap",
});

const tiroTamil = Tiro_Tamil({
  variable: "--font-tiro-tamil",
  subsets: ["tamil"],
  weight: ["400"],
  display: "swap",
});

const lora = Lora({
  variable: "--font-lora",
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "THE ITERATE — Refined Men's Clothing & Everyday Essentials",
    template: "%s | THE ITERATE",
  },
  description:
    "THE ITERATE is a contemporary Indian men's clothing house refining everyday shirts, tailored trousers, and essential tees through thoughtful design.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${syne.variable} ${kurale.variable} ${exo.variable} ${ibmPlexMono.variable} ${notoSerifTamil.variable} ${tiroTamil.variable} ${lora.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[var(--iterate-bg)] text-[var(--iterate-ink)]">
        <StorefrontShell>{children}</StorefrontShell>
      </body>
    </html>
  );
}
