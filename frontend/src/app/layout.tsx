import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Digital Executive Lodge | Babati, Manyara",
  description: "Explore Digital Executive Lodge in Babati, Manyara, view photos, and enquire about guest rooms for your stay.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
