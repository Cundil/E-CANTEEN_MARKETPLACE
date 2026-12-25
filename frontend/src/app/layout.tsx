import type { Metadata, Viewport } from 'next';
import { Inter, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-inter',
  display: 'swap',
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['700', '800'],
  variable: '--font-jakarta',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'QuickByte E-Canteen — Kantin Digital SMK Rajapolah',
  description:
    'Pesan makanan kantin SMK Rajapolah tanpa antre dan tanpa login. Multi-lapak, pembayaran QRIS Midtrans langsung ke penjual, notifikasi WhatsApp otomatis.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#C8232C',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={`${inter.variable} ${plusJakartaSans.variable}`}>
      <body className="min-h-screen bg-secondary font-sans text-ink-900 antialiased selection:bg-primary-100 selection:text-primary-800">
        {children}
      </body>
    </html>
  );
}
