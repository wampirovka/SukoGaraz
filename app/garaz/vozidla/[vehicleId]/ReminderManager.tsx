"use client";
import {useEffect,useMemo,useState} from "react";
type Reminder={id:string;kind:string;title:string;description:string|null;dueAt:string|null;dueOdometerKm:number|null;repeatDays:number|null;repeatKm:number|null;isCompleted:boolean};
const kinds:Record<string,string>={MOT:"STK",EMISSIONS:"Emise",INSURANCE:"Pojištění",HIGHWAY_VIGNETTE:"Dálniční známka",OIL:"Výměna oleje",TIMING_BELT:"Rozvody",BRAKE_FLUID:"Brzdová kapalina",TIRES:"Pneumatiky",BATTERY:"Baterie",AIR_CONDITIONING:"Klimatizace",CUSTOM:"Vlastní"};
export function ReminderManager({vehicleId}:{vehicleId:string}){
 const [items,setItems]=useState<Reminder[]>([]),[loading,setLoading]=useState(true),[open,setOpen]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState("");
 const [kind,setKind]=useState("MOT"),[title,setTitle]=useState(""),[description,setDescription]=useState(""),[date,setDate]=useState(""),[km,setKm]=useState(""),[repeatDays,setRepeatDays]=useState(""),[repeatKm,setRepeatKm]=useState("");
 async function load(){const r=await fetch("/api/vehicles/"+vehicleId+"/reminders",{cache:"no-store"});const d=await r.json();if(!r.ok)throw new Error(d.error??"Připomínky se nepodařilo načíst.");setItems(d.reminders);}
 useEffect(()=>{void load().catch(e=>setError(e.message)).finally(()=>setLoading(false));},[vehicleId]);
 const pending=useMemo(()=>items.filter(x=>!x.isCompleted).length,[items]);
 async function create(e:React.FormEvent<HTMLFormElement>){e.preventDefault();setBusy(true);setError("");try{const r=await fetch("/api/vehicles/"+vehicleId+"/reminders",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({kind,title,description:description||null,dueAt:date?new Date(date+"T12:00:00").toISOString():null,dueOdometerKm:km?Number(km):null,repeatDays:repeatDays?Number(repeatDays):null,repeatKm:repeatKm?Number(repeatKm):null})});const d=await r.json();if(!r.ok)throw new Error(d.error??"Připomínku se nepodařilo uložit.");setTitle("");setDescription("");setDate("");setKm("");setRepeatDays("");setRepeatKm("");setOpen(false);await load();}catch(e){setError(e instanceof Error?e.message:"Uložení selhalo.");}finally{setBusy(false);}}
 async function toggle(item:Reminder){try{const r=await fetch("/api/vehicles/"+vehicleId+"/reminders",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:item.id,isCompleted:!item.isCompleted})});const d=await r.json();if(!r.ok)throw new Error(d.error??"Změna stavu selhala.");setItems(a=>a.map(x=>x.id===item.id?d.reminder:x));}catch(e){setError(e instanceof Error?e.message:"Změna stavu selhala.");}}
 return <section className="mt-8 rounded-2xl border border-white/10 bg-garage-900 p-6">
 <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-xl font-bold">Připomínky a termíny</h2><p className="mt-1 text-sm text-zinc-400">{pending} aktivních · {items.length} celkem</p></div><button type="button" onClick={()=>setOpen(v=>!v)} className="rounded-xl bg-yellow-400 px-4 py-2 text-sm font-bold text-black">{open?"Zavřít":"Přidat připomínku"}</button></div>
 {error&&<p role="alert" className="mt-3 text-sm text-red-300">{error}</p>}
 {open&&<form onSubmit={create} className="mt-5 grid gap-3 rounded-xl border border-white/10 p-4 sm:grid-cols-2">
 <label className="text-sm text-zinc-300">Typ<select value={kind} onChange={e=>setKind(e.target.value)} className="field mt-2">{Object.entries(kinds).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
 <label className="text-sm text-zinc-300">Název *<input required maxLength={160} value={title} onChange={e=>setTitle(e.target.value)} className="field mt-2" placeholder="Např. výměna oleje"/></label>
 <label className="text-sm text-zinc-300">Termín<input type="date" value={date} onChange={e=>setDate(e.target.value)} className="field mt-2"/></label>
 <label className="text-sm text-zinc-300">Při stavu tachometru (km)<input type="number" min="0" value={km} onChange={e=>setKm(e.target.value)} className="field mt-2"/></label>
 <label className="text-sm text-zinc-300">Opakovat po dnech<input type="number" min="1" value={repeatDays} onChange={e=>setRepeatDays(e.target.value)} className="field mt-2"/></label>
 <label className="text-sm text-zinc-300">Opakovat po km<input type="number" min="1" value={repeatKm} onChange={e=>setRepeatKm(e.target.value)} className="field mt-2"/></label>
 <label className="text-sm text-zinc-300 sm:col-span-2">Poznámka<textarea rows={2} maxLength={3000} value={description} onChange={e=>setDescription(e.target.value)} className="field mt-2"/></label>
 <button disabled={busy} className="rounded-xl bg-yellow-400 px-5 py-3 font-bold text-black disabled:opacity-60 sm:col-span-2">{busy?"Ukládám…":"Uložit připomínku"}</button>
 </form>}
 {loading?<p className="mt-5 text-sm text-zinc-500">Načítám…</p>:items.length===0?<p className="mt-5 rounded-xl border border-dashed border-white/10 p-5 text-sm text-zinc-500">Zatím žádné připomínky.</p>:<div className="mt-5 space-y-2">{items.map(item=><article key={item.id} className={"flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4 "+(item.isCompleted?"border-white/5 opacity-60":"border-white/10")}>
 <div className="min-w-0"><p className={"font-medium "+(item.isCompleted?"line-through":"")}>{item.title}</p><p className="mt-1 text-xs text-zinc-500">{kinds[item.kind]??item.kind}{item.dueAt?" · "+new Date(item.dueAt).toLocaleDateString("cs-CZ"):""}{item.dueOdometerKm!=null?" · "+item.dueOdometerKm.toLocaleString("cs-CZ")+" km":""}</p>{item.description&&<p className="mt-1 text-sm text-zinc-400">{item.description}</p>}</div>
 <button type="button" onClick={()=>void toggle(item)} className="rounded-lg border border-white/10 px-3 py-2 text-xs text-zinc-300">{item.isCompleted?"Vrátit mezi aktivní":"Označit hotovo"}</button>
 </article>)}</div>}
 </section>;
}
