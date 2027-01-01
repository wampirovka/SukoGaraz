import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { getVehicleAccess } from "@/lib/authz";

const createSchema = z.object({
  title: z.string().trim().min(1).max(160),
  description: z.string().trim().max(5000).optional().nullable(),
  category: z.string().trim().max(80).optional().nullable(),
  severity: z.enum(["LOW","MEDIUM","HIGH","CRITICAL"]).default("MEDIUM"),
  occurredAt: z.string().datetime().optional(),
  odometerKm: z.number().int().min(0).max(10000000).optional().nullable()
});
const updateShape = {
  status: z.enum(["NEW","DIAGNOSED","WAITING","IN_PROGRESS","RESOLVED"]).optional(),
  severity: z.enum(["LOW","MEDIUM","HIGH","CRITICAL"]).optional(),
  description: z.string().trim().max(5000).optional().nullable(),
  category: z.string().trim().max(80).optional().nullable()
};
const updateSchema = z.object(updateShape).refine(value => Object.keys(value).length > 0);

export async function GET(_request: Request, context: { params: Promise<{ vehicleId: string }> }) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({error:"Nepřihlášen."},{status:401});
  const {vehicleId}=await context.params;
  const access=await getVehicleAccess(vehicleId,session.user.id);
  if(!access) return NextResponse.json({error:"Vozidlo nebylo nalezeno."},{status:404});
  const defects=await prisma.defect.findMany({where:{vehicleId},orderBy:[{status:"asc"},{occurredAt:"desc"}]});
  return NextResponse.json({defects});
}

export async function POST(request: Request, context: { params: Promise<{ vehicleId: string }> }) {
  const session=await auth();
  if(!session?.user?.id) return NextResponse.json({error:"Nepřihlášen."},{status:401});
  const {vehicleId}=await context.params;
  const access=await getVehicleAccess(vehicleId,session.user.id);
  if(!access) return NextResponse.json({error:"Vozidlo nebylo nalezeno."},{status:404});
  let body:unknown;
  try{body=await request.json();}catch{return NextResponse.json({error:"Neplatný požadavek."},{status:400});}
  const parsed=createSchema.safeParse(body);
  if(!parsed.success) return NextResponse.json({error:"Zkontrolujte název a údaje závady."},{status:400});
  const data=parsed.data;
  const defect=await prisma.$transaction(async tx=>{
    const created=await tx.defect.create({data:{
      vehicleId,title:data.title,description:data.description||null,category:data.category||null,
      severity:data.severity,occurredAt:data.occurredAt?new Date(data.occurredAt):new Date(),
      odometerKm:data.odometerKm??null
    }});
    await tx.auditLog.create({data:{userId:session.user!.id,vehicleId,action:"VEHICLE_DEFECT_CREATED",entityType:"Defect",entityId:created.id}});
    return created;
  });
  return NextResponse.json({defect},{status:201});
}

export async function PATCH(request: Request, context: { params: Promise<{ vehicleId: string }> }) {
  const session=await auth();
  if(!session?.user?.id) return NextResponse.json({error:"Nepřihlášen."},{status:401});
  const {vehicleId}=await context.params;
  const access=await getVehicleAccess(vehicleId,session.user.id);
  if(!access) return NextResponse.json({error:"Vozidlo nebylo nalezeno."},{status:404});
  let body:unknown;
  try{body=await request.json();}catch{return NextResponse.json({error:"Neplatný požadavek."},{status:400});}
  const parsed=z.object({id:z.string().min(1),...updateShape}).safeParse(body);
  if(!parsed.success) return NextResponse.json({error:"Neplatná změna závady."},{status:400});
  const {id,...changes}=parsed.data;
  const existing=await prisma.defect.findFirst({where:{id,vehicleId},select:{id:true}});
  if(!existing) return NextResponse.json({error:"Závada nebyla nalezena."},{status:404});
  const updated=await prisma.$transaction(async tx=>{
    const result=await tx.defect.update({where:{id},data:{
      ...changes,
      ...(changes.status==="RESOLVED"?{resolvedAt:new Date()}:changes.status?{resolvedAt:null}:{})
    }});
    await tx.auditLog.create({data:{userId:session.user!.id,vehicleId,action:"VEHICLE_DEFECT_UPDATED",entityType:"Defect",entityId:id}});
    return result;
  });
  return NextResponse.json({defect:updated});
}
