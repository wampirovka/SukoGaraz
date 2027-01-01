import type { NextAuthConfig } from "next-auth";

const authConfig = {
  secret: process.env.AUTH_SECRET,
  session: { strategy: "jwt" },
  pages: { signIn: "/prihlaseni" },
  providers: [],
  callbacks: {
    authorized({ auth, request }) {
      if (request.nextUrl.pathname.startsWith("/garaz")) return Boolean(auth?.user);
      return true;
    }
  }
} satisfies NextAuthConfig;

export default authConfig;
