import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { compare } from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { enforceRateLimit, rateLimitSubjectKey, requestAddressKey } from "@/lib/rate-limit";
import authConfig from "@/auth.config";

const credentialsSchema = z.object({
  email: z.string().email().max(254),
  password: z.string().min(1).max(72).refine(value => Buffer.byteLength(value, "utf8") <= 72)
});

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  adapter: PrismaAdapter(prisma),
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
        return { id: user.id, name: user.name, email: user.email, image: user.image };
      }
    })
  ],
  callbacks: {
    ...authConfig.callbacks,
    async jwt({ token, user }) {
      if (user?.id) token.userId = user.id;
      return token;
    },
    async session({ session, token }) {
      if (session.user && typeof token.userId === "string") session.user.id = token.userId;
      return session;
    }
  }
});
