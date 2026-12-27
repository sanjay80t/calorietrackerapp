import type { Metadata } from "next";
import { Montserrat, Open_Sans } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

// Downloaded at build time and served by the app itself.
const montserrat = Montserrat({ subsets: ["latin"], variable: "--font-montserrat" });
const openSans = Open_Sans({ subsets: ["latin"], variable: "--font-open-sans" });

export const metadata: Metadata = {
  title: "Caloried by Clouducate",
  description: "Your AI-powered calorie tracker from Clouducate.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${montserrat.variable} ${openSans.variable}`}>
      <body className="min-h-screen bg-white font-sans text-stone-900 antialiased">{children}</body>
    </html>
  );
}
