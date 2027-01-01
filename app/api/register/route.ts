import { NextResponse } from "next/server";
import { hash } from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { enforceRateLimit, rateLimitSubjectKey, requestAddressKey } from "@/lib/rate-limit";
import { createSecurityToken } from "@/lib/security-tokens";
import { sendVerificationEmail } from "@/lib/mailer";

const registrationSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(254),
  password: z.string().min(12).max(72).refine(value => Buffer.byteLength(value, "utf8") <= 72, "Heslo je příliš dlouhé.")
});

export async function POST(request: Request) {
  const ipKey = await requestAddressKey(request);
  if (!(await enforceRateLimit(`register:ip:${ipKey}`, 5, 15 * 60_000))) {
    return NextResponse.json({ error: "Příliš mnoho pokusů. Zkuste to později." }, { status: 429 });
  }
  let body: unknown;
  try { body = await request.json(); }
  catch { return NextResponse.json({ error: "Neplatný požadavek." }, { status: 400 }); }

  const parsed = registrationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Zkontrolujte jméno, e-mail a heslo (alespoň 12 znaků; nejvýše 72 bajtů)." }, { status: 400 });
  }

  const email = parsed.data.email.toLowerCase();
  const emailKey = rateLimitSubjectKey(email);
  if (!(await enforceRateLimit(`register:email:${emailKey}`, 3, 60 * 60_000))) {
    return NextResponse.json({ error: "Příliš mnoho pokusů. Zkuste to později." }, { status: 429 });
  }

  try {
    const passwordHash = await hash(parsed.data.password, 12);
    const user = await prisma.user.create({
      data: { name: parsed.data.name, email, passwordHash },
      select: { id: true, email: true }
    });
    try {
      const token = await createSecurityToken(user.id, "EMAIL_VERIFICATION", 24 * 60 * 60_000);
      await sendVerificationEmail(user.email, token);
    } catch (mailError) {
      // The account exists; do not report registration as failed or expose SMTP details.
      console.error("Verification email delivery failed after registration", mailError);
      return NextResponse.json({
        message: "Účet byl vytvořen, ale ověřovací e-mail se nepodařilo odeslat. Použijte možnost znovu poslat ověřovací odkaz."
      }, { status: 201 });
    }
    return NextResponse.json({ message: "Účet byl vytvořen. Ověřte e-mail pomocí odkazu, který jsme vám poslali." }, { status: 201 });
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") {
      return NextResponse.json({ error: "Účet s tímto e-mailem již existuje." }, { status: 409 });
    }
    console.error("Registration failed", error);
    return NextResponse.json({ error: "Registraci se nepodařilo dokončit." }, { status: 500 });
  }
}
