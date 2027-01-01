import Link from "next/link";
import { auth } from "@/auth";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getVehicleAccess } from "@/lib/authz";
import { VehicleEditor } from "./VehicleEditor";
import { MemberManager } from "./MemberManager";
import { ServiceManager } from "./ServiceManager";
import { FuelManager } from "./FuelManager";

export default async function VehiclePage({ params }: { params: Promise<{ vehicleId: string }> }) {
  const session = await auth();
  if (!session?.user?.id) redirect("/prihlaseni");
  const { vehicleId } = await params;
  const access = await getVehicleAccess(vehicleId, session.user.id);
  if (!access) notFound();
  const vehicle = await prisma.vehicle.findUnique({ where: { id: vehicleId } });
  if (!vehicle) notFound();
  return <main className="min-h-screen">
    <header className="border-b border-white/10 px-6 py-5"><div className="mx-auto flex max-w-6xl items-center justify-between"><Link href="/garaz" className="font-bold">← Moje garáž</Link><span className="text-sm text-zinc-500">{access.role === "OWNER" ? "Majitel" : "Mechanik"}</span></div></header>
    <section className="mx-auto max-w-4xl px-6 py-10">
      <p className="text-sm font-semibold uppercase tracking-[0.2em] text-yellow-400">Detail vozidla</p>
      <h1 className="mt-2 text-4xl font-bold">{vehicle.make} {vehicle.model}</h1>
      <p className="mt-2 text-zinc-400">{vehicle.year ?? "Rok neuveden"} · {vehicle.registrationNumber ?? "Bez RZ"} · {vehicle.currentOdometerKm?.toLocaleString("cs-CZ") ?? "Stav tachometru neuveden"} km</p>
      {access.role === "OWNER" ? <VehicleEditor vehicle={{
        id: vehicle.id, make: vehicle.make, model: vehicle.model, year: vehicle.year,
        registrationNumber: vehicle.registrationNumber, vin: vehicle.vin, generation: vehicle.generation,
        engine: vehicle.engine, fuelType: vehicle.fuelType, engineCapacityCc: vehicle.engineCapacityCc,
        powerKw: vehicle.powerKw, currentOdometerKm: vehicle.currentOdometerKm, color: vehicle.color, notes: vehicle.notes
      }} /> : <p className="mt-8 rounded-xl border border-white/10 p-5 text-zinc-300">Úpravy údajů vozidla může provádět pouze jeho majitel.</p>}
      {access.role === "OWNER" && <FuelManager vehicleId={vehicle.id} />}
      <ServiceManager vehicleId={vehicle.id} canCreate={true} />
      {access.role === "OWNER" && <MemberManager vehicleId={vehicle.id} />}
    </section>
  </main>;
}
