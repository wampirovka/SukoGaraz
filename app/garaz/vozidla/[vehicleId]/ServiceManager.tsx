"use client";

import { useEffect, useState } from "react";

type Line = { type:"PART"|"MATERIAL"|"LABOR"|"OTHER"; name:string; quantity:number; unit:string; unitPrice:number };
type RecordItem = { id:string; title:string; complaint:string|null; workPerformed:string|null; status:string; odometerKm:number|null; createdAt:string; authorId:string; lines:{id:string;type:string;name:string;totalPrice:string|number}[] };
const statuses:Record<string,string>={NEW:"Nový",DIAGNOSIS:"Diagnostika",WAITING:"Čeká na opravu",IN_PROGRESS:"V opravě",COMPLETED:"Dokončeno",CANCELLED:"Zrušeno"};
const types:Record<string,string>={PART:"Náhradní díl",MATERIAL:"Materiál",LABOR:"Práce",OTHER:"Ostatní"};
const money=(n:string|number)=>Number(n).toLocaleString("cs-CZ",{style:"currency",currency:"CZK"});

export function ServiceManager({vehicleId,canCreate}:{vehicleId:string;canCreate:boolean}) {
  const [records,setRecords]=useState<RecordItem[]>([]);
  const [loading,setLoading]=useState(true);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [title,setTitle]=useState("");
  const [complaint,setComplaint]=useState("");
  const [work,setWork]=useState("");
  const [status,setStatus]=useState("NEW");
  const [odometer,setOdometer]=useState("");
  const [lines,setLines]=useState<Line[]>([]);
  const [form,setForm]=useState(false);

  async function load(){const r=await fetch(`/api/vehicles/${vehicleId}/services`,{cache:"no-store"});const d=await r.json();if(!r.ok)throw new Error(d.error??"Načtení historie selhalo.");setRecords(d.records);}
  useEffect(()=>{void load().catch(e=>setError(e.message)).finally(()=>setLoading(false));},[vehicleId]);
  function updateLine(i:number,key:keyof Line,value:string){setLines(a=>a.map((x,n)=>n===i?{...x,[key]:key==="quantity"||key==="unitPrice"?Number(value):value}:x));}
  async function submit(e:React.FormEvent<HTMLFormElement>){
    e.preventDefault();setBusy(true);setError("");
    try{
      const r=await fetch(`/api/vehicles/${vehicleId}/services`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({title,complaint:complaint||null,workPerformed:work||null,status,odometerKm:odometer?Number(odometer):null,lines})});
      const d=await r.json();if(!r.ok){setError(d.error??"Uložení selhalo.");return;}
      setTitle("");setComplaint("");setWork("");setStatus("NEW");setOdometer("");setLines([]);setForm(false);await load();
    }catch(e){setError(e instanceof Error?e.message:"Uložení selhalo.");}finally{setBusy(false);}
  }
  return <section className="mt-8 rounded-2xl border border-white/10 bg-garage-900 p-6">
    <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-xl font-bold">Servis a opravy</h2><p className="mt-1 text-sm text-zinc-400">Servisní historie a položkové náklady.</p></div>{canCreate&&<button type="button" onClick={()=>setForm(v=>!v)} className="rounded-xl bg-yellow-400 px-4 py-2 text-sm font-bold text-black">{form?"Zavřít":"Přidat záznam"}</button>}</div>
    {error&&<p role="alert" className="mt-3 text-sm text-red-300">{error}</p>}
    {form&&<form onSubmit={submit} className="mt-5 grid gap-3 rounded-xl border border-white/10 p-4">
      <label className="text-sm text-zinc-300">Název úkonu *<input required maxLength={160} value={title} onChange={e=>setTitle(e.target.value)} className="field mt-2" placeholder="Výměna oleje a filtrů"/></label>
      <label className="text-sm text-zinc-300">Popis závady<textarea value={complaint} onChange={e=>setComplaint(e.target.value)} rows={2} className="field mt-2"/></label>
      <label className="text-sm text-zinc-300">Provedené práce<textarea value={work} onChange={e=>setWork(e.target.value)} rows={2} className="field mt-2"/></label>
      <div className="grid gap-3 sm:grid-cols-2"><label className="text-sm text-zinc-300">Stav<select value={status} onChange={e=>setStatus(e.target.value)} className="field mt-2">{Object.entries(statuses).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label><label className="text-sm text-zinc-300">Tachometr (km)<input type="number" min="0" value={odometer} onChange={e=>setOdometer(e.target.value)} className="field mt-2"/></label></div>
      <div className="flex items-center justify-between"><strong className="text-sm">Položky</strong><button type="button" onClick={()=>setLines(a=>[...a,{type:"PART",name:"",quantity:1,unit:"ks",unitPrice:0}])} className="text-sm text-yellow-400">+ Přidat položku</button></div>
      {lines.map((line,i)=><div key={i} className="grid gap-2 rounded-lg border border-white/10 p-3 sm:grid-cols-2">
        <select value={line.type} onChange={e=>updateLine(i,"type",e.target.value)} className="field">{Object.entries(types).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select>
        <input required value={line.name} onChange={e=>updateLine(i,"name",e.target.value)} placeholder="Název položky" className="field"/>
        <input type="number" min="0.001" step="0.001" value={line.quantity} onChange={e=>updateLine(i,"quantity",e.target.value)} className="field" aria-label="Množství"/>
        <div className="flex gap-2"><input type="number" min="0" step="0.01" value={line.unitPrice} onChange={e=>updateLine(i,"unitPrice",e.target.value)} className="field min-w-0 flex-1" aria-label="Cena za jednotku"/><button type="button" onClick={()=>setLines(a=>a.filter((_,n)=>n!==i))} className="px-2 text-red-300">×</button></div>
        <p className="text-xs text-zinc-500 sm:col-span-2">Celkem: {money(line.quantity*line.unitPrice)}</p>
      </div>)}
      <button disabled={busy} className="rounded-xl bg-yellow-400 px-5 py-3 font-bold text-black disabled:opacity-60">{busy?"Ukládám…":"Uložit záznam"}</button>
    </form>}
    {loading?<p className="mt-5 text-sm text-zinc-500">Načítám…</p>:records.length===0?<p className="mt-5 rounded-xl border border-dashed border-white/10 p-5 text-sm text-zinc-500">Zatím žádné servisní záznamy.</p>:<div className="mt-5 space-y-3">{records.map(r=><article key={r.id} className="rounded-xl border border-white/10 p-4">
      <div className="flex flex-wrap justify-between gap-2"><div><h3 className="font-semibold">{r.title}</h3><p className="mt-1 text-xs text-zinc-500">{r.odometerKm?.toLocaleString("cs-CZ")??"Tachometr neuveden"} km · {new Date(r.createdAt).toLocaleDateString("cs-CZ")}</p></div><span className="rounded-full bg-white/5 px-3 py-1 text-xs text-zinc-300">{statuses[r.status]??r.status}</span></div>
      {r.complaint&&<p className="mt-3 text-sm text-zinc-400"><strong>Závada:</strong> {r.complaint}</p>}{r.workPerformed&&<p className="mt-2 text-sm text-zinc-300"><strong>Provedeno:</strong> {r.workPerformed}</p>}
      {r.lines.length>0&&<div className="mt-3 border-t border-white/10 pt-3">{r.lines.map(l=><div key={l.id} className="flex justify-between gap-2 py-1 text-sm"><span className="text-zinc-300">{types[l.type]??l.type}: {l.name}</span><span className="text-zinc-400">{money(l.totalPrice)}</span></div>)}</div>}
    </article>)}</div>}
  </section>;
}
