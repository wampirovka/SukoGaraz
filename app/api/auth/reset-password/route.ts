import { NextResponse } from "next/server";
import { hash } from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hashSecurityToken } from "@/lib/security-tokens";
import { enforceRateLimit, requestAddressKey } from "@/lib/rate-limit";

const schema = z.object({ token: z.string().min(20).max(200), password: z.string().min(12).max(72) });

export async function POST(request: Request) {
  const ip = await requestAddressKey(request);
  if (!(await enforceRateLimit(`reset:ip:${ip}`, 10, 15 * 60_000))) {
    return NextResponse.json({ error: "Příliš mnoho pokusů. Zkuste to později." }, { status: 429 });
  }
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Neplatný požadavek." }, { status: 400 }); }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Odkaz je neplatný nebo heslo nesplňuje požadavky." }, { status: 400 });
  const record = await prisma.securityToken.findUnique({ where: { tokenHash: hashSecurityToken(parsed.data.token) } });
  if (!record || record.purpose !== "PASSWORD_RESET" || record.expiresAt <= new Date()) {
    return NextResponse.json({ error: "Odkaz je neplatný nebo vypršel." }, { status: 400 });
  }
  const passwordHash = await hash(parsed.data.password, 12);
  await prisma.$transaction([
    prisma.user.update({ where: { id: record.userId }, data: { passwordHash } }),
    prisma.securityToken.deleteMany({ where: { userId: record.userId, purpose: "PASSWORD_RESET" } })
  ]);
  return NextResponse.json({ message: "Heslo bylo změněno. Nyní se můžete přihlásit." });
}
