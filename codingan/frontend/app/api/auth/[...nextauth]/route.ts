import NextAuth, { NextAuthOptions } from 'next-auth';
import GoogleProvider from 'next-auth/providers/google';
import FacebookProvider from 'next-auth/providers/facebook';
import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

// =============================================
//  SYNAPSETICK — NEXTAUTH CONFIGURATION
//  Providers: Google, Facebook
// =============================================

// Penyedia hanya dipasang kalau kuncinya sudah diisi di .env.local.
const terisi = (nilai?: string): nilai is string => !!nilai && !/your[-_]/i.test(nilai);

const providers: NextAuthOptions['providers'] = [];

if (terisi(process.env.GOOGLE_CLIENT_ID) && terisi(process.env.GOOGLE_CLIENT_SECRET)) {
  providers.push(GoogleProvider({
    clientId: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    authorization: { params: { prompt: 'select_account' } },
  }));
}

const facebookId = process.env.FACEBOOK_CLIENT_ID || process.env.FACEBOOK_APP_ID;
const facebookSecret = process.env.FACEBOOK_CLIENT_SECRET || process.env.FACEBOOK_APP_SECRET;
if (terisi(facebookId) && terisi(facebookSecret)) {
  providers.push(FacebookProvider({ clientId: facebookId, clientSecret: facebookSecret }));
}

const authOptions: NextAuthOptions = {
  providers,

  pages: {
    signIn: '/login',
    error: '/login',
  },

  callbacks: {
    // Token dari Google/Facebook diserahkan ke backend untuk diperiksa di sana.
    async jwt({ token, account }) {
      if (!account) return token;
      delete token.socialError;
      try {
        const res = await axios.post(
          `${API_URL}/auth/social-login`,
          {
            provider: account.provider,
            token: account.provider === 'google' ? account.id_token : account.access_token,
          },
          { timeout: 20000 }
        );
        const data = res.data.data;
        token.backendToken = data.token;
        token.backendUser = data.user;
        token.requiresNikCompletion = data.requiresNikCompletion;
        token.organizerKycStatus = data.organizerKycStatus;
      } catch (error: any) {
        delete token.backendToken;
        delete token.backendUser;
        token.socialError = error.response?.data?.message || 'Server SynapseTick tidak bisa dihubungi.';
      }
      return token;
    },

    async session({ session, token }) {
      const s = session as any;
      s.backendToken = token.backendToken;
      s.backendUser = token.backendUser;
      s.requiresNikCompletion = token.requiresNikCompletion;
      s.organizerKycStatus = token.organizerKycStatus;
      s.socialError = token.socialError;
      return session;
    },

    async redirect({ url, baseUrl }) {
      if (url.startsWith('/')) return `${baseUrl}${url}`;
      return url.startsWith(baseUrl) ? url : `${baseUrl}/auth/callback`;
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
