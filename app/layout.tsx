import type { Metadata, Viewport } from "next";
import { Urbanist } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";
import { MotionProvider } from "@/components/motion-provider";

const urbanist = Urbanist({ variable: "--font-sans", subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  title: "edukate",
  description: "Study platform for the Faculty of Physical Sciences, University of Ibadan — with Buhari, your AI study assistant.",
  icons: { icon: "/favicon.svg", apple: "/app-icon.svg" },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#E7EEF2" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} /></head>
      <body className={`${urbanist.variable} font-sans antialiased bg-background text-foreground`}><MotionProvider>{children}</MotionProvider><Toaster /></body>
    </html>
  );
}
