"use server";
import { AuthError } from "next-auth";
import { signIn } from "@/auth";
import { redirect } from "next/navigation";

export async function loginAction(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) redirect("/prihlaseni?chyba=udaje");
  try {
    await signIn("credentials", { email, password, redirectTo: "/garaz" });
  } catch (error) {
    if (error instanceof AuthError) redirect("/prihlaseni?chyba=prihlaseni");
    throw error;
  }
}
