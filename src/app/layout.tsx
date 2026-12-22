import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { PostHogProvider } from "@/components/PostHogProvider";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "PeoplePulse AI — Global P&C Innovation Hub (HOERBIGER Illustrative MVP)",
  description:
    "Illustrative People & Culture AI SaaS Prototype for HOERBIGER Global Compression: Global Onboarding & Policy RAG, Performance Review & Bias Check Copilot, and Global Workforce Insights.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="antialiased font-sans bg-[#F7F8FA] text-[#1F2937]">
        <PostHogProvider>{children}</PostHogProvider>
      </body>
    </html>
  );
}
