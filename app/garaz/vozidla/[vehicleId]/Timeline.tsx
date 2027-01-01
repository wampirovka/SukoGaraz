"use client";
import {useEffect,useMemo,useState} from "react";
type EventItem={id:string;type:string;date:string;title:string;detail:string;status?:string;amount?:number|null};
const labels:Record<string,string>={SERVICE:"Servis",DEFECT:"Závada",REMINDER:"Připomínka",FUEL:"Tankování / nabíjení",EXPENSE:"Náklad"};
const icons:Record<string,string>={SERVICE:"🔧",DEFECT:"⚠️",REMINDER:"◷",FUEL:"⛽",EXPENSE:"▤"};
const money=(n:number)=>n.toLocaleString("cs-CZ",{style:"currency",currency:"CZK"});
export function Timeline({vehicleId}:{vehicleId:string}){
 const [events,setEvents]=useState<EventItem[]>([]),[loading,setLoading]=useState(true),[error,setError]=useState("");
 const [filter,setFilter]=useState("ALL");
 useEffect(()=>{let active=true;fetch("/api/vehicles/"+vehicleId+"/timeline",{cache:"no-store"}).then(async r=>{const d=await r.json();if(!r.ok)throw new Error(d.error??"Časovou osu se nepodařilo načíst.");if(active)setEvents(d.events);}).catch(e=>{if(active)setError(e.message);}).finally(()=>{if(active)setLoading(false);});return()=>{active=false;};},[vehicleId]);
 const visible=useMemo(()=>filter==="ALL"?events:events.filter(x=>x.type===filter),[events,filter]);
 return <section className="mt-8 rounded-2xl border border-white/10 bg-garage-900 p-6">
 <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-xl font-bold">Časová osa vozidla</h2><p className="mt-1 text-sm text-zinc-400">Servis, závady, připomínky a provozní události na jednom místě.</p></div><select value={filter} onChange={e=>setFilter(e.target.value)} className="field max-w-52 py-2 text-sm"><option value="ALL">Všechny události</option>{Object.entries(labels).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></div>
 {error&&<p role="alert" className="mt-4 text-sm text-red-300">{error}</p>}
 {loading?<p className="mt-5 text-sm text-zinc-500">Načítám časovou osu…</p>:visible.length===0?<p className="mt-5 rounded-xl border border-dashed border-white/10 p-5 text-sm text-zinc-500">Pro zvolený filtr tu zatím nic není.</p>:<div className="mt-6 space-y-0">{visible.map((event,i)=><article key={event.id} className="relative flex gap-4 pb-5">
 <div className="relative flex w-9 shrink-0 justify-center"><span className="z-10 flex size-9 items-center justify-center rounded-full border border-white/10 bg-black/30">{icons[event.type]??"•"}</span>{i!==visible.length-1&&<span className="absolute top-9 h-full w-px bg-white/10"/>}</div>
 <div className="min-w-0 flex-1 rounded-xl border border-white/10 p-4"><div className="flex flex-wrap items-center justify-between gap-2"><span className="text-xs font-semibold uppercase tracking-wider text-yellow-400">{labels[event.type]??event.type}</span><time className="text-xs text-zinc-500">{new Date(event.date).toLocaleDateString("cs-CZ")}</time></div><h3 className="mt-1 font-semibold">{event.title}</h3><p className="mt-1 whitespace-pre-wrap text-sm text-zinc-400">{event.detail}</p><div className="mt-2 flex flex-wrap gap-3 text-xs text-zinc-500">{event.status&&<span>{event.status}</span>}{event.amount!=null&&<strong className="text-zinc-300">{money(event.amount)}</strong>}</div></div>
 </article>)}</div>}
 </section>;
}
