import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { enforceRateLimit, requestAddressKey } from "@/lib/rate-limit";
import { createHash } from "node:crypto";
import { createSecurityToken } from "@/lib/security-tokens";
import { sendPasswordResetEmail } from "@/lib/mailer";

const schema = z.object({ email: z.string().trim().email().max(254) });
const genericMessage = "Pokud účet existuje a má ověřený e-mail, pošleme vám odkaz k obnově hesla.";

export async function POST(request: Request) {
  const ip = await requestAddressKey(request);
  if (!(await enforceRateLimit(`forgot:ip:${ip}`, 5, 15 * 60_000))) {
    return NextResponse.json({ message: genericMessage }, { status: 200 });
  }
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ message: genericMessage }); }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ message: genericMessage });
  const email = parsed.data.email.toLowerCase();
  const emailKey = createHash("sha256").update(email).digest("hex");
  if (!(await enforceRateLimit(`forgot:email:${emailKey}`, 3, 60 * 60_000))) {
    return NextResponse.json({ message: genericMessage }, { status: 200 });
  }

  try {
    const user = await prisma.user.findUnique({ where: { email }, select: { id: true, email: true, emailVerified: true } });
    if (user?.emailVerified) {
      const token = await createSecurityToken(user.id, "PASSWORD_RESET", 60 * 60_000);
      await sendPasswordResetEmail(user.email, token);
    }
  } catch (error) {
    // Keep the response identical for existing and unknown accounts.
    console.error("Password recovery processing failed", error);
  }
  return NextResponse.json({ message: genericMessage });
}
