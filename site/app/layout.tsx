import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { GoldenGateMark } from "@/components/GoldenGateMark";
import { Wordmark } from "@/components/Wordmark";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "SaFer Streets",
  description:
    "A Claude-powered tool for pedestrian-safety advocates in San Francisco, built and documented in the open.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <header className="border-b border-black/10 dark:border-white/10">
          <nav className="mx-auto flex max-w-3xl flex-wrap items-center gap-x-5 gap-y-2 px-6 py-4 text-sm">
            <a href="/" className="flex items-center gap-2 font-semibold">
              <GoldenGateMark className="h-5 w-auto text-accent" />
              <Wordmark />
            </a>
            <a href="/chat" className="opacity-70 hover:opacity-100">
              Chat
            </a>
            <a href="/board" className="opacity-70 hover:opacity-100">
              Board
            </a>
            <a href="/data" className="opacity-70 hover:opacity-100">
              Data
            </a>
            <a href="/tools" className="opacity-70 hover:opacity-100">
              Tools
            </a>
            <a href="/countermeasures" className="opacity-70 hover:opacity-100">
              Fixes
            </a>
            <a href="/journal" className="opacity-70 hover:opacity-100">
              Build journal
            </a>
            <a
              href="https://github.com/luluisabelle/sf-safe-streets"
              className="ml-auto opacity-70 hover:opacity-100"
            >
              GitHub
            </a>
          </nav>
        </header>
        <main className="flex-1">{children}</main>
      </body>
    </html>
  );
}
