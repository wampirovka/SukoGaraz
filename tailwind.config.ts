import type { Config } from "tailwindcss";
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: { extend: { colors: { garage: { 950:"#0b0d0f",900:"#111418",800:"#191e23",700:"#252c33",500:"#f5c400" } } } },
  plugins: []
};
export default config;
