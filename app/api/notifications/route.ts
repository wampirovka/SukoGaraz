import {NextResponse} from "next/server";
import {auth} from "@/auth";
import {prisma} from "@/lib/prisma";
export async function GET(){
 const session=await auth();if(!session?.user?.id)return NextResponse.json({error:"Nepřihlášen."},{status:401});
 const notifications=await prisma.notification.findMany({where:{userId:session.user.id},orderBy:{createdAt:"desc"},take:30});
 return NextResponse.json({notifications,unread:notifications.filter(x=>!x.readAt).length});
}
export async function PATCH(request:Request){
 const session=await auth();if(!session?.user?.id)return NextResponse.json({error:"Nepřihlášen."},{status:401});
 let body:unknown;try{body=await request.json();}catch{return NextResponse.json({error:"Neplatný požadavek."},{status:400});}
 const parsed=(await import("zod")).z.object({id:(await import("zod")).z.string().optional(),all:(await import("zod")).z.boolean().optional()}).refine(v=>Boolean(v.id)||v.all===true).safeParse(body);
 if(!parsed.success)return NextResponse.json({error:"Neplatná změna."},{status:400});
 await prisma.notification.updateMany({where:{userId:session.user.id,readAt:null,...(parsed.data.id?{id:parsed.data.id}:{})},data:{readAt:new Date()}});
 return NextResponse.json({success:true});
}
