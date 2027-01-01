import Link from "next/link";
import { ResetPasswordForm } from "./ResetPasswordForm";

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token = "" } = await searchParams;
  return <main className="flex min-h-screen items-center justify-center px-5 py-12">
    <section className="w-full max-w-md rounded-3xl border border-white/10 bg-garage-900 p-8 shadow-2xl">
      <Link href="/prihlaseni" className="text-sm text-zinc-400 hover:text-white">← Přihlášení</Link>
      <h1 className="mt-8 text-3xl font-bold">Nové heslo</h1>
      <p className="mt-2 text-sm text-zinc-400">Nastavte si nové heslo k účtu.</p>
      <ResetPasswordForm token={token} />
    </section>
  </main>;
}
