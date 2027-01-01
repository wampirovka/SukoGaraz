"use client";
import { useState } from "react";
import Link from "next/link";

export function ResetPasswordForm({ token }: { token: string }) {
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setMessage("");
    try {
      const response = await fetch("/api/auth/reset-password", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password })
      });
      const data = await response.json();
      if (!response.ok) setError(data.error ?? "Heslo se nepodařilo změnit.");
      else setMessage(data.message);
    } catch { setError("Nepodařilo se spojit se serverem."); }
    finally { setBusy(false); }
  }
  return <form onSubmit={submit} className="mt-7 space-y-4">
    <label className="block text-sm text-zinc-300">Nové heslo
      <input required minLength={12} maxLength={72} type="password" autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-white" />
    </label>
    <p className="text-xs text-zinc-500">Alespoň 12 znaků.</p>
    {error && <p role="alert" className="rounded-xl bg-red-500/10 p-3 text-sm text-red-200">{error}</p>}
    {message && <p className="rounded-xl bg-green-500/10 p-3 text-sm text-green-200">{message} <Link href="/prihlaseni" className="underline">Přihlásit se</Link></p>}
    <button disabled={busy || !token} className="w-full rounded-xl bg-yellow-400 px-5 py-3 font-bold text-black disabled:opacity-60">{busy ? "Ukládám…" : "Nastavit nové heslo"}</button>
  </form>;
}
