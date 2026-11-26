
import type { Metadata } from "next";
import { type ReactNode, Suspense } from "react";

import { ClerkProvider } from "@clerk/nextjs";

import { Poppins, Manrope } from "next/font/google";

import Navbar from "@/component/navbar";
import Footer from "@/component/footer";

import "./globals.css";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
  variable: "--font-poppins",
});

const manrope = Manrope({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
  preload: false,
  variable: "--font-manrope",
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL || "https://kerala-explorer.vercel.app"
  ),
  title: "Kerala Explorer",
  description: "Explore the beauty of God's Own Country.",
};

export default function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <ClerkProvider>
      <html lang="en" data-scroll-behavior="smooth">
        <body className={`${poppins.variable} ${manrope.variable} font-sans`}>
          <Suspense fallback={null}>
            <Navbar />
          </Suspense>

          
          {children}

          <Footer />
        </body>
      </html>
    </ClerkProvider>
  );
}

