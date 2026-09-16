import NextAuth, { NextAuthOptions } from 'next-auth';
import GoogleProvider from 'next-auth/providers/google';
import FacebookProvider from 'next-auth/providers/facebook';
import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

// =============================================
//  SYNAPSETICK — NEXTAUTH CONFIGURATION
//  Providers: Google, Facebook
// =============================================

const authOptions: NextAuthOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID || '',
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
      authorization: {
        params: {
          prompt: 'select_account',
          access_type: 'offline',
          response_type: 'code',
        },
      },
    }),
    FacebookProvider({
      clientId: process.env.FACEBOOK_CLIENT_ID || process.env.FACEBOOK_APP_ID || '',
      clientSecret: process.env.FACEBOOK_CLIENT_SECRET || process.env.FACEBOOK_APP_SECRET || '',
    }),
  ],

  pages: {
    signIn: '/login',
    error: '/login',
  },

  callbacks: {
    // After OAuth sign-in, sync user with SynapseTick backend DB
    async signIn({ user, account }) {
      if (account?.provider && user.email) {
        try {
          const res = await axios.post(
            `${API_URL}/auth/social-login`,
            {
              provider: account.provider,
              providerId: account.providerAccountId,
              email: user.email,
              nama: user.name || user.email?.split('@')[0],
              avatar: user.image,
            },
            { timeout: 5000 }
          );

          if (res.data?.success) {
            // Store backend auth data in the NextAuth user object
            (user as any).backendToken = res.data.data.token;
            (user as any).backendUser = res.data.data.user;
            (user as any).requiresNikCompletion = res.data.data.requiresNikCompletion || false;
            return true;
          }
          return true;
        } catch (error) {
          console.warn('[NextAuth] Backend social login sync error:', error);
          return true; // Don't block OAuth flow
        }
      }
      return true;
    },

    async jwt({ token, user, account }) {
      if (user && (user as any).backendToken) {
        token.backendToken = (user as any).backendToken;
        token.backendUser = (user as any).backendUser;
        token.requiresNikCompletion = (user as any).requiresNikCompletion;
      } else if (account?.provider && token.email && !token.backendToken) {
        try {
          const res = await axios.post(
            `${API_URL}/auth/social-login`,
            {
              provider: account.provider,
              providerId: account.providerAccountId,
              email: token.email,
              nama: token.name || token.email?.split('@')[0],
              avatar: (token as any).picture || null,
            },
            { timeout: 5000 }
          );
          if (res.data?.success) {
            token.backendToken = res.data.data.token;
            token.backendUser = res.data.data.user;
            token.requiresNikCompletion = res.data.data.requiresNikCompletion || false;
          }
        } catch (e) {
          console.warn('[NextAuth] JWT fallback sync error:', e);
        }
      }
      return token;
    },

    async session({ session, token }) {
      if (token.backendToken) {
        (session as any).backendToken = token.backendToken;
        (session as any).backendUser = token.backendUser;
        (session as any).requiresNikCompletion = token.requiresNikCompletion;
      }
      return session;
    },

    // After OAuth completes, redirect to our callback bridge page
    async redirect({ url, baseUrl }) {
      return `${baseUrl}/auth/callback`;
    },
  },

  session: {
    strategy: 'jwt',
    maxAge: 7 * 24 * 60 * 60, // 7 days
  },

  secret: process.env.NEXTAUTH_SECRET || 'synapsetick-nextauth-secret-key-2026-super-secure-key',
};

const handler = NextAuth(authOptions);
export { handler as GET, handler as POST };
