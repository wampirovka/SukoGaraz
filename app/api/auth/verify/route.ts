import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashSecurityToken } from "@/lib/security-tokens";

export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("token");
  const invalidUrl = new URL("/prihlaseni?overeni=neplatne", request.url);
  if (!token || token.length > 200) return NextResponse.redirect(invalidUrl);

  const tokenHash = hashSecurityToken(token);
  const record = await prisma.securityToken.findUnique({ where: { tokenHash } });
  if (!record || record.purpose !== "EMAIL_VERIFICATION" || record.expiresAt <= new Date()) {
    return NextResponse.redirect(invalidUrl);
  }

  // Consume the one-time token atomically. Concurrent requests cannot both verify it.
  const consumed = await prisma.$transaction(async tx => {
    const result = await tx.securityToken.deleteMany({
      where: {
        id: record.id,
        tokenHash,
        purpose: "EMAIL_VERIFICATION",
        expiresAt: { gt: new Date() }
      }
    });
    if (result.count !== 1) return false;
    await tx.user.update({
      where: { id: record.userId },
      data: { emailVerified: new Date() }
    });
    return true;
  });

  if (!consumed) return NextResponse.redirect(invalidUrl);
  return NextResponse.redirect(new URL("/prihlaseni?overeno=ok", request.url));
}
