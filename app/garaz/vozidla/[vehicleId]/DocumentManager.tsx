"use client";
import {useEffect,useState} from "react";
type Doc={id:string;kind:string;fileName:string;mimeType:string;sizeBytes:number;description:string|null;createdAt:string;uploadedBy:{name:string|null;email:string}};
const kinds:Record<string,string>={INVOICE:"Faktura",RECEIPT:"Účtenka",MOT_REPORT:"Protokol STK",SERVICE:"Servis",INSURANCE:"Pojištění",VEHICLE_DOCUMENT:"Doklady vozidla",PHOTO:"Fotografie",OTHER:"Ostatní"};
const size=(n:number)=>n<1024*1024?Math.round(n/1024)+" kB":(n/1024/1024).toFixed(1)+" MB";
export function DocumentManager({vehicleId}:{vehicleId:string}){
 const [items,setItems]=useState<Doc[]>([]),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[error,setError]=useState("");
 const [file,setFile]=useState<File|null>(null),[kind,setKind]=useState("OTHER"),[description,setDescription]=useState("");
 async function load(){const r=await fetch("/api/vehicles/"+vehicleId+"/documents",{cache:"no-store"});const d=await r.json();if(!r.ok)throw new Error(d.error??"Dokumenty se nepodařilo načíst.");setItems(d.documents);}
 useEffect(()=>{void load().catch(e=>setError(e.message)).finally(()=>setLoading(false));},[vehicleId]);
 async function upload(e:React.FormEvent<HTMLFormElement>){e.preventDefault();const form=e.currentTarget;if(!file)return;setBusy(true);setError("");try{const data=new FormData();data.set("file",file);data.set("kind",kind);data.set("description",description);const r=await fetch("/api/vehicles/"+vehicleId+"/documents",{method:"POST",body:data});const d=await r.json();if(!r.ok)throw new Error(d.error??"Nahrání selhalo.");setFile(null);setDescription("");form.reset();await load();}catch(e){setError(e instanceof Error?e.message:"Nahrání selhalo.");}finally{setBusy(false);}}
 async function remove(id:string){if(!window.confirm("Opravdu smazat tento dokument?"))return;setError("");try{const r=await fetch("/api/vehicles/"+vehicleId+"/documents/"+id,{method:"DELETE"});const d=await r.json();if(!r.ok)throw new Error(d.error??"Smazání selhalo.");setItems(a=>a.filter(x=>x.id!==id));}catch(e){setError(e instanceof Error?e.message:"Smazání selhalo.");}}
 return <section className="mt-8 rounded-2xl border border-white/10 bg-garage-900 p-6">
 <div><h2 className="text-xl font-bold">Dokumenty a fotografie</h2><p className="mt-1 text-sm text-zinc-400">PDF, JPG, PNG a WEBP. Soubory jsou ukládány mimo veřejný webový adresář.</p></div>
 {error&&<p role="alert" className="mt-3 text-sm text-red-300">{error}</p>}
 <form onSubmit={upload} className="mt-5 grid gap-3 rounded-xl border border-white/10 p-4 sm:grid-cols-2">
 <label className="text-sm text-zinc-300">Soubor *<input required type="file" accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp" onChange={e=>setFile(e.target.files?.[0]??null)} className="field mt-2 file:mr-3 file:rounded-lg file:border-0 file:bg-yellow-400 file:px-3 file:py-2 file:font-semibold file:text-black"/></label>
 <label className="text-sm text-zinc-300">Typ dokumentu<select value={kind} onChange={e=>setKind(e.target.value)} className="field mt-2">{Object.entries(kinds).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
 <label className="text-sm text-zinc-300 sm:col-span-2">Popis<input maxLength={2000} value={description} onChange={e=>setDescription(e.target.value)} className="field mt-2" placeholder="Např. faktura za servis 01/2027"/></label>
 <p className="text-xs text-zinc-500 sm:col-span-2">Maximální velikost jednoho souboru je 15 MB.</p>
 <button disabled={busy||!file} className="rounded-xl bg-yellow-400 px-5 py-3 font-bold text-black disabled:opacity-60 sm:col-span-2">{busy?"Nahrávám…":"Nahrát dokument"}</button>
 </form>
 {loading?<p className="mt-5 text-sm text-zinc-500">Načítám…</p>:items.length===0?<p className="mt-5 rounded-xl border border-dashed border-white/10 p-5 text-sm text-zinc-500">Zatím nejsou nahrané žádné dokumenty.</p>:<div className="mt-5 space-y-2">{items.map(item=><article key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 p-4">
 <div className="min-w-0"><p className="break-all font-medium">{item.fileName}</p><p className="mt-1 text-xs text-zinc-500">{kinds[item.kind]??item.kind} · {size(item.sizeBytes)} · {new Date(item.createdAt).toLocaleDateString("cs-CZ")}</p>{item.description&&<p className="mt-1 text-sm text-zinc-400">{item.description}</p>}</div>
 <div className="flex gap-2"><a href={"/api/vehicles/"+vehicleId+"/documents/"+item.id} className="rounded-lg border border-white/10 px-3 py-2 text-xs text-zinc-200">Stáhnout</a><button type="button" onClick={()=>void remove(item.id)} className="rounded-lg border border-red-400/20 px-3 py-2 text-xs text-red-300">Smazat</button></div>
 </article>)}</div>}
 </section>;
}
