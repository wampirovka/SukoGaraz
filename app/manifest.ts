import type { MetadataRoute } from "next";
export default function manifest():MetadataRoute.Manifest{
 return {
  name:"SukoGaráž",
  short_name:"SukoGaráž",
  description:"Správa vozidel, servisu a provozních nákladů.",
  start_url:"/garaz",
  scope:"/",
  display:"standalone",
  background_color:"#0b0e11",
  theme_color:"#0b0e11",
  lang:"cs",
  icons:[
   {src:"/icon.svg",sizes:"any",type:"image/svg+xml",purpose:"any"}
  ]
 };
}
