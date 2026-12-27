import type { Metadata } from "next";
import { Inter_Tight } from "next/font/google";
import "./globals.css";
import { AccountWatcher } from "./login/account-watcher";
import { MotionSettings } from "./motion";

const interTight = Inter_Tight({
  variable: "--font-inter-tight",
  subsets: ["latin"],
  preload: false,
});

export const metadata: Metadata = {
  title: "Tap Raid",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${interTight.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <AccountWatcher />
        <MotionSettings>{children}</MotionSettings>
      </body>
    </html>
  );
}
