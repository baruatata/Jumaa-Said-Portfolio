import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Jumaa Said | Personal Portfolio",
  description:
    "Jumaa Said — Digital Creator, Web Developer and Founder of Lumbwa Digital.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="sw">
      <body>{children}</body>
    </html>
  );
}
