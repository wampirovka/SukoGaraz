"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Vehicle = {
  id:string; make:string; model:string; year:number|null; registrationNumber:string|null; vin:string|null;
  generation:string|null; engine:string|null; fuelType:string; engineCapacityCc:number|null; powerKw:number|null;
  currentOdometerKm:number|null; color:string|null; notes:string|null;
};
const fuels = [["PETROL","Benzín"],["DIESEL","Nafta"],["LPG","LPG"],["CNG","CNG"],["ELECTRIC","Elektřina"],["HYBRID","Hybrid"],["OTHER","Jiné"]];

export function VehicleEditor({ vehicle }: { vehicle: Vehicle }) {
  const router = useRouter();
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    const f = new FormData(event.currentTarget);
    const val=(k:string)=>String(f.get(k)??"").trim()||null;
    const num=(k:string)=>f.get(k)?Number(f.get(k)):null;
    const payload={make:val("make"),model:val("model"),year:num("year"),registrationNumber:val("registrationNumber"),vin:val("vin"),generation:val("generation"),engine:val("engine"),fuelType:String(f.get("fuelType")),engineCapacityCc:num("engineCapacityCc"),powerKw:num("powerKw"),currentOdometerKm:num("currentOdometerKm"),color:val("color"),notes:val("notes")};
    try {
      const r=await fetch(`/api/vehicles/${vehicle.id}`,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
      const d=await r.json(); if(!r.ok){setError(d.error??"Uložení se nezdařilo.");return;}
      router.refresh();
    } catch {setError("Nepodařilo se spojit se serverem.");}
    finally {setBusy(false);}
  }
  async function remove() {
    if(!window.confirm("Opravdu smazat vozidlo včetně jeho servisní a provozní historie? Tuto akci nelze vrátit.")) return;
    setBusy(true); setError("");
    try {const r=await fetch(`/api/vehicles/${vehicle.id}`,{method:"DELETE"});const d=await r.json();if(!r.ok){setError(d.error??"Smazání se nezdařilo.");return;}router.push("/garaz");router.refresh();}
    catch {setError("Nepodařilo se spojit se serverem.");}
    finally {setBusy(false);}
  }
  const field=(label:string,name:string,value:string|number|null,type="text")=><label className="text-sm text-zinc-300">{label}<input name={name} type={type} defaultValue={value??""} className="field mt-2" /></label>;
  return <section className="mt-9 rounded-2xl border border-white/10 bg-garage-900 p-6">
    <h2 className="text-xl font-bold">Technické údaje</h2>
    <form onSubmit={save} className="mt-5 grid gap-4 sm:grid-cols-2">
      {field("Značka *","make",vehicle.make)}{field("Model *","model",vehicle.model)}
      {field("Rok výroby","year",vehicle.year,"number")}{field("Registrační značka","registrationNumber",vehicle.registrationNumber)}
      {field("VIN","vin",vehicle.vin)}{field("Generace / verze","generation",vehicle.generation)}
      {field("Motor","engine",vehicle.engine)}
      <label className="text-sm text-zinc-300">Palivo<select name="fuelType" defaultValue={vehicle.fuelType} className="field mt-2">{fuels.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
      {field("Objem (cm³)","engineCapacityCc",vehicle.engineCapacityCc,"number")}{field("Výkon (kW)","powerKw",vehicle.powerKw,"number")}
      {field("Stav tachometru (km)","currentOdometerKm",vehicle.currentOdometerKm,"number")}{field("Barva","color",vehicle.color)}
      <label className="text-sm text-zinc-300 sm:col-span-2">Poznámka<textarea name="notes" rows={3} defaultValue={vehicle.notes??""} className="field mt-2"/></label>
      {error&&<p role="alert" className="sm:col-span-2 text-sm text-red-300">{error}</p>}
      <div className="sm:col-span-2 flex flex-wrap gap-3"><button disabled={busy} className="rounded-xl bg-yellow-400 px-5 py-3 font-bold text-black disabled:opacity-60">{busy?"Ukládám…":"Uložit změny"}</button><button type="button" disabled={busy} onClick={remove} className="rounded-xl border border-red-500/40 px-5 py-3 text-sm text-red-300">Smazat vozidlo</button></div>
    </form>
  </section>;
}
