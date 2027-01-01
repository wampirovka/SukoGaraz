import type { Metadata } from "next";
import "./globals.css";
import { ServiceWorkerRegister } from "./ServiceWorkerRegister";
export const metadata: Metadata = {
  title: "SukoGaráž",
  description: "Přehledná evidence vozidel, servisu a provozních nákladů.",
  applicationName: "SukoGaráž",
  manifest: "/manifest.webmanifest",
  themeColor: "#0b0e11"
};
export default function RootLayout({children}:{children:React.ReactNode}) {
  return <html lang="cs"><body>{children}<ServiceWorkerRegister /></body></html>;
}
