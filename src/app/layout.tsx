import './globals.css';
import { ThemeProvider } from '../lib/ThemeContext';

export const metadata = {
  title: 'Fidélité - Gestion Paroissiale',
  description: 'Application de gestion paroissiale',
};

// Script inline exécuté AVANT le premier rendu pour éviter tout flash de thème.
// Détermine le thème initial : préférence stockée > nuit (19h-7h) > préférence système.
const themeInitScript = `
  (function() {
    try {
      var stored = localStorage.getItem('fidelite_theme_preference');
      var hour = new Date().getHours();
      var isNight = hour >= 19 || hour < 7;
      var theme;
      if (stored === 'light' || stored === 'dark') {
        theme = stored;
      } else if (isNight) {
        theme = 'dark';
      } else {
        theme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
      }
      if (theme === 'dark') document.documentElement.classList.add('dark');
      document.documentElement.style.colorScheme = theme;
    } catch (e) {}
  })();
`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                window.addEventListener('error', function(event) {
                  if (event && event.message && (event.message.indexOf('fetch') !== -1 || event.message.indexOf('getter') !== -1)) {
                    if (event.preventDefault) event.preventDefault();
                    if (event.stopImmediatePropagation) event.stopImmediatePropagation();
                  }
                });
              })();
            `
          }}
        />
      </head>
      <body className="min-h-screen bg-slate-50 dark:bg-slate-950" suppressHydrationWarning>
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
