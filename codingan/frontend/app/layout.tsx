import type { Metadata, Viewport } from 'next';
import './globals.css';
import { ThemeProvider, ThemedToaster } from '@/components/providers/ThemeProvider';
import { NextAuthProvider } from '@/components/providers/NextAuthProvider';
import Navbar from '@/components/layout/Navbar';
import ActivityIndicator from '@/components/ui/ActivityIndicator';
import Footer from '@/components/layout/Footer';
import AssistantChat from '@/components/ai/AssistantChat';
import { StaffPagesOnly, HiddenForStaff } from '@/components/layout/StaffGuard';

export const metadata: Metadata = {
  title: 'SynapseTick: tiket event, pilih kursimu',
  description: 'Beli tiket konser, festival, dan pertandingan. Pilih kursi di denah stadion 3D, bayar, lalu masuk gerbang dengan QR.',
  keywords: ['tiket event', 'ticketing', 'gate access', 'cashless', 'e-ticket', 'synapse tick'],
  authors: [{ name: 'SynapseTick' }],
  openGraph: {
    title: 'SynapseTick: tiket event, pilih kursimu',
    description: 'Pilih kursi di denah stadion 3D, bayar, dan masuk gerbang dengan QR.',
    type: 'website',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              window.addEventListener('error', function(e) {
                if (e.message && (e.message.indexOf('Loading chunk') !== -1 || e.message.indexOf('ChunkLoadError') !== -1)) {
                  console.warn('[SynapseTick] Chunk load timeout detected, auto-reloading...');
                  window.location.reload();
                }
              });
            `,
          }}
        />
      </head>
      <body className="font-sans antialiased min-h-screen">
        <NextAuthProvider>
          <ThemeProvider>
            <ActivityIndicator />
            <Navbar />
            <main className="relative z-10">
              <StaffPagesOnly>{children}</StaffPagesOnly>
            </main>
            <HiddenForStaff>
              <Footer />
              <AssistantChat />
            </HiddenForStaff>

            <ThemedToaster />
          </ThemeProvider>
        </NextAuthProvider>
      </body>
    </html>
  );
}
