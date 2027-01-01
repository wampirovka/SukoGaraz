import {NextResponse} from "next/server";
import {auth} from "@/auth";
import {prisma} from "@/lib/prisma";
import {getVehicleAccess,listVisibleServiceRecords} from "@/lib/authz";
import {canViewVehicleCosts} from "@/lib/access-policy";
export async function GET(_request:Request,context:{params:Promise<{vehicleId:string}>}){
 const session=await auth();if(!session?.user?.id)return NextResponse.json({error:"Nepřihlášen."},{status:401});
 const {vehicleId}=await context.params;const access=await getVehicleAccess(vehicleId,session.user.id);
 if(!access)return NextResponse.json({error:"Vozidlo nebylo nalezeno."},{status:404});
 const [services,defects,reminders,fuels,expenses]=await Promise.all([
  listVisibleServiceRecords(vehicleId,session.user.id),
  prisma.defect.findMany({where:{vehicleId},select:{id:true,title:true,status:true,severity:true,occurredAt:true},orderBy:{occurredAt:"desc"}}),
  prisma.reminder.findMany({where:{vehicleId},select:{id:true,title:true,isCompleted:true,dueAt:true,dueOdometerKm:true,createdAt:true},orderBy:{createdAt:"desc"}}),
  canViewVehicleCosts(access.role)?prisma.fuelEntry.findMany({where:{vehicleId},select:{id:true,occurredAt:true,fuelType:true,quantity:true,unit:true,totalPrice:true,odometerKm:true},orderBy:{occurredAt:"desc"}}):Promise.resolve([]),
  canViewVehicleCosts(access.role)?prisma.vehicleExpense.findMany({where:{vehicleId},select:{id:true,occurredAt:true,title:true,category:true,amount:true},orderBy:{occurredAt:"desc"}}):Promise.resolve([])
 ]);
 const events=[
  ...services.map(x=>({id:"service-"+x.id,type:"SERVICE",date:x.completedAt??x.receivedAt??x.createdAt,title:x.title,detail:x.workPerformed??x.complaint??"Servisní záznam",status:x.status})),
  ...defects.map(x=>({id:"defect-"+x.id,type:"DEFECT",date:x.occurredAt,title:x.title,detail:"Závada · "+x.severity,status:x.status})),
  ...reminders.map(x=>({id:"reminder-"+x.id,type:"REMINDER",date:x.dueAt??x.createdAt,title:x.title,detail:x.dueOdometerKm!=null?x.dueOdometerKm.toLocaleString("cs-CZ")+" km":"Připomínka",status:x.isCompleted?"COMPLETED":"ACTIVE"})),
  ...fuels.map(x=>({id:"fuel-"+x.id,type:"FUEL",date:x.occurredAt,title:x.fuelType,detail:Number(x.quantity)+" "+x.unit+" · "+x.odometerKm.toLocaleString("cs-CZ")+" km",amount:x.totalPrice!=null?Number(x.totalPrice):null})),
  ...expenses.map(x=>({id:"expense-"+x.id,type:"EXPENSE",date:x.occurredAt,title:x.title,detail:x.category,amount:Number(x.amount)}))
 ].sort((a,b)=>b.date.getTime()-a.date.getTime());
 return NextResponse.json({events});
}
