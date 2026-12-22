import dns from "node:dns";
dns.setServers(["8.8.8.8", "8.8.4.4"]);

import type { Metadata } from "next";
import { Suspense } from "react";
import { Geist_Mono } from "next/font/google";
import { AuthToastListener } from "@/components/auth/auth-toast-listener";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Toaster } from "@/components/ui/sonner";
import { CareNestAiCompanion } from "@/components/ai/carenest-ai-companion";
import { inter } from "./fonts";
import "./globals.css";

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "CareNest | Next-Gen Telehealth & Specialist Care Booking",
  description:
    "CareNest is a Next-Gen Telehealth & Specialist Care Booking Platform.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <Navbar />
        <main className="flex-1">{children}</main>
        <Footer />
        <CareNestAiCompanion />
        <Toaster />
        <Suspense fallback={null}>
          <AuthToastListener />
        </Suspense>
      </body>
    </html>
  );
}
