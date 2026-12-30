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
  title: "Synaptron — IIIT Raichur's Builder Club",
  description:
    "Where curious students at IIIT Raichur build robots, share research, and make cool stuff together.",
};

export const viewport: Viewport = {
  themeColor: "#060711",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${spaceGrotesk.variable} dark`}
      style={{ colorScheme: "dark", backgroundColor: "#060711" }}
    >
      <body
        className="font-sans bg-[#060711] text-[#F4F6FC] antialiased"
        style={{ backgroundColor: "#060711" }}
      >
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
