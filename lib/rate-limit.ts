import { createHash } from "node:crypto";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";

/** Hash an application-level subject such as a normalized email address. */
export function rateLimitSubjectKey(subject: string) {
  return createHash("sha256").update(subject.trim().toLowerCase()).digest("hex");
}

/** Derive the client address only from headers set by the trusted reverse proxy. */
export async function requestAddressKey(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const address = forwarded ?? request.headers.get("x-real-ip") ?? "unknown";
  return rateLimitSubjectKey(address);
}

export async function enforceRateLimit(key: string, limit: number, windowMs: number) {
  const expiresAt = new Date(Date.now() + windowMs);
  const rows = await prisma.$queryRaw<{ count: number }[]>(Prisma.sql`
    INSERT INTO "RateLimitBucket" ("key", "count", "expiresAt")
    VALUES (${key}, 1, ${expiresAt})
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN "RateLimitBucket"."expiresAt" <= NOW()
        THEN 1 ELSE "RateLimitBucket"."count" + 1 END,
      "expiresAt" = CASE WHEN "RateLimitBucket"."expiresAt" <= NOW()
        THEN EXCLUDED."expiresAt" ELSE "RateLimitBucket"."expiresAt" END
    RETURNING "count"
  `);
  return (rows[0]?.count ?? limit + 1) <= limit;
}
