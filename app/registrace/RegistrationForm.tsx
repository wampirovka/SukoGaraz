"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export function RegistrationForm() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(formData: FormData) {
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: formData.get("name"), email: formData.get("email"), password: formData.get("password") })
      });
      const data = await response.json();
      if (!response.ok) { setError(data.error ?? "Registrace se nezdařila."); return; }
      router.push("/prihlaseni?overeni=odeslano");
    } catch { setError("Nepodařilo se spojit se serverem."); }
    finally { setBusy(false); }
  }
  return (
    <form action={submit} className="mt-7 space-y-4">
      <label className="block text-sm text-zinc-300">Jméno<input required minLength={2} maxLength={80} name="name" autoComplete="name" className="mt-2 w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-white outline-none focus:border-yellow-400" /></label>
      <label className="block text-sm text-zinc-300">E-mail<input required type="email" name="email" autoComplete="email" className="mt-2 w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-white outline-none focus:border-yellow-400" /></label>
      <label className="block text-sm text-zinc-300">Heslo<input required type="password" name="password" minLength={12} maxLength={72} autoComplete="new-password" className="mt-2 w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-white outline-none focus:border-yellow-400" /><span className="mt-1 block text-xs text-zinc-500">Alespoň 12 znaků.</span></label>
      {error && <p role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-200">{error}</p>}
      <button disabled={busy} className="w-full rounded-xl bg-yellow-400 px-5 py-3 font-bold text-black disabled:opacity-60">{busy ? "Vytvářím účet…" : "Vytvořit účet"}</button>
      <p className="text-center text-sm text-zinc-400">Máte účet? <Link href="/prihlaseni" className="font-semibold text-yellow-400">Přihlaste se</Link></p>
    </form>
  );
}
