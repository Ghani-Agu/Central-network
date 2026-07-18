import './globals.css';

export const metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://central-network.dz'),
  title: {
    default: 'Central Network — Sécurité · Réseaux · Affichage',
    template: '%s — Central Network',
  },
  description:
    "Central Network — Sécurité électronique & réseaux à Alger. Vidéosurveillance, alarme, contrôle d'accès, interphonie, affichage MAXHUB, réseau & stockage. Prix sur devis.",
  icons: { icon: '/favicon.svg' },
};

export const viewport = { themeColor: '#0E63E6' };

export default function RootLayout({ children }) {
  return (
    <html lang="fr" dir="ltr" data-theme="light" suppressHydrationWarning>
      <body data-cards="shadow" data-motion="on">{children}</body>
    </html>
  );
}
