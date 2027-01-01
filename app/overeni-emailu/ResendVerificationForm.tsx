"use client";
import { useState } from "react";

export function ResendVerificationForm() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/auth/resend-verification", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email })
      });
      const data = await response.json();
      setMessage(data.message ?? "Pokud účet existuje, pošleme vám další instrukce.");
    } catch { setMessage("Požadavek se nepodařilo odeslat. Zkuste to později."); }
    finally { setBusy(false); }
  }
  return <form onSubmit={submit} className="mt-7 space-y-4">
    <label className="block text-sm text-zinc-300">E-mail
      <input required type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-white" />
    </label>
    {message && <p role="status" className="rounded-xl bg-white/5 p-3 text-sm text-zinc-200">{message}</p>}
    <button disabled={busy} className="w-full rounded-xl bg-yellow-400 px-5 py-3 font-bold text-black disabled:opacity-60">{busy ? "Odesílám…" : "Poslat ověřovací odkaz"}</button>
  </form>;
}
