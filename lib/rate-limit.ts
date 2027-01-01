import { createHash } from "node:crypto";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export async function requestAddressKey(request: Request) {
  const subject = request.headers.get("x-rate-limit-subject");
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const address = subject ?? forwarded ?? request.headers.get("x-real-ip") ?? "unknown";
  return createHash("sha256").update(address.toLowerCase()).digest("hex");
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
