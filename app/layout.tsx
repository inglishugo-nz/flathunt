import type { Metadata, Viewport } from "next";
import { Inter, Space_Grotesk, Space_Mono } from "next/font/google";
import { Toaster } from "sonner";
import { KonamiCode } from "@/components/chrome/KonamiCode";
import { PostHogProvider } from "@/components/analytics/PostHogProvider";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const display = Space_Grotesk({ subsets: ["latin"], variable: "--font-space-grotesk", display: "swap" });
const mono = Space_Mono({ subsets: ["latin"], weight: ["400", "700"], variable: "--font-space-mono", display: "swap" });

export const metadata: Metadata = {
  title: "FlatWhiteHunt: Tinder for couples to find a London flat",
  description:
    "Drop your work, gym, and pub on a map. We swipe through 1000s of London listings filtered by your actual commute. When you both swipe right, the flat is a match.",
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  openGraph: {
    title: "FlatWhiteHunt",
    description: "Tinder for couples to find a London flat. Real listings. Real desperation.",
    type: "website",
  },
  twitter: { card: "summary_large_image", title: "FlatWhiteHunt" },
  robots: { index: true, follow: true },
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "FlatHunt" },
  icons: {
    icon: [
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icon-192.png", sizes: "192x192", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#16132A",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en-GB"
      className={`${inter.variable} ${display.variable} ${mono.variable} h-full antialiased`}
    >
      <body className="min-h-full">
        <PostHogProvider>{children}</PostHogProvider>
        <KonamiCode />
        <Toaster
          position="bottom-right"
          toastOptions={{
            style: {
              background: "var(--cream)",
              color: "var(--ink)",
              border: "3px solid var(--border-dark)",
              borderRadius: 0,
              boxShadow: "4px 4px 0 rgba(0,0,0,0.5)",
              fontFamily: "var(--font-mono)",
            },
          }}
        />
      </body>
    </html>
  );
}
