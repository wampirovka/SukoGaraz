import nodemailer from "nodemailer10";

function getTransport() {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT ?? 587);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (!host || !process.env.MAIL_FROM) throw new Error("SMTP_HOST and MAIL_FROM must be configured.");
  return nodemailer.createTransport({
    host, port, secure: port === 465,
    auth: user && pass ? { user, pass } : undefined
  });
}

async function send(to: string, subject: string, text: string, html: string) {
  const from = process.env.MAIL_FROM;
  if (!from) throw new Error("MAIL_FROM must be configured.");
  await getTransport().sendMail({ from, to, subject, text, html });
}

export async function sendVerificationEmail(email: string, token: string) {
  const base = process.env.APP_URL ?? process.env.AUTH_URL ?? "http://localhost:3000";
  const url = new URL("/api/auth/verify", base);
  url.searchParams.set("token", token);
  await send(email, "Ověření e-mailu | SukoGaráž",
    `Pro ověření e-mailové adresy otevřete tento odkaz: ${url.toString()}\nOdkaz platí 24 hodin.`,
    `<p>Pro ověření e-mailové adresy klikněte na odkaz:</p><p><a href="${url.toString()}">Ověřit e-mail</a></p><p>Odkaz platí 24 hodin.</p>`);
}

export async function sendPasswordResetEmail(email: string, token: string) {
  const base = process.env.APP_URL ?? process.env.AUTH_URL ?? "http://localhost:3000";
  const url = new URL("/obnova-hesla", base);
  url.searchParams.set("token", token);
  await send(email, "Obnova hesla | SukoGaráž",
    `Pro nastavení nového hesla otevřete tento odkaz: ${url.toString()}\nOdkaz platí 1 hodinu.`,
    `<p>Požádali jste o obnovu hesla. Otevřete odkaz:</p><p><a href="${url.toString()}">Nastavit nové heslo</a></p><p>Odkaz platí 1 hodinu. Pokud jste o obnovu nežádali, e-mail ignorujte.</p>`);
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, char => {
    switch (char) {
      case "&": return "&amp;";
      case "<": return "&lt;";
      case ">": return "&gt;";
      case '"': return "&quot;";
      case "'": return "&#39;";
      default: return char;
    }
  });
}

export async function sendReminderEmail(email: string, title: string, body: string) {
  const base = process.env.APP_URL ?? process.env.AUTH_URL ?? "http://localhost:3000";
  const url = new URL("/garaz", base);
  await send(email, title + " | SukoGaráž", body + "\n\nOtevřít garáž: " + url.toString(),
    "<p>" + escapeHtml(body) + "</p><p><a href=\"" + url.toString() + "\">Otevřít garáž</a></p>");
}
