import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { compare } from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { enforceRateLimit, rateLimitSubjectKey, requestAddressKey } from "@/lib/rate-limit";
import authConfig from "@/auth.config";
import { hasCurrentSessionVersion } from "@/lib/access-policy";

const credentialsSchema = z.object({
  email: z.string().email().max(254),
  password: z.string().min(1).max(72).refine(value => Buffer.byteLength(value, "utf8") <= 72)
});

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  session: { strategy: "jwt" },
  providers: [
    Credentials({
      name: "E-mail a heslo",
      credentials: {
        email: { label: "E-mail", type: "email" },
        password: { label: "Heslo", type: "password" }
      },
      async authorize(rawCredentials, request) {
        const parsed = credentialsSchema.safeParse(rawCredentials);
        if (!parsed.success) return null;

        const ipKey = await requestAddressKey(request);
        if (!(await enforceRateLimit(`login:ip:${ipKey}`, 20, 15 * 60_000))) return null;

        const email = parsed.data.email.trim().toLowerCase();
        const emailKey = rateLimitSubjectKey(email);
        if (!(await enforceRateLimit(`login:email:${emailKey}`, 20, 60 * 60_000))) return null;

        const user = await prisma.user.findUnique({ where: { email } });
        if (!user?.passwordHash || !user.emailVerified) return null;
        if (!(await compare(parsed.data.password, user.passwordHash))) return null;
        return {
          id: user.id,
          name: user.name,
          email: user.email,
          image: user.image,
          sessionVersion: user.sessionVersion
        };
      }
    })
  ],
  callbacks: {
    ...authConfig.callbacks,
    async jwt({ token, user }) {
      if (user?.id) {
        token.userId = user.id;
        token.sessionVersion = (user as typeof user & { sessionVersion?: number }).sessionVersion;
      }

      // Tokens issued before sessionVersion was introduced are invalidated too.
      if (typeof token.userId !== "string" || typeof token.sessionVersion !== "number") return null;
      const currentUser = await prisma.user.findUnique({
        where: { id: token.userId },
        select: { sessionVersion: true }
      });
      if (!currentUser || !hasCurrentSessionVersion(token.sessionVersion, currentUser.sessionVersion)) return null;
      return token;
    },
    async session({ session, token }) {
      if (session.user && typeof token.userId === "string") session.user.id = token.userId;
      return session;
    }
  }
});
