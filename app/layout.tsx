import type {Metadata} from "next";
import "./globals.css";
import CustomerSessionGuard from "./CustomerSessionGuard";

export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  metadataBase: new URL("https://jumaasaidi.vercel.app"),
  title: {
    default: "Lumbwa Digital | Tovuti, Mifumo ya Kidijitali na AI Automation",
    template: "%s | Lumbwa Digital",
  },
  description:
    "Lumbwa Digital hutengeneza tovuti za kisasa, mifumo ya biashara, AI Automation na chatbot zinazosaidia biashara kukua. Wasiliana nasi Tanzania.",
  alternates: {
    canonical: "/",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
    },
  },
  openGraph: {
    type: "website",
    locale: "sw_TZ",
    siteName: "Lumbwa Digital",
    url: "/",
    title: "Lumbwa Digital | Tovuti, Mifumo ya Kidijitali na AI Automation",
    description:
      "Tovuti za kisasa, mifumo ya biashara na AI Automation kwa biashara zinazotaka kukua.",
    images: [
      {
        url: "/jumaa-said-hero.jpg",
        alt: "Lumbwa Digital — suluhisho za kidijitali",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Lumbwa Digital | Tovuti na AI Automation",
    description: "Tovuti za kisasa, mifumo ya biashara na AI Automation.",
    images: ["/jumaa-said-hero.jpg"],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="sw">
      <body>
        <CustomerSessionGuard />
        {children}
      </body>
    </html>
  );
}
