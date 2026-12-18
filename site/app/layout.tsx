import type { Metadata } from "next";
import { Geist_Mono, Schibsted_Grotesk } from "next/font/google";
import { GoldenGateMark } from "@/components/GoldenGateMark";
import { NavLinks } from "@/components/NavLinks";
import { Wordmark } from "@/components/Wordmark";
import "./globals.css";

const schibsted = Schibsted_Grotesk({
  variable: "--font-schibsted",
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
      className={`${schibsted.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <header className="border-b border-line">
          <nav className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-5 gap-y-2 px-6 py-4 text-sm">
            <a href="/" className="flex w-full items-center gap-2.5 text-base font-semibold tracking-tight md:mr-auto md:w-auto">
              <GoldenGateMark className="h-5 w-auto text-accent" />
              <Wordmark />
            </a>
            <NavLinks />
            <a
              href="https://github.com/luluisabelle/sf-safe-streets"
              className="border-b-2 border-transparent py-0.5 hover:text-accent"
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
