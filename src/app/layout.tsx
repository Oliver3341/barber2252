import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'BarberPass VIP | Lealtad Digital',
  description: 'Acumula sellos en cada corte y obtén cortes gratis.',
  manifest: '/manifest.json',
};

export const viewport: Viewport = {
  themeColor: '#09090b',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className="dark">
      <body className={`${inter.className} bg-zinc-950 text-zinc-100 antialiased min-h-screen selection:bg-amber-500 selection:text-zinc-950`}>
        <main className="max-w-md mx-auto min-h-screen flex flex-col relative">
          {children}
        </main>
      </body>
    </html>
  );
}
