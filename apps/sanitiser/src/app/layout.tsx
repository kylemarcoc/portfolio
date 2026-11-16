import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Sanitiser — A little less sensitive.',
  description: 'Review and sanitise PDF documents in a temporary private session.',
};

export const viewport: Viewport = {
  themeColor: '#f6f8f7',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-ui-theme="light">
      <body>{children}</body>
    </html>
  );
}
