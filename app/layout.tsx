import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'PIXELVERSE — Every Adventure Tells a Story',
  description:
    'PIXELVERSE is a handcrafted HD-2D interactive portfolio world: a small archipelago above a sea of clouds, built as a playable indie RPG.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#1B1F3B',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
