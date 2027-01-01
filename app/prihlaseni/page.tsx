import Link from "next/link";
import { loginAction } from "./actions";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ chyba?: string; registrace?: string; overeno?: string; overeni?: string }> }) {
  const params = await searchParams;
  return (
    <main className="flex min-h-screen items-center justify-center px-5 py-12">
      <section className="w-full max-w-md rounded-3xl border border-white/10 bg-garage-900 p-8 shadow-2xl">
        <Link href="/" className="text-sm text-zinc-400 hover:text-white">← SukoGaráž</Link>
        <h1 className="mt-8 text-3xl font-bold">Přihlášení</h1>
        <p className="mt-2 text-sm text-zinc-400">Přístup do vaší garáže.</p>
        {params.registrace && <p className="mt-5 rounded-xl border border-green-500/30 bg-green-500/10 p-3 text-sm text-green-200">Účet byl vytvořen. Ověřte e-mail pomocí odkazu, který jsme vám poslali.</p>}
        {params.overeno === "ok" && <p className="mt-5 rounded-xl border border-green-500/30 bg-green-500/10 p-3 text-sm text-green-200">E-mail byl ověřen. Nyní se můžete přihlásit.</p>}
        {params.overeni === "neplatne" && <p role="alert" className="mt-5 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-200">Ověřovací odkaz je neplatný nebo vypršel. Kontaktujte podporu.</p>}
        {params.overeni === "odeslano" && <p className="mt-5 rounded-xl border border-green-500/30 bg-green-500/10 p-3 text-sm text-green-200">Účet byl vytvořen. Pro přihlášení nejprve ověřte e-mail.</p>}
        {params.chyba && <p role="alert" className="mt-5 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-200">Přihlášení se nezdařilo. Zkontrolujte e-mail a heslo.</p>}
        <form action={loginAction} className="mt-7 space-y-4">
          <label className="block text-sm text-zinc-300">E-mail<input required type="email" name="email" autoComplete="email" className="mt-2 w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-white outline-none focus:border-yellow-400" /></label>
          <label className="block text-sm text-zinc-300">Heslo<input required type="password" name="password" autoComplete="current-password" className="mt-2 w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-white outline-none focus:border-yellow-400" /></label>
          <button className="w-full rounded-xl bg-yellow-400 px-5 py-3 font-bold text-black hover:bg-yellow-300">Přihlásit se</button>
        </form>
        <p className="mt-4 text-sm"><Link href="/overeni-emailu" className="text-zinc-400 hover:text-white">Nepřišel ověřovací e-mail?</Link></p>
        <p className="mt-4 text-sm"><Link href="/zapomenute-heslo" className="text-yellow-400 hover:text-yellow-300">Zapomněli jste heslo?</Link></p>
        <p className="mt-6 text-sm text-zinc-400">Ještě nemáte účet? <Link href="/registrace" className="font-semibold text-yellow-400">Registrace</Link></p>
      </section>
    </main>
  );
}
