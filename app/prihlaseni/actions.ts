"use server";
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { enforceRateLimit } from "@/lib/rate-limit";
import { AuthError } from "next-auth";
import { signIn } from "@/auth";
import { redirect } from "next/navigation";

export async function loginAction(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) redirect("/prihlaseni?chyba=udaje");
  const requestHeaders = await headers();
  const ip = requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim() ?? requestHeaders.get("x-real-ip") ?? "unknown";
  const ipKey = createHash("sha256").update(ip).digest("hex");
  const emailKey = createHash("sha256").update(email).digest("hex");
  const ipAllowed = await enforceRateLimit(`login:ip:${ipKey}`, 20, 15 * 60_000);
  const emailAllowed = await enforceRateLimit(`login:email:${emailKey}`, 10, 15 * 60_000);
  if (!ipAllowed || !emailAllowed) redirect("/prihlaseni?chyba=limit");
  try {
    await signIn("credentials", { email, password, redirectTo: "/garaz" });
  } catch (error) {
    if (error instanceof AuthError) redirect("/prihlaseni?chyba=prihlaseni");
    throw error;
  }
}
