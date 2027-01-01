import {NextResponse} from "next/server";
import {randomUUID} from "node:crypto";
import {mkdir,writeFile} from "node:fs/promises";
import path from "node:path";
import {auth} from "@/auth";
import {prisma} from "@/lib/prisma";
import {getVehicleAccess} from "@/lib/authz";
export const runtime="nodejs";
const maxBytes=15*1024*1024;
const allowed=new Set(["application/pdf","image/jpeg","image/png","image/webp"]);
function matchesSignature(type:string,bytes:Uint8Array){
 if(type==="application/pdf")return new TextDecoder().decode(bytes.slice(0,5))==="%PDF-";
 if(type==="image/jpeg")return bytes[0]===0xff&&bytes[1]===0xd8&&bytes[2]===0xff;
 if(type==="image/png")return bytes[0]===0x89&&bytes[1]===0x50&&bytes[2]===0x4e&&bytes[3]===0x47;
 if(type==="image/webp")return new TextDecoder().decode(bytes.slice(0,4))==="RIFF"&&new TextDecoder().decode(bytes.slice(8,12))==="WEBP";
 return false;
}
const kinds=["INVOICE","RECEIPT","MOT_REPORT","SERVICE","INSURANCE","VEHICLE_DOCUMENT","PHOTO","OTHER"] as const;
export async function GET(_request:Request,context:{params:Promise<{vehicleId:string}>}){
 const session=await auth();if(!session?.user?.id)return NextResponse.json({error:"Nepřihlášen."},{status:401});
 const {vehicleId}=await context.params;const access=await getVehicleAccess(vehicleId,session.user.id);
 if(!access)return NextResponse.json({error:"Vozidlo nebylo nalezeno."},{status:404});
 const documents=await prisma.document.findMany({where:{vehicleId},orderBy:{createdAt:"desc"},select:{id:true,kind:true,fileName:true,mimeType:true,sizeBytes:true,description:true,createdAt:true,uploadedBy:{select:{name:true,email:true}}}});
 return NextResponse.json({documents:documents.map(d=>({...d,sizeBytes:Number(d.sizeBytes)}))});
}
export async function POST(request:Request,context:{params:Promise<{vehicleId:string}>}){
 const session=await auth();if(!session?.user?.id)return NextResponse.json({error:"Nepřihlášen."},{status:401});
 const {vehicleId}=await context.params;const access=await getVehicleAccess(vehicleId,session.user.id);
 if(!access)return NextResponse.json({error:"Vozidlo nebylo nalezeno."},{status:404});
 let form:FormData;try{form=await request.formData();}catch{return NextResponse.json({error:"Neplatný formulář."},{status:400});}
 const file=form.get("file"),kind=form.get("kind"),description=form.get("description");
 if(!(file instanceof File))return NextResponse.json({error:"Vyberte soubor."},{status:400});
 if(file.size<1||file.size>maxBytes)return NextResponse.json({error:"Soubor musí mít velikost do 15 MB."},{status:400});
 if(!allowed.has(file.type))return NextResponse.json({error:"Povolené jsou pouze PDF, JPG, PNG a WEBP."},{status:400});
 if(typeof kind!=="string"||!(kinds as readonly string[]).includes(kind))return NextResponse.json({error:"Neplatný typ dokumentu."},{status:400});
 const bytes=Buffer.from(await file.arrayBuffer());
 if(!matchesSignature(file.type,bytes.subarray(0,16)))return NextResponse.json({error:"Obsah souboru neodpovídá deklarovanému typu."},{status:400});
 const safeName=file.name.replace(/[^\\p{L}\\p{N}._ -]/gu,"_").slice(0,180)||"dokument";
 const storageDir=path.resolve(process.env.PRIVATE_UPLOAD_DIR||path.join(process.cwd(),"private-uploads"));
 const storageKey=randomUUID();
 try{
  await mkdir(storageDir,{recursive:true});
  await writeFile(path.join(storageDir,storageKey),bytes,{flag:"wx",mode:0o600});
  const document=await prisma.$transaction(async tx=>{
   const created=await tx.document.create({data:{vehicleId,uploadedById:session.user!.id,kind:kind as typeof kinds[number],fileName:safeName,storageKey,mimeType:file.type,sizeBytes:BigInt(file.size),description:typeof description==="string"?description.slice(0,2000):null}});
   await tx.auditLog.create({data:{userId:session.user!.id,vehicleId,action:"VEHICLE_DOCUMENT_UPLOADED",entityType:"Document",entityId:created.id}});
   return created;
  });
  return NextResponse.json({document:{id:document.id,fileName:document.fileName,kind:document.kind,mimeType:document.mimeType,sizeBytes:file.size,createdAt:document.createdAt}},{status:201});
 }catch{
  const {unlink}=await import("node:fs/promises");await unlink(path.join(storageDir,storageKey)).catch(()=>undefined);
  return NextResponse.json({error:"Dokument se nepodařilo bezpečně uložit."},{status:500});
 }
}
