import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "NI CLAD Smart Quiz",
  description:
    "Adaptive CLAD exam prep built from the official sample exam PDF and diagram assets.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
