import Link from "next/link";
import { auth } from "@/auth";
import { redirect } from "next/navigation";

export default async function HomePage() {
  const session = await auth();
  if (session?.user) redirect("/garaz");
  return (
    <main className="relative flex min-h-screen items-center overflow-hidden px-5 py-16 sm:px-8">
      <div aria-hidden="true" className="pointer-events-none absolute -right-40 top-0 size-[34rem] rounded-full bg-yellow-400/[0.06] blur-3xl" />
      <section className="relative mx-auto grid w-full max-w-6xl items-center gap-14 lg:grid-cols-[1.1fr_.9fr]">
        <div>
          <div className="mb-8 inline-flex items-center gap-3 rounded-full border border-white/10 bg-white/[0.03] px-4 py-2 text-sm text-zinc-300">
            <span className="size-2 rounded-full bg-yellow-400 shadow-[0_0_14px_rgba(245,196,0,.8)]" /> Evidence vozidel bez chaosu
          </div>
          <h1 className="text-5xl font-black tracking-tight sm:text-7xl">Suko<span className="text-yellow-400">Garáž</span><span className="text-yellow-400">.</span></h1>
          <p className="mt-6 max-w-xl text-lg leading-8 text-zinc-400">Auta, servis, tankování a náklady na jednom místě. Přehledná historie toho, co se s autem dělo a kolik to stálo.</p>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link href="/registrace" className="rounded-xl bg-yellow-400 px-6 py-3 font-bold text-black shadow-lg shadow-yellow-400/10 transition hover:-translate-y-0.5 hover:bg-yellow-300">Vytvořit účet</Link>
            <Link href="/prihlaseni" className="rounded-xl border border-white/15 px-6 py-3 font-semibold text-white transition hover:border-yellow-400/40 hover:bg-white/5">Přihlásit se</Link>
          </div>
          <p className="mt-5 text-xs text-zinc-600">Soukromá garáž · Sdílení s mechanikem · Přehled nákladů</p>
        </div>
        <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-[#1a2229] to-[#101418] p-5 shadow-2xl shadow-black/30 sm:p-7">
          <div className="flex items-center justify-between border-b border-white/10 pb-4"><div><p className="text-xs font-bold uppercase tracking-[.2em] text-yellow-400">Přehled garáže</p><p className="mt-1 text-lg font-bold">Všechno pod kontrolou</p></div><span className="rounded-full border border-yellow-400/20 bg-yellow-400/10 px-3 py-1 text-xs text-yellow-300">SukoGaráž</span></div>
          <div className="mt-5 grid grid-cols-2 gap-3">
            <article className="rounded-2xl border border-white/10 bg-black/20 p-4"><p className="text-xs text-zinc-500">Vozidla</p><p className="mt-2 text-3xl font-black">01</p><p className="mt-1 text-xs text-zinc-500">Osobní garáž</p></article>
            <article className="rounded-2xl border border-white/10 bg-black/20 p-4"><p className="text-xs text-zinc-500">Evidence</p><p className="mt-2 text-3xl font-black text-yellow-300">360°</p><p className="mt-1 text-xs text-zinc-500">Celá historie auta</p></article>
          </div>
          <div className="mt-3 space-y-3">
            {["Servis a opravy","Tankování a náklady","Závady a připomínky","Dokumenty a časová osa"].map((item,index)=><div key={item} className="flex items-center gap-3 rounded-xl border border-white/5 bg-white/[.025] px-4 py-3"><span className="flex size-8 items-center justify-center rounded-lg bg-yellow-400/10 text-sm font-bold text-yellow-300">{index+1}</span><span className="text-sm text-zinc-300">{item}</span><span className="ml-auto text-xs text-zinc-600">✓</span></div>)}
          </div>
        </div>
      </section>
    </main>
  );
}
