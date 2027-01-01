import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashSecurityToken } from "@/lib/security-tokens";

export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("token");
  if (!token || token.length > 200) return NextResponse.redirect(new URL("/prihlaseni?overeni=neplatne", request.url));
  const record = await prisma.securityToken.findUnique({ where: { tokenHash: hashSecurityToken(token) } });
  if (!record || record.purpose !== "EMAIL_VERIFICATION" || record.expiresAt <= new Date()) {
    return NextResponse.redirect(new URL("/prihlaseni?overeni=neplatne", request.url));
  }
  await prisma.$transaction([
    prisma.user.update({ where: { id: record.userId }, data: { emailVerified: new Date() } }),
    prisma.securityToken.delete({ where: { id: record.id } })
  ]);
  return NextResponse.redirect(new URL("/prihlaseni?overeno=ok", request.url));
}
