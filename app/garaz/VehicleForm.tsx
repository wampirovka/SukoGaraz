"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const fuelOptions = [
  ["PETROL","Benzín"],["DIESEL","Nafta"],["LPG","LPG"],["CNG","CNG"],
  ["ELECTRIC","Elektřina"],["HYBRID","Hybrid"],["OTHER","Jiné"]
];

export function VehicleForm() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true); setError("");
    const form = new FormData(event.currentTarget);
    const number = (key: string) => form.get(key) ? Number(form.get(key)) : null;
    const value = (key: string) => String(form.get(key) ?? "").trim() || null;
    const payload = {
      make: value("make"), model: value("model"), year: number("year"),
      registrationNumber: value("registrationNumber"), vin: value("vin"),
      generation: value("generation"), engine: value("engine"),
      engineCapacityCc: number("engineCapacityCc"), powerKw: number("powerKw"),
      fuelType: String(form.get("fuelType") || "OTHER"),
      currentOdometerKm: number("currentOdometerKm"), color: value("color"),
      notes: value("notes")
    };
    try {
      const response = await fetch("/api/vehicles", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const data = await response.json();
      if (!response.ok) { setError(data.error ?? "Vozidlo se nepodařilo uložit."); return; }
      router.push(`/garaz/vozidla/${data.vehicle.id}`);
      router.refresh();
    } catch { setError("Nepodařilo se spojit se serverem."); }
    finally { setBusy(false); }
  }
  return <form onSubmit={submit} className="mt-5 grid gap-4 sm:grid-cols-2">
    <label className="text-sm text-zinc-300">Značka *<input name="make" required maxLength={80} className="field mt-2" placeholder="Peugeot" /></label>
    <label className="text-sm text-zinc-300">Model *<input name="model" required maxLength={80} className="field mt-2" placeholder="5008" /></label>
    <label className="text-sm text-zinc-300">Rok výroby<input name="year" type="number" min="1886" max="2029" className="field mt-2" /></label>
    <label className="text-sm text-zinc-300">Registrační značka<input name="registrationNumber" maxLength={20} className="field mt-2" /></label>
    <label className="text-sm text-zinc-300">VIN<input name="vin" maxLength={32} className="field mt-2" /></label>
    <label className="text-sm text-zinc-300">Generace / verze<input name="generation" maxLength={80} className="field mt-2" /></label>
    <label className="text-sm text-zinc-300">Motor<input name="engine" maxLength={100} className="field mt-2" placeholder="2.0 HDi" /></label>
    <label className="text-sm text-zinc-300">Palivo<select name="fuelType" defaultValue="DIESEL" className="field mt-2">{fuelOptions.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
    <label className="text-sm text-zinc-300">Objem motoru (cm³)<input name="engineCapacityCc" type="number" min="1" max="20000" className="field mt-2" /></label>
    <label className="text-sm text-zinc-300">Výkon (kW)<input name="powerKw" type="number" min="1" max="3000" className="field mt-2" /></label>
    <label className="text-sm text-zinc-300">Aktuální stav tachometru (km)<input name="currentOdometerKm" type="number" min="0" className="field mt-2" /></label>
    <label className="text-sm text-zinc-300">Barva<input name="color" maxLength={40} className="field mt-2" /></label>
    <label className="text-sm text-zinc-300 sm:col-span-2">Poznámka<textarea name="notes" rows={3} maxLength={5000} className="field mt-2" /></label>
    {error && <p role="alert" className="sm:col-span-2 rounded-xl bg-red-500/10 p-3 text-sm text-red-200">{error}</p>}
    <div className="sm:col-span-2"><button disabled={busy} className="rounded-xl bg-yellow-400 px-5 py-3 font-bold text-black disabled:opacity-60">{busy ? "Ukládám…" : "Přidat vozidlo"}</button></div>
  </form>;
}
