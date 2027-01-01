"use client";

import { useEffect, useMemo, useState } from "react";

type Entry = { id:string; occurredAt:string; odometerKm:number; fuelType:string; quantity:string|number; unit:string; unitPrice:string|number|null; totalPrice:string|number|null; isFull:boolean; station:string|null; notes:string|null };
const fuelLabels:Record<string,string>={PETROL:"Benzín",DIESEL:"Nafta",LPG:"LPG",CNG:"CNG",ELECTRIC:"Elektřina",HYBRID:"Hybrid",OTHER:"Jiné"};
const unitLabels:Record<string,string>={LITER:"l",KWH:"kWh",KG:"kg",M3:"m³"};
const money=(n:number)=>n.toLocaleString("cs-CZ",{style:"currency",currency:"CZK"});
const qty=(n:number)=>n.toLocaleString("cs-CZ",{maximumFractionDigits:2});

export function FuelManager({vehicleId}:{vehicleId:string}) {
  const [entries,setEntries]=useState<Entry[]>([]);
  const [loading,setLoading]=useState(true);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [message,setMessage]=useState("");
  const [form,setForm]=useState(false);
  const [occurredAt,setOccurredAt]=useState(new Date().toISOString().slice(0,16));
  const [odometer,setOdometer]=useState("");
  const [fuelType,setFuelType]=useState("DIESEL");
  const [unit,setUnit]=useState("LITER");
  const [quantity,setQuantity]=useState("");
  const [unitPrice,setUnitPrice]=useState("");
  const [totalPrice,setTotalPrice]=useState("");
  const [isFull,setIsFull]=useState(true);
  const [station,setStation]=useState("");
  const [notes,setNotes]=useState("");

  async function load(){const r=await fetch(`/api/vehicles/${vehicleId}/fuel`,{cache:"no-store"});const d=await r.json();if(!r.ok)throw new Error(d.error??"Tankování se nepodařilo načíst.");setEntries(d.entries);}
  useEffect(()=>{void load().catch(e=>setError(e.message)).finally(()=>setLoading(false));},[vehicleId]);
  useEffect(()=>{setUnit(fuelType==="ELECTRIC"?"KWH":fuelType==="CNG"?"KG":"LITER");},[fuelType]);

  const stats=useMemo(()=>{
    const ordered=[...entries].sort((a,b)=>new Date(a.occurredAt).getTime()-new Date(b.occurredAt).getTime());
    const fullByKey=new Map<string,Entry[]>();
    const intervalResults:{key:string;label:string;consumption:number;unit:string;km:number;from:string;to:string}[]=[];
    for(const entry of ordered){
      const key=entry.fuelType+":"+entry.unit;
      if(!fullByKey.has(key))fullByKey.set(key,[]);
      const fills=fullByKey.get(key)!;
      if(entry.isFull){
        if(fills.length>0){
          const previous=fills[fills.length-1];
          const distance=entry.odometerKm-previous.odometerKm;
          const consumed=ordered.filter(x=>x.fuelType===entry.fuelType&&x.unit===entry.unit&&new Date(x.occurredAt)>new Date(previous.occurredAt)&&new Date(x.occurredAt)<=new Date(entry.occurredAt)).reduce((sum,x)=>sum+Number(x.quantity),0);
          if(distance>0&&consumed>0)intervalResults.push({key,label:fuelLabels[entry.fuelType]??entry.fuelType,consumption:consumed/distance*100,unit:unitLabels[entry.unit]??entry.unit,km:distance,from:previous.occurredAt,to:entry.occurredAt});
        }
        fills.push(entry);
      }
    }
    const totals=new Map<string,{label:string;unit:string;quantity:number;cost:number;costKnown:boolean}>();
    for(const e of entries){const key=e.fuelType+":"+e.unit;const v=totals.get(key)??{label:fuelLabels[e.fuelType]??e.fuelType,unit:unitLabels[e.unit]??e.unit,quantity:0,cost:0,costKnown:true};v.quantity+=Number(e.quantity);if(e.totalPrice==null)v.costKnown=false;else v.cost+=Number(e.totalPrice);totals.set(key,v);}
    return {intervalResults:intervalResults.reverse(),totals:[...totals.values()]};
  },[entries]);

  async function submit(e:React.FormEvent<HTMLFormElement>){
    e.preventDefault();setBusy(true);setError("");setMessage("");
    try{
      const r=await fetch(`/api/vehicles/${vehicleId}/fuel`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({occurredAt:new Date(occurredAt).toISOString(),odometerKm:Number(odometer),fuelType,unit,quantity:Number(quantity),unitPrice:unitPrice!==""?Number(unitPrice):null,totalPrice:totalPrice!==""?Number(totalPrice):null,isFull,station:station||null,notes:notes||null})});
      const d=await r.json();if(!r.ok){setError(d.error??"Záznam se nepodařilo uložit.");return;}
      setQuantity("");setUnitPrice("");setTotalPrice("");setStation("");setNotes("");setForm(false);setMessage("Tankování bylo uloženo.");await load();
    }catch(e){setError(e instanceof Error?e.message:"Záznam se nepodařilo uložit.");}finally{setBusy(false);}
  }

  return <section className="mt-8 rounded-2xl border border-white/10 bg-garage-900 p-6">
    <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-xl font-bold">Tankování a nabíjení</h2><p className="mt-1 text-sm text-zinc-400">Evidence energie, cen a orientační spotřeby.</p></div><button type="button" onClick={()=>setForm(v=>!v)} className="rounded-xl bg-yellow-400 px-4 py-2 text-sm font-bold text-black">{form?"Zavřít":"Přidat tankování"}</button></div>
    {message&&<p role="status" className="mt-3 text-sm text-emerald-300">{message}</p>}{error&&<p role="alert" className="mt-3 text-sm text-red-300">{error}</p>}
    {form&&<form onSubmit={submit} className="mt-5 grid gap-3 rounded-xl border border-white/10 p-4 sm:grid-cols-2">
      <label className="text-sm text-zinc-300">Datum a čas *<input required type="datetime-local" value={occurredAt} onChange={e=>setOccurredAt(e.target.value)} className="field mt-2"/></label>
      <label className="text-sm text-zinc-300">Tachometr (km) *<input required type="number" min="0" step="1" value={odometer} onChange={e=>setOdometer(e.target.value)} className="field mt-2"/></label>
      <label className="text-sm text-zinc-300">Palivo / energie<select value={fuelType} onChange={e=>setFuelType(e.target.value)} className="field mt-2">{Object.entries(fuelLabels).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
      <label className="text-sm text-zinc-300">Jednotka<select value={unit} onChange={e=>setUnit(e.target.value)} className="field mt-2">{(fuelType==="CNG"?["KG","M3"]:fuelType==="ELECTRIC"?["KWH"]:["LITER"]).map(v=><option key={v} value={v}>{unitLabels[v]}</option>)}</select></label>
      <label className="text-sm text-zinc-300">Množství *<input required type="number" min="0.001" step="0.001" value={quantity} onChange={e=>setQuantity(e.target.value)} className="field mt-2"/></label>
      <label className="text-sm text-zinc-300">Cena za jednotku (Kč)<input type="number" min="0" step="0.0001" value={unitPrice} onChange={e=>setUnitPrice(e.target.value)} className="field mt-2"/></label>
      <label className="text-sm text-zinc-300">Celková cena (Kč)<input type="number" min="0" step="0.01" value={totalPrice} onChange={e=>setTotalPrice(e.target.value)} placeholder="Dopočítá se z množství a jednotkové ceny" className="field mt-2"/></label>
      <label className="text-sm text-zinc-300">Čerpací stanice / místo<input maxLength={160} value={station} onChange={e=>setStation(e.target.value)} className="field mt-2"/></label>
      <label className="flex items-center gap-3 text-sm text-zinc-300 sm:col-span-2"><input type="checkbox" checked={isFull} onChange={e=>setIsFull(e.target.checked)} className="h-4 w-4 accent-yellow-400"/> Plná nádrž / úplné nabití <span className="text-xs text-zinc-500">(uzavře interval pro výpočet spotřeby)</span></label>
      <label className="text-sm text-zinc-300 sm:col-span-2">Poznámka<textarea rows={2} maxLength={3000} value={notes} onChange={e=>setNotes(e.target.value)} className="field mt-2"/></label>
      <button disabled={busy} className="rounded-xl bg-yellow-400 px-5 py-3 font-bold text-black disabled:opacity-60 sm:col-span-2">{busy?"Ukládám…":"Uložit záznam"}</button>
    </form>}
    <div className="mt-6"><h3 className="font-semibold">Souhrn podle energie</h3>{stats.totals.length===0?<p className="mt-2 text-sm text-zinc-500">Zatím nejsou žádné záznamy.</p>:<div className="mt-3 grid gap-3 sm:grid-cols-2">{stats.totals.map((v,i)=><div key={i} className="rounded-xl border border-white/10 p-4"><p className="font-semibold">{v.label}</p><p className="mt-1 text-sm text-zinc-400">{qty(v.quantity)} {v.unit}</p><p className="mt-1 text-sm text-zinc-300">{v.costKnown?money(v.cost):"Část cen není vyplněna"}</p></div>)}</div>}</div>
    <div className="mt-6"><h3 className="font-semibold">Spotřeba mezi plnými tankováními</h3>{stats.intervalResults.length===0?<p className="mt-2 text-sm text-zinc-500">Spotřeba se zobrazí po zadání alespoň dvou plných tankování stejného typu energie. Částečná tankování se započítají do následujícího uzavřeného intervalu.</p>:<div className="mt-3 grid gap-3 sm:grid-cols-2">{stats.intervalResults.map((v,i)=><div key={i} className="rounded-xl border border-white/10 p-4"><p className="font-semibold">{v.label}</p><p className="mt-1 text-2xl font-bold text-yellow-400">{qty(v.consumption)} {v.unit}/100 km</p><p className="mt-1 text-xs text-zinc-500">{v.km.toLocaleString("cs-CZ")} km mezi plnými záznamy</p></div>)}</div>}</div>
    <div className="mt-6"><h3 className="font-semibold">Historie</h3>{loading?<p className="mt-3 text-sm text-zinc-500">Načítám…</p>:entries.length===0?<p className="mt-3 rounded-xl border border-dashed border-white/10 p-5 text-sm text-zinc-500">Zatím žádné tankování ani nabíjení.</p>:<div className="mt-3 space-y-2">{entries.map(e=><article key={e.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 p-4"><div><p className="font-medium">{fuelLabels[e.fuelType]??e.fuelType} · {qty(Number(e.quantity))} {unitLabels[e.unit]}</p><p className="mt-1 text-xs text-zinc-500">{new Date(e.occurredAt).toLocaleString("cs-CZ")} · {e.odometerKm.toLocaleString("cs-CZ")} km{e.isFull?" · plná nádrž / nabití":""}{e.station?" · "+e.station:""}</p></div><div className="text-right"><p className="font-semibold">{e.totalPrice==null?"Cena neuvedena":money(Number(e.totalPrice))}</p>{e.unitPrice!=null&&<p className="text-xs text-zinc-500">{money(Number(e.unitPrice))}/{unitLabels[e.unit]}</p>}</div></article>)}</div>}</div>
  </section>;
}
