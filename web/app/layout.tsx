import type { Metadata } from 'next';
import { Kalam } from 'next/font/google';
import './globals.css';

const kalam = Kalam({
  weight: ['400', '700'],
  subsets: ['latin'],
  variable: '--font-kalam',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'SyncCanvas — Collaborative Whiteboard',
  description:
    'A real-time collaborative whiteboard. Draw, sketch, and brainstorm together — from anywhere, on any device.',
  keywords: ['whiteboard', 'collaborative', 'real-time', 'drawing', 'sketch'],
  openGraph: {
    title: 'SyncCanvas',
    description: 'Real-time collaborative whiteboard',
    type: 'website',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={kalam.variable}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
      </head>
      <body className="antialiased">{children}</body>
    </html>
  );
}
