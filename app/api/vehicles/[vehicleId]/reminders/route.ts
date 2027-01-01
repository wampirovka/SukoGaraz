import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { getVehicleAccess } from "@/lib/authz";
import { canManageReminder } from "@/lib/access-policy";

const kinds=["MOT","EMISSIONS","INSURANCE","HIGHWAY_VIGNETTE","OIL","TIMING_BELT","BRAKE_FLUID","TIRES","BATTERY","AIR_CONDITIONING","CUSTOM"] as const;
const createSchema=z.object({
 kind:z.enum(kinds).default("CUSTOM"),
 title:z.string().trim().min(1).max(160),
 description:z.string().trim().max(3000).optional().nullable(),
 dueAt:z.string().datetime().optional().nullable(),
 dueOdometerKm:z.number().int().min(0).max(10000000).optional().nullable(),
 repeatDays:z.number().int().min(1).max(3650).optional().nullable(),
 repeatKm:z.number().int().min(1).max(1000000).optional().nullable()
}).refine(v=>v.dueAt||v.dueOdometerKm!=null,{message:"Zadejte datum nebo kilometrický interval."});
export async function GET(_request:Request,context:{params:Promise<{vehicleId:string}>}){
 const session=await auth();if(!session?.user?.id)return NextResponse.json({error:"Nepřihlášen."},{status:401});
 const {vehicleId}=await context.params;const access=await getVehicleAccess(vehicleId,session.user.id);
 if(!access)return NextResponse.json({error:"Vozidlo nebylo nalezeno."},{status:404});
 const reminders=await prisma.reminder.findMany({where:{vehicleId},orderBy:[{isCompleted:"asc"},{dueAt:"asc"}]});
 return NextResponse.json({reminders});
}
export async function POST(request:Request,context:{params:Promise<{vehicleId:string}>}){
 const session=await auth();if(!session?.user?.id)return NextResponse.json({error:"Nepřihlášen."},{status:401});
 const {vehicleId}=await context.params;const access=await getVehicleAccess(vehicleId,session.user.id);
 if(!access)return NextResponse.json({error:"Vozidlo nebylo nalezeno."},{status:404});
 if(!canManageReminder(access.role))return NextResponse.json({error:"Připomínky může spravovat pouze majitel vozidla."},{status:404});
 let body:unknown;try{body=await request.json();}catch{return NextResponse.json({error:"Neplatný požadavek."},{status:400});}
 const parsed=createSchema.safeParse(body);if(!parsed.success)return NextResponse.json({error:"Zadejte název a alespoň datum nebo kilometrický termín."},{status:400});
 const d=parsed.data;
 const reminder=await prisma.$transaction(async tx=>{
  const item=await tx.reminder.create({data:{vehicleId,createdById:session.user!.id,kind:d.kind,title:d.title,description:d.description||null,dueAt:d.dueAt?new Date(d.dueAt):null,dueOdometerKm:d.dueOdometerKm??null,repeatDays:d.repeatDays??null,repeatKm:d.repeatKm??null}});
  await tx.auditLog.create({data:{userId:session.user!.id,vehicleId,action:"VEHICLE_REMINDER_CREATED",entityType:"Reminder",entityId:item.id}});
  return item;
 });
 return NextResponse.json({reminder},{status:201});
}
export async function PATCH(request:Request,context:{params:Promise<{vehicleId:string}>}){
 const session=await auth();if(!session?.user?.id)return NextResponse.json({error:"Nepřihlášen."},{status:401});
 const {vehicleId}=await context.params;const access=await getVehicleAccess(vehicleId,session.user.id);
 if(!access)return NextResponse.json({error:"Vozidlo nebylo nalezeno."},{status:404});
 if(!canManageReminder(access.role))return NextResponse.json({error:"Připomínky může spravovat pouze majitel vozidla."},{status:404});
 let body:unknown;try{body=await request.json();}catch{return NextResponse.json({error:"Neplatný požadavek."},{status:400});}
 const parsed=z.object({id:z.string().min(1),isCompleted:z.boolean()}).safeParse(body);
 if(!parsed.success)return NextResponse.json({error:"Neplatná změna připomínky."},{status:400});
 const existing=await prisma.reminder.findFirst({where:{id:parsed.data.id,vehicleId}});
 if(!existing)return NextResponse.json({error:"Připomínka nebyla nalezena."},{status:404});
 const item=await prisma.$transaction(async tx=>{
  const updated=await tx.reminder.update({where:{id:existing.id},data:{isCompleted:parsed.data.isCompleted,completedAt:parsed.data.isCompleted?new Date():null}});
  if(parsed.data.isCompleted&&(existing.repeatDays||existing.repeatKm)){
   const nextDueAt=existing.repeatDays?(existing.dueAt?new Date(existing.dueAt.getTime()+existing.repeatDays*86400000):null):null;
   const nextDueKm=existing.repeatKm?(existing.dueOdometerKm!=null?existing.dueOdometerKm+existing.repeatKm:null):null;
   await tx.reminder.create({data:{vehicleId,createdById:existing.createdById,kind:existing.kind,title:existing.title,description:existing.description,dueAt:nextDueAt,dueOdometerKm:nextDueKm,repeatDays:existing.repeatDays,repeatKm:existing.repeatKm}});
  }
  await tx.auditLog.create({data:{userId:session.user!.id,vehicleId,action:"VEHICLE_REMINDER_UPDATED",entityType:"Reminder",entityId:updated.id}});
  return updated;
 });
 return NextResponse.json({reminder:item});
}
