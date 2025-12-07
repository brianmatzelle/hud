import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "HUD Vision | AI-Powered Object Detection",
  description: "Real-time object detection and AI context through your camera",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}

