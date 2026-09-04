import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "UniTeacherRate – UMT Edition | Rate Your Professors",
  description:
    "The official professor rating platform for University of Management and Technology (UMT) students. Search, review, and rate professors from Lahore and Sialkot campuses.",
  keywords: "UMT, professor rating, UMT reviews, university reviews, Lahore, Sialkot",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body className="antialiased min-h-screen">
        {children}
      </body>
    </html>
  );
}
