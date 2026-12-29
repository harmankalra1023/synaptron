import type { Metadata, Viewport } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import { AuthProvider } from "@/components/providers/AuthProvider";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Synaptron — IIIT Raichur | Robotics · Research · Innovation",
  description:
    "Synaptron is the technical club of IIIT Raichur for innovation, robotics, research, and hackathons. Together, Let's Build Bigger!",
  keywords: ["Synaptron", "IIIT Raichur", "Robotics", "Research", "Innovation", "Hackathons"],
};

export const viewport: Viewport = {
  themeColor: "#040316",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${spaceGrotesk.variable} dark`}>
      <body className="font-sans bg-navy-950 text-ink-primary antialiased">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
