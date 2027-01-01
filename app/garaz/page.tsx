import { auth, signOut } from "@/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { VehicleForm } from "./VehicleForm";
import { InvitationList } from "./InvitationList";
import { NotificationCenter } from "./NotificationCenter";

export default async function GaragePage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/prihlaseni");
  const vehicles = await prisma.vehicle.findMany({
    where: { OR: [
      { ownerId: session.user.id },
      { members: { some: { userId: session.user.id, acceptedAt: { not: null } } } }
    ] },
    select: { id: true, ownerId: true, make: true, model: true, year: true, registrationNumber: true, fuelType: true, currentOdometerKm: true },
    orderBy: { createdAt: "desc" }
  });
  const ownedCount = vehicles.filter(v => v.ownerId === session.user.id).length;
  const vehicleIds = vehicles.map(vehicle => vehicle.id);
  const [openDefects, activeReminders] = await Promise.all([
    prisma.defect.count({ where: { vehicleId: { in: vehicleIds }, status: { not: "RESOLVED" } } }),
    prisma.reminder.count({ where: { vehicleId: { in: vehicleIds }, isCompleted: false } })
  ]);

  return (
    <main className="min-h-screen">
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-white/10 bg-[#0b0e11]/90 px-6 py-5 backdrop-blur-xl lg:px-10">
        <Link href="/garaz" className="text-xl font-black">Suko<span className="text-yellow-400">Garáž</span></Link>
        <div className="flex items-center gap-3"><NotificationCenter /><form action={async () => { "use server"; await signOut({ redirectTo: "/" }); }}>
          <button className="rounded-lg border border-white/15 px-4 py-2 text-sm text-zinc-300 hover:bg-white/5">Odhlásit</button>
        </form></div>
      </header>
      <section className="mx-auto max-w-6xl px-6 py-10 lg:py-14">
        <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-[#1b2228] via-[#13191e] to-[#101418] p-7 shadow-2xl shadow-black/20 sm:p-10">
          <p className="text-xs font-bold uppercase tracking-[0.24em] text-yellow-400">Osobní přehled</p>
          <div className="mt-4 flex flex-wrap items-end justify-between gap-5">
            <div><h1 className="text-4xl font-black tracking-tight sm:text-5xl">Moje garáž<span className="text-yellow-400">.</span></h1><p className="mt-3 max-w-xl text-zinc-400">Vozidla, servisní historie a provozní náklady přehledně na jednom místě.</p></div>
            <div className="rounded-2xl border border-yellow-400/20 bg-yellow-400/10 px-5 py-3"><p className="text-xs text-zinc-400">Dostupná vozidla</p><p className="mt-1 text-3xl font-black text-yellow-300">{vehicles.length}</p></div>
          </div>
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <article className="rounded-2xl border border-white/10 bg-garage-900/80 p-6 transition hover:border-yellow-400/30"><p className="text-sm text-zinc-400">Dostupná vozidla</p><p className="mt-2 text-4xl font-bold">{vehicles.length}</p></article>
          <article className="rounded-2xl border border-white/10 bg-garage-900/80 p-6 transition hover:border-yellow-400/30"><p className="text-sm text-zinc-400">Vlastní vozidla</p><p className="mt-2 text-4xl font-bold">{ownedCount}</p></article>
          <article className="rounded-2xl border border-white/10 bg-garage-900/80 p-6 transition hover:border-yellow-400/30"><p className="text-sm text-zinc-400">Otevřené závady</p><p className="mt-2 text-4xl font-bold">{openDefects}</p></article>
          <article className="rounded-2xl border border-white/10 bg-garage-900/80 p-6 transition hover:border-yellow-400/30"><p className="text-sm text-zinc-400">Aktivní připomínky</p><p className="mt-2 text-4xl font-bold">{activeReminders}</p></article>
        </div>
        <InvitationList />
        <section className="mt-10">
          <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-bold">Vozidla</h2><span className="text-sm text-zinc-500">{vehicles.length} celkem</span></div>
          {vehicles.length === 0 ? (
            <div className="mt-4 rounded-2xl border border-dashed border-white/15 p-8 text-center text-zinc-400">Zatím tu není žádné vozidlo. Přidej první a začneme mu vést historii.</div>
          ) : (
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {vehicles.map((vehicle) => <Link href={`/garaz/vozidla/${vehicle.id}`} key={vehicle.id} className="group rounded-2xl border border-white/10 bg-gradient-to-br from-garage-900 to-[#0e1216] p-5 shadow-lg shadow-black/10 transition hover:-translate-y-0.5 hover:border-yellow-400/50 hover:shadow-yellow-400/5"><div className="flex items-start justify-between gap-2"><h3 className="font-bold transition group-hover:text-yellow-300">{vehicle.make} {vehicle.model}</h3><span className="rounded-full bg-white/5 px-2 py-1 text-xs text-zinc-400">{vehicle.ownerId === session.user.id ? "Majitel" : "Mechanik"}</span></div><p className="mt-2 text-sm text-zinc-400">{vehicle.year ?? "Rok neuveden"} · {vehicle.registrationNumber ?? "Bez RZ"}</p><p className="mt-4 text-sm text-zinc-500">{vehicle.currentOdometerKm?.toLocaleString("cs-CZ") ?? "Tachometr neuveden"} km</p></Link>)}
            </div>
          )}
        </section>
        <section className="mt-10 rounded-2xl border border-white/10 bg-gradient-to-br from-garage-900 to-[#0e1216] p-6 sm:p-8">
          <h2 className="text-xl font-bold">Přidat vozidlo</h2>
          <p className="mt-2 text-sm text-zinc-400">Základní údaje můžeš později upravit v detailu vozidla.</p>
          <VehicleForm />
        </section>
      </section>
    </main>
  );
}
