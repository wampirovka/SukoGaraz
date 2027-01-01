"use client";

import { useEffect, useMemo, useState } from "react";

type Expense = { id:string; occurredAt:string; category:string; title:string; amount:string|number; notes:string|null };
const categories:Record<string,string> = {
  INSURANCE:"Pojištění", MOT:"STK", EMISSIONS:"Emise", TIRES:"Pneumatiky",
  WASH:"Mytí", HIGHWAY_VIGNETTE:"Dálniční známka", PARKING:"Parkování",
  TOLL:"Mýtné", CLEANING:"Čištění", OTHER:"Ostatní"
};
const money=(n:number)=>n.toLocaleString("cs-CZ",{style:"currency",currency:"CZK"});

export function ExpenseManager({vehicleId}:{vehicleId:string}) {
  const [items,setItems]=useState<Expense[]>([]);
  const [loading,setLoading]=useState(true);
  const [open,setOpen]=useState(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [date,setDate]=useState(new Date().toISOString().slice(0,10));
  const [category,setCategory]=useState("INSURANCE");
  const [title,setTitle]=useState("");
  const [amount,setAmount]=useState("");
  const [notes,setNotes]=useState("");
  async function load() {
    const response=await fetch(`/api/vehicles/${vehicleId}/expenses`,{cache:"no-store"});
    const data=await response.json();
    if(!response.ok) throw new Error(data.error??"Náklady se nepodařilo načíst.");
    setItems(data.expenses);
  }
  useEffect(()=>{void load().catch(e=>setError(e.message)).finally(()=>setLoading(false));},[vehicleId]);
  const total=useMemo(()=>items.reduce((sum,item)=>sum+Number(item.amount),0),[items]);
  async function submit(event:React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const response=await fetch(`/api/vehicles/${vehicleId}/expenses`,{
        method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({occurredAt:new Date(date+"T12:00:00").toISOString(),category,title,amount:Number(amount),notes:notes||null})
      });
      const data=await response.json();
      if(!response.ok) throw new Error(data.error??"Náklad se nepodařilo uložit.");
      setTitle("");setAmount("");setNotes("");setOpen(false);await load();
    } catch(e) { setError(e instanceof Error?e.message:"Náklad se nepodařilo uložit."); }
    finally { setBusy(false); }
  }
  return <section className="mt-8 rounded-2xl border border-white/10 bg-garage-900 p-6">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h2 className="text-xl font-bold">Ostatní náklady</h2><p className="mt-1 text-sm text-zinc-400">Pojištění, STK, emise, pneumatiky a další provozní výdaje.</p></div>
      <button type="button" onClick={()=>setOpen(v=>!v)} className="rounded-xl bg-yellow-400 px-4 py-2 text-sm font-bold text-black">{open?"Zavřít":"Přidat náklad"}</button>
    </div>
    {error&&<p role="alert" className="mt-3 text-sm text-red-300">{error}</p>}
    {open&&<form onSubmit={submit} className="mt-5 grid gap-3 rounded-xl border border-white/10 p-4 sm:grid-cols-2">
      <label className="text-sm text-zinc-300">Datum *<input required type="date" value={date} onChange={e=>setDate(e.target.value)} className="field mt-2"/></label>
      <label className="text-sm text-zinc-300">Kategorie<select value={category} onChange={e=>setCategory(e.target.value)} className="field mt-2">{Object.entries(categories).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
      <label className="text-sm text-zinc-300 sm:col-span-2">Název / popis *<input required maxLength={160} value={title} onChange={e=>setTitle(e.target.value)} placeholder="Např. povinné ručení 2027" className="field mt-2"/></label>
      <label className="text-sm text-zinc-300">Částka (Kč) *<input required type="number" min="0" step="0.01" value={amount} onChange={e=>setAmount(e.target.value)} className="field mt-2"/></label>
      <label className="text-sm text-zinc-300 sm:col-span-2">Poznámka<textarea rows={2} maxLength={5000} value={notes} onChange={e=>setNotes(e.target.value)} className="field mt-2"/></label>
      <button disabled={busy} className="rounded-xl bg-yellow-400 px-5 py-3 font-bold text-black disabled:opacity-60 sm:col-span-2">{busy?"Ukládám…":"Uložit náklad"}</button>
    </form>}
    <div className="mt-5 flex items-center justify-between rounded-xl bg-black/20 p-4"><span className="text-sm text-zinc-400">Evidované ostatní náklady</span><strong className="text-xl">{money(total)}</strong></div>
    {loading?<p className="mt-4 text-sm text-zinc-500">Načítám…</p>:items.length===0?<p className="mt-4 rounded-xl border border-dashed border-white/10 p-5 text-sm text-zinc-500">Zatím nejsou evidovány žádné další náklady.</p>:<div className="mt-4 space-y-2">{items.map(item=><article key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 p-4"><div><p className="font-medium">{item.title}</p><p className="mt-1 text-xs text-zinc-500">{categories[item.category]??item.category} · {new Date(item.occurredAt).toLocaleDateString("cs-CZ")}</p>{item.notes&&<p className="mt-1 text-sm text-zinc-400">{item.notes}</p>}</div><strong>{money(Number(item.amount))}</strong></article>)}</div>}
  </section>;
}
