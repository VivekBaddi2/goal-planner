import NextAuth from 'next-auth';
import Google from 'next-auth/providers/google';

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [Google],
  pages: { signIn: '/signin' },
  trustHost: true,
  callbacks: {
    signIn: ({ profile }) => Boolean(profile?.email && profile.email_verified),
  },
});
