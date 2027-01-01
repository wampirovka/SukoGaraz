import Link from "next/link";
import { auth } from "@/auth";
import { redirect } from "next/navigation";

export default async function HomePage() {
  const session = await auth();
  if (session?.user) redirect("/garaz");
  return (
    <main className="flex min-h-screen items-center justify-center px-6 py-16">
      <section className="w-full max-w-3xl">
        <div className="mb-8 inline-flex items-center gap-3 rounded-full border border-white/10 bg-white/[0.03] px-4 py-2 text-sm text-zinc-300">
          <span className="h-2 w-2 rounded-full bg-yellow-400" /> Evidence vozidel bez chaosu
        </div>
        <h1 className="text-5xl font-black tracking-tight sm:text-7xl">Suko<span className="text-yellow-400">Garáž</span></h1>
        <p className="mt-6 max-w-xl text-lg leading-8 text-zinc-400">Auta, servis, tankování a náklady na jednom místě. Přehledná historie toho, co se s autem dělo a kolik to stálo.</p>
        <div className="mt-10 flex flex-wrap gap-3">
          <Link href="/prihlaseni" className="rounded-xl bg-yellow-400 px-6 py-3 font-bold text-black hover:bg-yellow-300">Přihlásit se</Link>
          <Link href="/registrace" className="rounded-xl border border-white/15 px-6 py-3 font-semibold text-white hover:bg-white/5">Vytvořit účet</Link>
        </div>
      </section>
    </main>
  );
}
