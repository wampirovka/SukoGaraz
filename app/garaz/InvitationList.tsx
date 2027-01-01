"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type Invitation = {
  id: string;
  invitedAt: string;
  vehicle: { id: string; make: string; model: string; year: number | null; registrationNumber: string | null; owner: { name: string | null; email: string } };
};

export function InvitationList() {
  const router = useRouter();
  const [items,setItems] = useState<Invitation[]>([]);
  const [loading,setLoading] = useState(true);
  const [busy,setBusy] = useState("");
  const [error,setError] = useState("");

  async function load() {
    try {
      const r=await fetch("/api/invitations",{cache:"no-store"});
      const d=await r.json();
      if(r.ok) setItems(d.invitations);
      else setError(d.error??"Pozvánky se nepodařilo načíst.");
    } catch { setError("Pozvánky se nepodařilo načíst."); }
    finally { setLoading(false); }
  }
  useEffect(()=>{ void load(); },[]);

  async function accept(id:string) {
    setBusy(id); setError("");
    try {
      const r=await fetch(`/api/invitations/${id}/accept`,{method:"POST"});
      const d=await r.json();
      if(!r.ok){setError(d.error??"Pozvánku se nepodařilo přijmout.");return;}
      setItems(current=>current.filter(item=>item.id!==id));
      router.refresh();
    } catch {setError("Pozvánku se nepodařilo přijmout.");}
    finally {setBusy("");}
  }

  if(loading) return <p className="mt-4 text-sm text-zinc-500">Načítám pozvánky…</p>;
  if(items.length===0 && !error) return null;
  return <section className="mt-8 rounded-2xl border border-yellow-400/20 bg-yellow-400/5 p-6">
    <h2 className="text-xl font-bold">Pozvánky od majitelů</h2>
    <p className="mt-1 text-sm text-zinc-400">Po přijetí se vozidlo objeví ve vaší garáži.</p>
    {error&&<p role="alert" className="mt-3 text-sm text-red-300">{error}</p>}
    <div className="mt-4 grid gap-3">
      {items.map(item=><div key={item.id} className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/10 bg-black/20 p-4">
        <div><p className="font-semibold">{item.vehicle.make} {item.vehicle.model}</p><p className="mt-1 text-sm text-zinc-400">{item.vehicle.year??"Rok neuveden"} · {item.vehicle.registrationNumber??"Bez RZ"} · majitel: {item.vehicle.owner.name??item.vehicle.owner.email}</p></div>
        <button disabled={busy===item.id} onClick={()=>accept(item.id)} className="rounded-lg bg-yellow-400 px-4 py-2 text-sm font-bold text-black disabled:opacity-60">{busy===item.id?"Přijímám…":"Přijmout pozvánku"}</button>
      </div>)}
    </div>
  </section>;
}
