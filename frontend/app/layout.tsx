import type { Metadata, Viewport } from "next";
import {
  Geist,
  Geist_Mono,
  Instrument_Serif,
  Space_Grotesk,
} from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
});

const instrumentSerif = Instrument_Serif({
  variable: "--font-instrument-serif",
  weight: "400",
  style: ["normal", "italic"],
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "QueryMind — Ask your database in plain English",
  description:
    "QueryMind is an AI data analyst that turns natural language into safe, read-only SQL against your live database. Powered by DeepSeek, LangChain, and MCP.",
  keywords: [
    "AI data analyst",
    "natural language SQL",
    "MCP",
    "DeepSeek",
    "SQLite",
  ],
  openGraph: {
    title: "QueryMind — Ask your database in plain English",
    description:
      "Ask about customers, products, and orders. QueryMind inspects the schema, runs a read-only query, and explains what it found.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#060709",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${spaceGrotesk.variable} ${instrumentSerif.variable} h-full antialiased`}
    >
      <body className="min-h-full font-sans">{children}</body>
    </html>
  );
}
