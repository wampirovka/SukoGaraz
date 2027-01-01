import { createHash, randomBytes } from "node:crypto";
import type { SecurityTokenPurpose } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";

export function hashSecurityToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function createSecurityToken(userId: string, purpose: SecurityTokenPurpose, lifetimeMs: number) {
  const token = randomBytes(32).toString("base64url");
  await prisma.$transaction([
    prisma.securityToken.deleteMany({ where: { userId, purpose } }),
    prisma.securityToken.create({
      data: { userId, purpose, tokenHash: hashSecurityToken(token), expiresAt: new Date(Date.now() + lifetimeMs) }
    })
  ]);
  return token;
}
