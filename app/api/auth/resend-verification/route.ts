import { NextResponse } from "next/server";
import { z } from "zod";
import { createHash } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { enforceRateLimit, requestAddressKey } from "@/lib/rate-limit";
import { createSecurityToken } from "@/lib/security-tokens";
import { sendVerificationEmail } from "@/lib/mailer";

const schema = z.object({ email: z.string().trim().email().max(254) });
const message = "Pokud účet existuje a ještě není ověřený, pošleme nový ověřovací odkaz.";

export async function POST(request: Request) {
  const ip = await requestAddressKey(request);
  if (!(await enforceRateLimit(`verify-resend:ip:${ip}`, 5, 15 * 60_000))) {
    return NextResponse.json({ message }, { status: 200 });
  }
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ message }); }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ message });
  const email = parsed.data.email.toLowerCase();
  const emailKey = createHash("sha256").update(email).digest("hex");
  if (!(await enforceRateLimit(`verify-resend:email:${emailKey}`, 3, 60 * 60_000))) {
    return NextResponse.json({ message }, { status: 200 });
  }

  try {
    const user = await prisma.user.findUnique({ where: { email }, select: { id: true, email: true, emailVerified: true } });
    if (user && !user.emailVerified) {
      const token = await createSecurityToken(user.id, "EMAIL_VERIFICATION", 24 * 60 * 60_000);
      await sendVerificationEmail(user.email, token);
    }
  } catch (error) {
    // Do not reveal account existence or mail-provider configuration.
    console.error("Verification resend processing failed", error);
  }
  return NextResponse.json({ message });
}
