import Link from "next/link";
import { RegistrationForm } from "./RegistrationForm";
export default function RegisterPage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-5 py-12">
      <section className="w-full max-w-md rounded-3xl border border-white/10 bg-garage-900 p-8 shadow-2xl">
        <Link href="/" className="text-sm text-zinc-400 hover:text-white">← SukoGaráž</Link>
        <h1 className="mt-8 text-3xl font-bold">Vytvořit účet</h1>
        <p className="mt-2 text-sm text-zinc-400">Vaše auta a jejich historie budou oddělené od ostatních uživatelů.</p>
        <RegistrationForm />
      </section>
    </main>
  );
}
