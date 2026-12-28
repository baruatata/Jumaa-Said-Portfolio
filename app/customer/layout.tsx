import "./customer.css";
import type { Viewport } from "next";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export default function CustomerLayout({ children }: { children: React.ReactNode }) {
  return <div className="customer-zoom-lock">{children}</div>;
}
