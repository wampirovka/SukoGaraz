import {NextResponse} from "next/server";
import {auth} from "@/auth";
import {prisma} from "@/lib/prisma";
import {requireVehicleOwner} from "@/lib/authz";
export const runtime="nodejs";
function cell(value:unknown){
 let text=value==null?"":value instanceof Date?value.toISOString().slice(0,10):String(value);
 if(text.length&&["=","+","-","@","\t","\r"].includes(text[0]))text="'"+text;
 return '"'+text.replace(/"/g,'""')+'"';
}
export async function GET(_request:Request,context:{params:Promise<{vehicleId:string}>}){
 const session=await auth();if(!session?.user?.id)return NextResponse.json({error:"Nepřihlášen."},{status:401});
 const {vehicleId}=await context.params;
 try{await requireVehicleOwner(vehicleId,session.user.id);}catch{return NextResponse.json({error:"Export je dostupný pouze majiteli vozidla."},{status:404});}
 const [vehicle,fuel,services,expenses,defects,reminders]=await Promise.all([
  prisma.vehicle.findUnique({where:{id:vehicleId},select:{make:true,model:true,registrationNumber:true}}),
  prisma.fuelEntry.findMany({where:{vehicleId},orderBy:{occurredAt:"asc"}}),
  prisma.serviceRecord.findMany({where:{vehicleId},include:{lines:true},orderBy:{createdAt:"asc"}}),
  prisma.vehicleExpense.findMany({where:{vehicleId},orderBy:{occurredAt:"asc"}}),
  prisma.defect.findMany({where:{vehicleId},orderBy:{occurredAt:"asc"}}),
  prisma.reminder.findMany({where:{vehicleId},orderBy:{createdAt:"asc"}})
 ]);
 if(!vehicle)return NextResponse.json({error:"Vozidlo nebylo nalezeno."},{status:404});
 const rows:string[][]=[["Typ","Datum","Vozidlo","Název","Kategorie / palivo","Stav / jednotka","Tachometr km","Množství","Jednotková cena Kč","Celkem Kč","Poznámka"]];
 const add=(type:string,date:Date|null,title:string,category:string,status:string,odo:number|null,qty:unknown,unitPrice:unknown,total:unknown,note:string|null)=>{
  rows.push([type,date,vehicle.make+" "+vehicle.model+" "+(vehicle.registrationNumber??""),title,category,status,odo,qty,unitPrice,total,note].map(cell));
 };
 for(const x of fuel)add("Tankování",x.occurredAt,x.station??x.fuelType,x.fuelType,x.unit,x.odometerKm,x.quantity,x.unitPrice,x.totalPrice,x.notes);
 for(const x of services){const date=x.completedAt??x.receivedAt??x.createdAt;if(x.lines.length===0)add("Servis",date,x.title,"","Bez položek",x.odometerKm,null,null,null,x.workPerformed??x.complaint);for(const line of x.lines)add("Servisní položka",date,x.title+" · "+line.name,line.type,line.unit??"",x.odometerKm,line.quantity,line.unitPrice,line.totalPrice,line.description);}
 for(const x of expenses)add("Ostatní náklad",x.occurredAt,x.title,x.category,"",null,null,null,x.amount,x.notes);
 for(const x of defects)add("Závada",x.occurredAt,x.title,x.category??"",x.status,x.odometerKm,null,null,null,x.description);
 for(const x of reminders)add("Připomínka",x.dueAt??x.createdAt,x.title,x.kind,x.isCompleted?"Dokončeno":"Aktivní",x.dueOdometerKm,null,null,null,x.description);
 const csv=String.fromCharCode(0xfeff)+rows.map(row=>row.join(";")).join(String.fromCharCode(13,10));
 const name=(vehicle.registrationNumber??vehicle.make+"-"+vehicle.model).replace(/[^a-zA-Z0-9_-]/g,"_");
 return new NextResponse(csv,{headers:{"Content-Type":"text/csv; charset=utf-8","Content-Disposition":"attachment; filename=\"sukogaraz-"+name+".csv\"","Cache-Control":"private, no-store"}});
}
