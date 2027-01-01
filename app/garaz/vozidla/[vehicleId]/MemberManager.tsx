"use client";

import { useEffect, useState } from "react";

type Member = { id:string; invitedAt:string; acceptedAt:string|null; role:string; user:{id:string;name:string|null;email:string} };

export function MemberManager({ vehicleId }: { vehicleId:string }) {
  const [email,setEmail]=useState("");
  const [members,setMembers]=useState<Member[]>([]);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [message,setMessage]=useState("");

  async function load() {
    const r=await fetch(`/api/vehicles/${vehicleId}/members`,{cache:"no-store"});
    const d=await r.json();
    if(r.ok) setMembers(d.members);
    else setError(d.error??"Seznam mechaniků se nepodařilo načíst.");
  }
  useEffect(()=>{ void load().catch(()=>setError("Seznam mechaniků se nepodařilo načíst.")); },[vehicleId]);

  async function invite(event:React.FormEvent<HTMLFormElement>) {
    event.preventDefault();setBusy(true);setError("");setMessage("");
    try {
      const r=await fetch(`/api/vehicles/${vehicleId}/members`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email})});
      const d=await r.json();
      if(!r.ok){setError(d.error??"Pozvánku se nepodařilo odeslat.");return;}
      setEmail("");setMessage("Pozvánka byla vytvořena. Mechanik ji uvidí ve své garáži.");await load();
    } catch {setError("Pozvánku se nepodařilo odeslat.");}
    finally {setBusy(false);}
  }
  async function revoke(id:string) {
    if(!window.confirm("Odebrat tomuto uživateli přístup k vozidlu?")) return;
    setBusy(true);setError("");setMessage("");
    try {
      const r=await fetch(`/api/vehicles/${vehicleId}/members/${id}`,{method:"DELETE"});
      const d=await r.json();
      if(!r.ok){setError(d.error??"Přístup se nepodařilo odebrat.");return;}
      setMembers(current=>current.filter(m=>m.id!==id));
    } catch {setError("Přístup se nepodařilo odebrat.");}
    finally {setBusy(false);}
  }

  return <section className="mt-8 rounded-2xl border border-white/10 bg-garage-900 p-6">
    <h2 className="text-xl font-bold">Mechanici a sdílení</h2>
    <p className="mt-2 text-sm text-zinc-400">Pozvěte mechanika podle e-mailu, kterým se zaregistroval. Přístup získá až po přijetí pozvánky.</p>
    <form onSubmit={invite} className="mt-4 flex flex-col gap-3 sm:flex-row">
      <input type="email" required maxLength={254} value={email} onChange={e=>setEmail(e.target.value)} placeholder="mechanik@email.cz" className="field min-w-0 flex-1"/>
      <button disabled={busy} className="rounded-xl bg-yellow-400 px-5 py-3 font-bold text-black disabled:opacity-60">{busy?"Pracuji…":"Pozvat mechanika"}</button>
    </form>
    {error&&<p role="alert" className="mt-3 text-sm text-red-300">{error}</p>}
    {message&&<p role="status" className="mt-3 text-sm text-emerald-300">{message}</p>}
    <div className="mt-5 divide-y divide-white/10">
      {members.length===0?<p className="py-4 text-sm text-zinc-500">Zatím není přizván žádný mechanik.</p>:members.map(m=><div key={m.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><div><p className="font-medium">{m.user.name??m.user.email}</p><p className="text-sm text-zinc-500">{m.user.email} · {m.acceptedAt?"Přístup aktivní":"Čeká na přijetí"}</p></div><button type="button" disabled={busy} onClick={()=>revoke(m.id)} className="rounded-lg border border-red-500/30 px-3 py-2 text-xs text-red-300">Odebrat</button></div>)}
    </div>
  </section>;
}
