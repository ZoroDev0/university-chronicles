import type { Metadata } from 'next';
import './globals.css';
import { FurniRouteProvider } from '../context/FurniRouteContext';
import { AuthProvider } from '../lib/auth/session';

export const metadata: Metadata = {
  title: 'FurniRoute — Smarter Furniture Deliveries. One Route, Multiple Orders.',
  description:
    'Shared delivery pool for independent furniture retailers. Pool nearby orders into scheduled 14-ft routes to reduce delivery costs to ₹400/order.',
  keywords: ['furniture delivery', 'logistics pooling', 'shared delivery', 'retail logistics', 'Navi Mumbai logistics'],
  icons: {
    icon: '/favicon.ico',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Space+Grotesk:wght@500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-[#FAF9F5] text-[#12151A] antialiased min-h-screen selection:bg-[#0E0F18] selection:text-white">
        <AuthProvider>
          <FurniRouteProvider>
            {children}
          </FurniRouteProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
