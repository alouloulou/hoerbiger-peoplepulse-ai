import type { Metadata } from "next";
import { PostHogProvider } from "@/components/PostHogProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: "PeoplePulse AI — Global P&C Innovation Hub (HOERBIGER Illustrative MVP)",
  description:
    "Illustrative People & Culture AI Prototype for HOERBIGER Global Compression: Global Onboarding Copilot & Policy RAG, Performance Review & SMART Goals Assistant, and Global Headcount Analytics.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">
        <PostHogProvider>{children}</PostHogProvider>
      </body>
    </html>
  );
}
