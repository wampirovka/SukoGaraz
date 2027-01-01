"use client";

import { useEffect, useMemo, useState } from "react";

type Defect={id:string;title:string;description:string|null;category:string|null;severity:"LOW"|"MEDIUM"|"HIGH"|"CRITICAL";status:"NEW"|"DIAGNOSED"|"WAITING"|"IN_PROGRESS"|"RESOLVED";occurredAt:string;odometerKm:number|null};
const statuses:Record<string,string>={NEW:"Nová",DIAGNOSED:"Diagnostikována",WAITING:"Čeká na díly",IN_PROGRESS:"Řeší se",RESOLVED:"Vyřešena"};
const severities:Record<string,string>={LOW:"Nízká",MEDIUM:"Střední",HIGH:"Vysoká",CRITICAL:"Kritická"};
const severityStyle:Record<string,string>={LOW:"text-zinc-400",MEDIUM:"text-sky-300",HIGH:"text-amber-300",CRITICAL:"text-red-300"};
export function DefectManager({vehicleId}:{vehicleId:string}){
 const [items,setItems]=useState<Defect[]>([]),[loading,setLoading]=useState(true),[open,setOpen]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState("");
 const [title,setTitle]=useState(""),[description,setDescription]=useState(""),[category,setCategory]=useState(""),[severity,setSeverity]=useState("MEDIUM"),[odometer,setOdometer]=useState("");
 async function load(){const r=await fetch("/api/vehicles/"+vehicleId+"/defects",{cache:"no-store"});const d=await r.json();if(!r.ok)throw new Error(d.error??"Závady se nepodařilo načíst.");setItems(d.defects);}
 useEffect(()=>{void load().catch(e=>setError(e.message)).finally(()=>setLoading(false));},[vehicleId]);
 const active=useMemo(()=>items.filter(x=>x.status!=="RESOLVED").length,[items]);
 async function create(e:React.FormEvent<HTMLFormElement>){e.preventDefault();setBusy(true);setError("");try{const r=await fetch("/api/vehicles/"+vehicleId+"/defects",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({title,description:description||null,category:category||null,severity,odometerKm:odometer?Number(odometer):null})});const d=await r.json();if(!r.ok)throw new Error(d.error??"Závadu se nepodařilo uložit.");setTitle("");setDescription("");setCategory("");setSeverity("MEDIUM");setOdometer("");setOpen(false);await load();}catch(e){setError(e instanceof Error?e.message:"Uložení selhalo.");}finally{setBusy(false);}}
 async function update(id:string,status:string){setError("");try{const r=await fetch("/api/vehicles/"+vehicleId+"/defects",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({id,status})});const d=await r.json();if(!r.ok)throw new Error(d.error??"Změna stavu selhala.");setItems(a=>a.map(x=>x.id===id?d.defect:x));}catch(e){setError(e instanceof Error?e.message:"Změna stavu selhala.");}}
 return <section className="mt-8 rounded-2xl border border-white/10 bg-garage-900 p-6">
  <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-xl font-bold">Závady</h2><p className="mt-1 text-sm text-zinc-400">{active} nevyřešených · {items.length} celkem</p></div><button type="button" onClick={()=>setOpen(v=>!v)} className="rounded-xl bg-yellow-400 px-4 py-2 text-sm font-bold text-black">{open?"Zavřít":"Nahlásit závadu"}</button></div>
  {error&&<p role="alert" className="mt-3 text-sm text-red-300">{error}</p>}
  {open&&<form onSubmit={create} className="mt-5 grid gap-3 rounded-xl border border-white/10 p-4 sm:grid-cols-2">
   <label className="text-sm text-zinc-300 sm:col-span-2">Název závady *<input required maxLength={160} value={title} onChange={e=>setTitle(e.target.value)} className="field mt-2" placeholder="Např. vibrace při brzdění"/></label>
   <label className="text-sm text-zinc-300">Kategorie<input maxLength={80} value={category} onChange={e=>setCategory(e.target.value)} className="field mt-2" placeholder="Motor, brzdy, podvozek…"/></label>
   <label className="text-sm text-zinc-300">Závažnost<select value={severity} onChange={e=>setSeverity(e.target.value)} className="field mt-2">{Object.entries(severities).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
   <label className="text-sm text-zinc-300">Tachometr (km)<input type="number" min="0" value={odometer} onChange={e=>setOdometer(e.target.value)} className="field mt-2"/></label>
   <label className="text-sm text-zinc-300 sm:col-span-2">Popis<textarea rows={3} maxLength={5000} value={description} onChange={e=>setDescription(e.target.value)} className="field mt-2" placeholder="Kdy se závada projevuje, co jí předcházelo…"/></label>
   <button disabled={busy} className="rounded-xl bg-yellow-400 px-5 py-3 font-bold text-black disabled:opacity-60 sm:col-span-2">{busy?"Ukládám…":"Uložit závadu"}</button>
  </form>}
  {loading?<p className="mt-5 text-sm text-zinc-500">Načítám…</p>:items.length===0?<p className="mt-5 rounded-xl border border-dashed border-white/10 p-5 text-sm text-zinc-500">Zatím nejsou evidovány žádné závady.</p>:<div className="mt-5 space-y-3">{items.map(item=><article key={item.id} className="rounded-xl border border-white/10 p-4">
   <div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><h3 className="font-semibold">{item.title}</h3><p className="mt-1 text-xs text-zinc-500">{item.category||"Bez kategorie"} · {new Date(item.occurredAt).toLocaleDateString("cs-CZ")}{item.odometerKm!=null?" · "+item.odometerKm.toLocaleString("cs-CZ")+" km":""}</p></div><div className="flex flex-wrap gap-2 text-xs"><span className={"rounded-full bg-white/5 px-3 py-1 "+severityStyle[item.severity]}>{severities[item.severity]}</span><span className="rounded-full bg-white/5 px-3 py-1 text-zinc-300">{statuses[item.status]}</span></div></div>
   {item.description&&<p className="mt-3 whitespace-pre-wrap text-sm text-zinc-400">{item.description}</p>}
   {item.status!=="RESOLVED"?<div className="mt-3 flex flex-wrap items-center gap-2"><label className="text-xs text-zinc-500" htmlFor={"defect-"+item.id}>Změnit stav</label><select id={"defect-"+item.id} value={item.status} onChange={e=>void update(item.id,e.target.value)} className="field max-w-xs py-2 text-sm">{Object.entries(statuses).filter(([v])=>v!=="RESOLVED"||item.status==="RESOLVED").map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></div>:<p className="mt-3 text-xs text-emerald-300">Závada je vyřešena.</p>}
  </article>)}</div>}
 </section>;
}
