import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Navbar } from "@/components/Navbar";
import { ShipOrDieTracker } from "@/components/ShipOrDieTracker";
import "./globals.css";

const name = process.env.NEXT_PUBLIC_APP_NAME || "CropDoctor AI";

export const metadata: Metadata = {
  title: `${name}: identify plant diseases from a photo`,
  description: "Snap a photo of a sick leaf and get an AI diagnosis and treatment plan in seconds. Try it free.",
  openGraph: { title: `${name}: identify plant diseases from a photo`, description: "Free AI preview. Full treatment plans with one-time credit packs.", type: "website" },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <ShipOrDieTracker />
      </head>
      <body className="min-h-screen">
        <Navbar />
        <main className="mx-auto w-full max-w-5xl px-4 pb-16 pt-6 sm:pt-10">{children}</main>
        <footer className="border-t border-gray-200 bg-white/70 py-8 text-center text-xs text-gray-500">
          <p className="mx-auto max-w-xl px-4">{name} gives general guidance only and is not a substitute for a local agronomist. Always follow product labels and local regulations.</p>
          <nav className="mt-3 flex justify-center gap-4">
            <a className="hover:text-leaf-700 hover:underline" href="/terms">Terms</a>
            <a className="hover:text-leaf-700 hover:underline" href="/privacy">Privacy</a>
            <a className="hover:text-leaf-700 hover:underline" href="/refunds">Refunds</a>
          </nav>
        </footer>
      </body>
    </html>
  );
}
