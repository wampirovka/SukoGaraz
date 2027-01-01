import { auth, signOut } from "@/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { VehicleForm } from "./VehicleForm";
import { InvitationList } from "./InvitationList";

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

  return (
    <main className="min-h-screen">
      <header className="flex items-center justify-between border-b border-white/10 px-6 py-5 lg:px-10">
        <Link href="/garaz" className="text-xl font-black">Suko<span className="text-yellow-400">Garáž</span></Link>
        <form action={async () => { "use server"; await signOut({ redirectTo: "/" }); }}>
          <button className="rounded-lg border border-white/15 px-4 py-2 text-sm text-zinc-300 hover:bg-white/5">Odhlásit</button>
        </form>
      </header>
      <section className="mx-auto max-w-6xl px-6 py-12">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-yellow-400">Osobní přehled</p>
        <h1 className="mt-3 text-4xl font-bold">Moje garáž</h1>
        <p className="mt-3 text-zinc-400">Přehled vozidel a jejich technických údajů.</p>
        <div className="mt-10 grid gap-4 sm:grid-cols-2">
          <article className="rounded-2xl border border-white/10 bg-garage-900 p-6"><p className="text-sm text-zinc-400">Dostupná vozidla</p><p className="mt-2 text-4xl font-bold">{vehicles.length}</p></article>
          <article className="rounded-2xl border border-white/10 bg-garage-900 p-6"><p className="text-sm text-zinc-400">Vlastní vozidla</p><p className="mt-2 text-4xl font-bold">{ownedCount}</p></article>
        </div>
        <InvitationList />
        <section className="mt-10">
          <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-bold">Vozidla</h2><span className="text-sm text-zinc-500">{vehicles.length} celkem</span></div>
          {vehicles.length === 0 ? (
            <div className="mt-4 rounded-2xl border border-dashed border-white/15 p-8 text-center text-zinc-400">Zatím tu není žádné vozidlo. Přidej první a začneme mu vést historii.</div>
          ) : (
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {vehicles.map((vehicle) => <Link href={`/garaz/vozidla/${vehicle.id}`} key={vehicle.id} className="rounded-2xl border border-white/10 bg-garage-900 p-5 transition hover:border-yellow-400/50"><div className="flex items-start justify-between gap-2"><h3 className="font-bold">{vehicle.make} {vehicle.model}</h3><span className="rounded-full bg-white/5 px-2 py-1 text-xs text-zinc-400">{vehicle.ownerId === session.user.id ? "Majitel" : "Mechanik"}</span></div><p className="mt-2 text-sm text-zinc-400">{vehicle.year ?? "Rok neuveden"} · {vehicle.registrationNumber ?? "Bez RZ"}</p><p className="mt-4 text-sm text-zinc-500">{vehicle.currentOdometerKm?.toLocaleString("cs-CZ") ?? "Tachometr neuveden"} km</p></Link>)}
            </div>
          )}
        </section>
        <section className="mt-10 rounded-2xl border border-white/10 bg-garage-900 p-6">
          <h2 className="text-xl font-bold">Přidat vozidlo</h2>
          <p className="mt-2 text-sm text-zinc-400">Základní údaje můžeš později upravit v detailu vozidla.</p>
          <VehicleForm />
        </section>
      </section>
    </main>
  );
}
