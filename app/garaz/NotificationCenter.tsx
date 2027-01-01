"use client";
import {useEffect,useState} from "react";
type Item={id:string;title:string;body:string;readAt:string|null;createdAt:string};
export function NotificationCenter(){
 const [items,setItems]=useState<Item[]>([]),[unread,setUnread]=useState(0),[open,setOpen]=useState(false),[error,setError]=useState("");
 async function load(){const r=await fetch("/api/notifications",{cache:"no-store"});const d=await r.json();if(!r.ok)throw new Error(d.error??"Oznámení se nepodařilo načíst.");setItems(d.notifications);setUnread(d.unread);}
 useEffect(()=>{void load().catch(e=>setError(e.message));},[]);
 async function mark(id?:string){try{const r=await fetch("/api/notifications",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify(id?{id}:{all:true})});if(!r.ok)throw new Error("Označení oznámení selhalo.");setItems(a=>a.map(x=>!id||x.id===id?{...x,readAt:new Date().toISOString()}:x));setUnread(a=>id?Math.max(0,a-1):0);}catch(e){setError(e instanceof Error?e.message:"Chyba.");}}
 return <div className="relative">
 <button type="button" onClick={()=>setOpen(v=>!v)} aria-label="Oznámení" className="relative rounded-xl border border-white/10 px-3 py-2 text-sm text-zinc-200 hover:bg-white/5">Oznámení{unread>0&&<span className="ml-2 rounded-full bg-yellow-400 px-2 py-0.5 text-xs font-bold text-black">{unread}</span>}</button>
 {open&&<div className="absolute right-0 top-12 z-30 w-[min(90vw,24rem)] rounded-2xl border border-white/10 bg-[#151b20] p-4 shadow-2xl"><div className="flex items-center justify-between gap-3"><strong>Oznámení</strong>{unread>0&&<button type="button" onClick={()=>void mark()} className="text-xs text-yellow-300">Označit vše jako přečtené</button>}</div>
 {error&&<p className="mt-2 text-xs text-red-300">{error}</p>}
 {items.length===0?<p className="py-6 text-sm text-zinc-500">Zatím žádná oznámení.</p>:<div className="mt-3 max-h-96 space-y-2 overflow-y-auto">{items.map(item=><button type="button" key={item.id} onClick={()=>item.readAt?undefined:void mark(item.id)} className={"block w-full rounded-xl border p-3 text-left "+(item.readAt?"border-white/5 bg-black/10":"border-yellow-400/20 bg-yellow-400/5")}><div className="flex items-start justify-between gap-2"><strong className="text-sm">{item.title}</strong>{!item.readAt&&<span className="mt-1 size-2 shrink-0 rounded-full bg-yellow-400"/>}</div><p className="mt-1 text-xs leading-5 text-zinc-400">{item.body}</p><time className="mt-2 block text-[11px] text-zinc-600">{new Date(item.createdAt).toLocaleString("cs-CZ")}</time></button>)}</div>}
 </div>}
 </div>;
}
