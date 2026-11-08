import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Sanitiser — A little less sensitive.',
  description: 'An interactive document sanitisation workflow prototype.',
};

export const viewport: Viewport = {
  themeColor: '#fbfaf7',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-ui-theme="light">
      <body>{children}</body>
    </html>
  );
}
