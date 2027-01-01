import {NextResponse} from "next/server";
import {readFile} from "node:fs/promises";
import path from "node:path";
import {auth} from "@/auth";
import {prisma} from "@/lib/prisma";
import {getVehicleAccess} from "@/lib/authz";
import {canDeleteDocument} from "@/lib/access-policy";
export const runtime="nodejs";
export async function GET(_request:Request,context:{params:Promise<{vehicleId:string;documentId:string}>}){
 const session=await auth();if(!session?.user?.id)return NextResponse.json({error:"Nepřihlášen."},{status:401});
 const {vehicleId,documentId}=await context.params;const access=await getVehicleAccess(vehicleId,session.user.id);
 if(!access)return NextResponse.json({error:"Dokument nebyl nalezen."},{status:404});
 const doc=await prisma.document.findFirst({where:{id:documentId,vehicleId},select:{storageKey:true,fileName:true,mimeType:true}});
 if(!doc)return NextResponse.json({error:"Dokument nebyl nalezen."},{status:404});
 const dir=path.resolve(process.env.PRIVATE_UPLOAD_DIR||path.join(process.cwd(),"private-uploads"));
 try{
  const bytes=await readFile(path.join(dir,doc.storageKey));
  const safeName=[...doc.fileName].map(char=>{const code=char.charCodeAt(0);return code>=32&&code<=126&&char!=="\""&&code!==92?char:"_";}).join("");
  return new NextResponse(new Uint8Array(bytes),{headers:{"Content-Type":doc.mimeType,"Content-Disposition":"attachment; filename=\""+safeName+"\"; filename*=UTF-8''"+encodeURIComponent(doc.fileName),"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}});
 }catch{return NextResponse.json({error:"Soubor nebyl nalezen v privátním úložišti."},{status:404});}
}

export async function DELETE(_request:Request,context:{params:Promise<{vehicleId:string;documentId:string}>}){
 const session=await auth();if(!session?.user?.id)return NextResponse.json({error:"Nepřihlášen."},{status:401});
 const {vehicleId,documentId}=await context.params;const access=await getVehicleAccess(vehicleId,session.user.id);
 if(!access)return NextResponse.json({error:"Dokument nebyl nalezen."},{status:404});
 const doc=await prisma.document.findFirst({where:{id:documentId,vehicleId},select:{id:true,storageKey:true,uploadedById:true}});
 if(!doc||!canDeleteDocument(access.role,session.user.id,doc.uploadedById))return NextResponse.json({error:"Dokument nebyl nalezen."},{status:404});
 const dir=path.resolve(process.env.PRIVATE_UPLOAD_DIR||path.join(process.cwd(),"private-uploads"));
 const {unlink}=await import("node:fs/promises");
 await prisma.$transaction(async tx=>{
  await tx.document.delete({where:{id:doc.id}});
  await tx.auditLog.create({data:{userId:session.user!.id,vehicleId,action:"VEHICLE_DOCUMENT_DELETED",entityType:"Document",entityId:doc.id}});
 });
 await unlink(path.join(dir,doc.storageKey)).catch(()=>undefined);
 return NextResponse.json({success:true});
}
