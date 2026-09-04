import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: 'UMTRate - Faculty Ratings for UMT',
  description: 'Rate and review UMT professors securely.',
  keywords: 'UMT, professor rating, UMT reviews, university reviews, Lahore, Sialkot',
  icons: {
    icon: '/icon.png',
    shortcut: '/icon.png',
    apple: '/icon.png',
  },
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
