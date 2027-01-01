import {NextResponse} from "next/server";
import {prisma} from "@/lib/prisma";
import {sendReminderEmail} from "@/lib/mailer";
export const runtime="nodejs";
function daysBetween(a:Date,b:Date){return Math.floor((Date.UTC(a.getFullYear(),a.getMonth(),a.getDate())-Date.UTC(b.getFullYear(),b.getMonth(),b.getDate()))/86400000);}
export async function POST(request:Request){
 const secret=process.env.CRON_SECRET;
 if(!secret||request.headers.get("authorization")!=="Bearer "+secret)return NextResponse.json({error:"Nepovoleno."},{status:401});
 const reminders=await prisma.reminder.findMany({where:{isCompleted:false},include:{vehicle:{select:{id:true,make:true,model:true,ownerId:true,currentOdometerKm:true,owner:{select:{email:true}}}}}});
 const today=new Date();let created=0,sent=0;
 for(const reminder of reminders){
  const candidates:{key:string;title:string;body:string}[]=[];
  if(reminder.dueAt){
   const days=daysBetween(reminder.dueAt,today);
   const label=reminder.title+" · "+reminder.vehicle.make+" "+reminder.vehicle.model;
   if([30,14,7,0].includes(days))candidates.push({key:"reminder:"+reminder.id+":day:"+days,title:days===0?"Termín připomínky je dnes":"Blíží se termín: "+reminder.title,body:label+(days===0?" má termín dnes.":" má termín za "+days+" dní.")});
   else if(days<0)candidates.push({key:"reminder:"+reminder.id+":overdue",title:"Překročený termín: "+reminder.title,body:label+" měl termín "+reminder.dueAt.toLocaleDateString("cs-CZ")+"."});
  }
  if(reminder.dueOdometerKm!=null&&reminder.vehicle.currentOdometerKm!=null&&reminder.vehicle.currentOdometerKm>=reminder.dueOdometerKm)candidates.push({key:"reminder:"+reminder.id+":odometer",title:"Kilometrový termín: "+reminder.title,body:reminder.vehicle.make+" "+reminder.vehicle.model+" dosáhl "+reminder.vehicle.currentOdometerKm.toLocaleString("cs-CZ")+" km (termín "+reminder.dueOdometerKm.toLocaleString("cs-CZ")+" km)."});
  for(const candidate of candidates){
   const result=await prisma.notification.createMany({data:[{userId:reminder.vehicle.ownerId,kind:"IN_APP",title:candidate.title,body:candidate.body,sourceKey:candidate.key}],skipDuplicates:true});
   if(result.count>0)created++;
   if(process.env.SMTP_HOST&&process.env.MAIL_FROM){
    const pending=await prisma.notification.findUnique({where:{sourceKey:candidate.key},select:{id:true,sentAt:true}});
    if(pending&&!pending.sentAt){
     try{await sendReminderEmail(reminder.vehicle.owner.email,candidate.title,candidate.body);await prisma.notification.update({where:{id:pending.id},data:{sentAt:new Date()}});sent++;}catch{/* Retry on the next scheduled run. */}
    }
   }
  }
 }
 return NextResponse.json({created,sent});
}
