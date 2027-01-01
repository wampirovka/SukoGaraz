import { auth, signOut } from "@/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";

export default async function GaragePage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/prihlaseni");
  const vehicles = await prisma.vehicle.findMany({
    where: { OR: [
      { ownerId: session.user.id },
      { members: { some: { userId: session.user.id, acceptedAt: { not: null } } } }
    ] },
    select: { id: true, make: true, model: true, year: true, registrationNumber: true },
    orderBy: { createdAt: "desc" }
  });

  return (
    <main className="min-h-screen">
      <header className="flex items-center justify-between border-b border-white/10 px-6 py-5 lg:px-10">
        <div className="text-xl font-black">Suko<span className="text-yellow-400">Garáž</span></div>
        <form action={async () => { "use server"; await signOut({ redirectTo: "/" }); }}>
          <button className="rounded-lg border border-white/15 px-4 py-2 text-sm text-zinc-300 hover:bg-white/5">Odhlásit</button>
        </form>
      </header>
      <section className="mx-auto max-w-6xl px-6 py-12">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-yellow-400">Osobní přehled</p>
        <h1 className="mt-3 text-4xl font-bold">Moje garáž</h1>
        <p className="mt-3 text-zinc-400">Přihlášení funguje. Teď sem postupně přidáme vozidla, servis a provozní historii.</p>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <article className="rounded-2xl border border-white/10 bg-garage-900 p-6"><p className="text-sm text-zinc-400">Vozidla</p><p className="mt-2 text-4xl font-bold">{vehicles.length}</p></article>
          <article className="rounded-2xl border border-white/10 bg-garage-900 p-6"><p className="text-sm text-zinc-400">Účet</p><p className="mt-2 truncate text-lg font-semibold">{session.user.name ?? session.user.email}</p></article>
        </div>
        <section className="mt-10">
          <h2 className="text-xl font-bold">Vozidla</h2>
          {vehicles.length === 0 ? (
            <div className="mt-4 rounded-2xl border border-dashed border-white/15 p-8 text-center text-zinc-400">Zatím tu není žádné vozidlo. Modul pro přidávání vozidel bude následovat.</div>
          ) : (
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {vehicles.map((vehicle) => <article key={vehicle.id} className="rounded-2xl border border-white/10 bg-garage-900 p-5"><h3 className="font-bold">{vehicle.make} {vehicle.model}</h3><p className="mt-1 text-sm text-zinc-400">{vehicle.year ?? "Rok neuveden"} · {vehicle.registrationNumber ?? "Bez RZ"}</p></article>)}
            </div>
          )}
        </section>
      </section>
    </main>
  );
}
