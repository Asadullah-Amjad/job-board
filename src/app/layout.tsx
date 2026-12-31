import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import ToastProvider from "@/components/ui/ToastProvider";
import CvUploadProvider from "@/components/applications/CvUploadProvider";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: { default: "JobHive - Find Your Future", template: "%s | JobHive" },
  description: "Search thousands of jobs in Gulf Countries. Plumber, driver, security guard, teaching, healthcare and more.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body suppressHydrationWarning className={`${inter.variable} font-sans antialiased`}>
        <ToastProvider><CvUploadProvider>{children}</CvUploadProvider></ToastProvider>
      </body>
    </html>
  );
}
