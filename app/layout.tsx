import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Zen Focus - Mindful Productivity & Pomodoro Timer",
  description: "A beautiful, zen-inspired productivity app with Pomodoro timer, task management, and ambient music. Stay focused and achieve your goals with mindful work sessions.",
  keywords: ["pomodoro timer", "productivity app", "focus timer", "task management", "zen productivity", "mindfulness", "time management"],
  authors: [{ name: "Zen Focus Team" }],
  creator: "Zen Focus",
  publisher: "Zen Focus",
  openGraph: {
    title: "Zen Focus - Mindful Productivity & Pomodoro Timer",
    description: "Stay focused and achieve your goals with our zen-inspired productivity app featuring Pomodoro timer, task management, and calming ambient music.",
    type: "website",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "Zen Focus - Mindful Productivity & Pomodoro Timer",
    description: "Stay focused and achieve your goals with our zen-inspired productivity app.",
  },
  viewport: {
    width: "device-width",
    initialScale: 1,
    maximumScale: 5,
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
