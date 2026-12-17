import type { Metadata, Viewport } from "next";
import { Fraunces, Source_Sans_3 } from "next/font/google";
import { BottomNav } from "@/components/BottomNav";
import { InstallTip } from "@/components/InstallTip";
import "./globals.css";

const source = Source_Sans_3({ subsets: ["latin"], variable: "--font-source" });
const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-fraunces" });

export const metadata: Metadata = {
  applicationName: "Yoshon Tracker",
  title: {
    default: "Yoshon Tracker",
    template: "%s · Yoshon Tracker",
  },
  description: "Check if a product is yoshon. For shoppers in the United States and Canada.",
  icons: {
    icon: [
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: "/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f4efe6" },
    { media: "(prefers-color-scheme: dark)", color: "#14110e" },
  ],
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${source.variable} ${fraunces.variable} antialiased`}>
        <header className="px-4 pt-4">
          <p className="serif text-2xl">Yoshon</p>
        </header>
        <main className="shell mx-auto max-w-lg px-4 py-4">
          <InstallTip />
          {children}
        </main>
        <BottomNav />
      </body>
    </html>
  );
}
