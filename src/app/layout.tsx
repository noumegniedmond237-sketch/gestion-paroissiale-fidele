import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Fidélité - Gestion Paroissiale',
  description: "Application de gestion paroissiale : fidèles, groupes, offrandes et Sainte Cène.",
  icons: {
    icon: '/assets/favicon.jpg',
    apple: '/assets/favicon.jpg',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#3b6e36',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fr">
      <body className="min-h-screen bg-slate-50">
        {children}
      </body>
    </html>
  );
}
