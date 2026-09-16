import type { Metadata } from 'next';
import './globals.css';
import { ThemeProvider } from '@/components/providers/ThemeProvider';
import { NextAuthProvider } from '@/components/providers/NextAuthProvider';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import AmbientBackground from '@/components/home/AmbientBackground';
import AICopilot from '@/components/ai/AICopilot';
import { Toaster } from 'sonner';

export const metadata: Metadata = {
  title: 'SynapseTick — Platform Tiket Event Premium',
  description: 'Platform SaaS Ticketing Event Modern dengan Teknologi Cashless NFC/QR, Gate Access Control, dan Virtual Queue.',
  keywords: ['tiket event', 'ticketing', 'gate access', 'cashless', 'e-ticket', 'synapse tick'],
  authors: [{ name: 'Nesya Kirani Nurroffi' }],
  openGraph: {
    title: 'SynapseTick — Platform Tiket Event Premium',
    description: 'Beli tiket event favoritmu dengan mudah, aman, dan cashless.',
    type: 'website',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" suppressHydrationWarning>
      <head>
        {/* Performance: preconnect to critical origins */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://images.unsplash.com" />
        <link rel="dns-prefetch" href="http://localhost:3001" />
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
      <body className="font-sans antialiased min-h-screen noise-overlay">
        <NextAuthProvider>
          <ThemeProvider>
            {/* Global ambient orbs */}
            <AmbientBackground />

            <Navbar />
            <main className="relative z-10">
              {children}
            </main>
            <Footer />
            <AICopilot />

            <Toaster
              position="top-right"
              richColors
              closeButton
              toastOptions={{
                style: { fontFamily: 'Inter, sans-serif' },
                duration: 4000,
              }}
            />
          </ThemeProvider>
        </NextAuthProvider>
      </body>
    </html>
  );
}
