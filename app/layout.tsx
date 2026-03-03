import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "@/styles/globals.css";
import { AuthProvider } from "@/context/AuthContext";
import { ToastProvider } from "@/components/ui/Toast";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "StratSim — Strategic Business Simulation",
  description:
    "Enterprise-grade strategic business simulation dashboard. Model marketing, operations, personnel, and finance decisions and visualize projected outcomes.",
  manifest: "/site.webmanifest",
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/icon-16x16.svg", sizes: "16x16", type: "image/svg+xml" },
      { url: "/icon-32x32.svg", sizes: "32x32", type: "image/svg+xml" },
      { url: "/icon-48x48.svg", sizes: "48x48", type: "image/svg+xml" },
      { url: "/icon-96x96.svg", sizes: "96x96", type: "image/svg+xml" },
      { url: "/icon-192x192.svg", sizes: "192x192", type: "image/svg+xml" },
      { url: "/icon-512x512.svg", sizes: "512x512", type: "image/svg+xml" },
    ],
    apple: [
      { url: "/icon-152x152.svg", sizes: "152x152", type: "image/svg+xml" },
      { url: "/icon-167x167.svg", sizes: "167x167", type: "image/svg+xml" },
      { url: "/icon-180x180.svg", sizes: "180x180", type: "image/svg+xml" },
    ],
    other: [
      { rel: "msapplication-TileImage", url: "/icon-144x144.svg" },
    ],
  },
  other: {
    "msapplication-TileColor": "#0B0F19",
    "msapplication-config": "/browserconfig.xml",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="font-sans antialiased selection:bg-cyan-500/30 selection:text-white">
        <AuthProvider>
          <ToastProvider>
            {children}
          </ToastProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
