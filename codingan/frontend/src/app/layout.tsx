import type { Metadata, Viewport } from 'next';
import { Toaster } from 'sonner';
import '@fontsource-variable/plus-jakarta-sans';
import '@fontsource-variable/bricolage-grotesque';
import './globals.css';
import { AuthProvider } from '@/lib/auth';
import { Header } from '@/components/layout/Header';

export const metadata: Metadata = {
  title: { default: 'SynapseTick: tiket konser dan festival', template: '%s | SynapseTick' },
  description: 'Beli tiket konser dan festival, masuk dengan QR, dan jajan tanpa uang tunai.',
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#07090f' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body className="min-h-screen">
        <AuthProvider>
          <Header />
          <main>{children}</main>
          <footer className="mt-16 border-t border-line">
            <p className="page !py-6 text-sm text-muted">SynapseTick. Satu akun untuk tiket, gerbang, dan jajan di venue.</p>
          </footer>
          <Toaster position="top-center" theme="dark" richColors />
        </AuthProvider>
      </body>
    </html>
  );
}
