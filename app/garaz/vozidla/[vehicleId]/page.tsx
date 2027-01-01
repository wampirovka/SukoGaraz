import Link from "next/link";
import { auth } from "@/auth";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getVehicleAccess } from "@/lib/authz";
import { VehicleEditor } from "./VehicleEditor";
import { MemberManager } from "./MemberManager";
import { ServiceManager } from "./ServiceManager";
import { FuelManager } from "./FuelManager";
import { ExpenseManager } from "./ExpenseManager";
import { DefectManager } from "./DefectManager";
import { ReminderManager } from "./ReminderManager";
import { Timeline } from "./Timeline";
import { DocumentManager } from "./DocumentManager";

export default async function VehiclePage({ params }: { params: Promise<{ vehicleId: string }> }) {
  const session = await auth();
  if (!session?.user?.id) redirect("/prihlaseni");
  const { vehicleId } = await params;
  const access = await getVehicleAccess(vehicleId, session.user.id);
  if (!access) notFound();
  const vehicle = await prisma.vehicle.findUnique({ where: { id: vehicleId } });
  if (!vehicle) notFound();

  // Financial data is queried only for the owner. Mechanics never receive these values.
  const costSummary = access.role === "OWNER" ? await (async () => {
    const [fuelEntries, serviceLines, expenses] = await Promise.all([
      prisma.fuelEntry.findMany({ where: { vehicleId }, select: { occurredAt: true, totalPrice: true } }),
      prisma.serviceLine.findMany({ where: { serviceRecord: { vehicleId } }, select: { totalPrice: true, serviceRecord: { select: { completedAt: true, receivedAt: true, createdAt: true } } } }),
      prisma.vehicleExpense.findMany({ where: { vehicleId }, select: { occurredAt: true, amount: true } })
    ]);
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const fuelTotal = fuelEntries.reduce((sum, item) => sum + Number(item.totalPrice ?? 0), 0);
    const serviceTotal = serviceLines.reduce((sum, item) => sum + Number(item.totalPrice), 0);
    const expenseTotal = expenses.reduce((sum, item) => sum + Number(item.amount), 0);
    const fuelMonth = fuelEntries.filter(item => item.occurredAt >= monthStart).reduce((sum, item) => sum + Number(item.totalPrice ?? 0), 0);
    const serviceMonth = serviceLines.filter(item => (item.serviceRecord.completedAt ?? item.serviceRecord.receivedAt ?? item.serviceRecord.createdAt) >= monthStart).reduce((sum, item) => sum + Number(item.totalPrice), 0);
    const expenseMonth = expenses.filter(item => item.occurredAt >= monthStart).reduce((sum, item) => sum + Number(item.amount), 0);
    const fuelUnpriced = fuelEntries.filter(item => item.totalPrice == null).length;
    return { fuelTotal, serviceTotal, expenseTotal, fuelMonth, serviceMonth, expenseMonth, fuelUnpriced, fuelCount: fuelEntries.length, serviceLineCount: serviceLines.length, expenseCount: expenses.length };
  })() : null;
  return <main className="min-h-screen">
    <header className="border-b border-white/10 px-6 py-5"><div className="mx-auto flex max-w-6xl items-center justify-between"><Link href="/garaz" className="font-bold">← Moje garáž</Link><span className="text-sm text-zinc-500">{access.role === "OWNER" ? "Majitel" : "Mechanik"}</span></div></header>
    <section className="mx-auto max-w-4xl px-6 py-10">
      <p className="text-sm font-semibold uppercase tracking-[0.2em] text-yellow-400">Detail vozidla</p>
      <h1 className="mt-2 text-4xl font-bold">{vehicle.make} {vehicle.model}</h1>
      <p className="mt-2 text-zinc-400">{vehicle.year ?? "Rok neuveden"} · {vehicle.registrationNumber ?? "Bez RZ"} · {vehicle.currentOdometerKm?.toLocaleString("cs-CZ") ?? "Stav tachometru neuveden"} km</p>
      {access.role === "OWNER" && <div className="mt-5"><a href={"/api/vehicles/"+vehicle.id+"/export"} className="inline-flex items-center rounded-xl border border-white/15 px-4 py-2 text-sm font-semibold text-zinc-200 transition hover:border-yellow-400/50 hover:text-yellow-300">Exportovat evidenci do CSV</a></div>}
      {access.role === "OWNER" ? <VehicleEditor vehicle={{
        id: vehicle.id, make: vehicle.make, model: vehicle.model, year: vehicle.year,
        registrationNumber: vehicle.registrationNumber, vin: vehicle.vin, generation: vehicle.generation,
        engine: vehicle.engine, fuelType: vehicle.fuelType, engineCapacityCc: vehicle.engineCapacityCc,
        powerKw: vehicle.powerKw, currentOdometerKm: vehicle.currentOdometerKm, color: vehicle.color, notes: vehicle.notes
      }} /> : <p className="mt-8 rounded-xl border border-white/10 p-5 text-zinc-300">Úpravy údajů vozidla může provádět pouze jeho majitel.</p>}
      {access.role === "OWNER" && <FuelManager vehicleId={vehicle.id} />}
      {access.role === "OWNER" && <ExpenseManager vehicleId={vehicle.id} />}
      {costSummary && <section className="mt-8 rounded-2xl border border-white/10 bg-garage-900 p-6">
        <div><h2 className="text-xl font-bold">Přehled nákladů</h2><p className="mt-1 text-sm text-zinc-400">Součet evidovaného tankování a servisních položek. Servis se počítá pouze z položek, nikoli z dalšího souhrnného řádku.</p></div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <article className="rounded-xl border border-white/10 p-4"><p className="text-sm text-zinc-400">Celkem evidováno</p><p className="mt-2 text-2xl font-bold">{(costSummary.fuelTotal + costSummary.serviceTotal + costSummary.expenseTotal).toLocaleString("cs-CZ",{style:"currency",currency:"CZK"})}</p></article>
          <article className="rounded-xl border border-white/10 p-4"><p className="text-sm text-zinc-400">Tankování celkem</p><p className="mt-2 text-2xl font-bold">{costSummary.fuelTotal.toLocaleString("cs-CZ",{style:"currency",currency:"CZK"})}</p></article>
          <article className="rounded-xl border border-white/10 p-4"><p className="text-sm text-zinc-400">Servis a díly celkem</p><p className="mt-2 text-2xl font-bold">{costSummary.serviceTotal.toLocaleString("cs-CZ",{style:"currency",currency:"CZK"})}</p></article>
          <article className="rounded-xl border border-white/10 p-4"><p className="text-sm text-zinc-400">Další náklady</p><p className="mt-2 text-2xl font-bold">{costSummary.expenseTotal.toLocaleString("cs-CZ",{style:"currency",currency:"CZK"})}</p></article>
          <article className="rounded-xl border border-white/10 p-4"><p className="text-sm text-zinc-400">Tento měsíc</p><p className="mt-2 text-2xl font-bold">{(costSummary.fuelMonth + costSummary.serviceMonth + costSummary.expenseMonth).toLocaleString("cs-CZ",{style:"currency",currency:"CZK"})}</p></article>
        </div>
        <p className="mt-4 text-xs text-zinc-500">Záznamů tankování: {costSummary.fuelCount} · servisních položek: {costSummary.serviceLineCount} · ostatních nákladů: {costSummary.expenseCount}{costSummary.fuelUnpriced > 0 ? ` · ${costSummary.fuelUnpriced} tankování bez zadané ceny není v součtu zahrnuto` : ""}. Přehled zahrnuje pouze údaje, které byly skutečně zadány.</p>
      </section>}
      <DefectManager vehicleId={vehicle.id} />
      <ReminderManager vehicleId={vehicle.id} />
      <Timeline vehicleId={vehicle.id} />
      <DocumentManager vehicleId={vehicle.id} />
      <ServiceManager vehicleId={vehicle.id} canCreate={true} />
      {access.role === "OWNER" && <MemberManager vehicleId={vehicle.id} />}
    </section>
  </main>;
}
