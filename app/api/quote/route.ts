import {getDb} from '@/db'
import {inquiries} from '@/db/schema'
import {z} from 'zod'
const input=z.object({
 customer:z.string().trim().min(1).max(60),
 contact:z.string().trim().max(120).refine(s=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)||(/^[+()0-9 -]+$/.test(s)&&/^\d{7,16}$/.test(s.replace(/\D/g,'')))),
 items:z.array(z.object({label:z.string().trim().min(1).max(180),qty:z.number().int().min(1).max(999999)})).max(100),
 note:z.string().trim().max(3000),consent:z.literal(true),website:z.literal('')
}).refine(x=>x.items.length>0||x.note.length>=2)
export async function POST(req:Request){
 if(!req.headers.get('content-type')?.startsWith('application/json')||req.headers.get('sec-fetch-site')==='cross-site')return new Response(null,{status:403})
 if(Number(req.headers.get('content-length'))>90000)return new Response(null,{status:413})
 const body=await req.text()
 if(body.length>50000)return new Response(null,{status:413})
 let data
 try{data=input.parse(JSON.parse(body))}catch{return Response.json({error:'请检查联系信息、型号和数量。'},{status:400})}
 const {customer,contact,note,items}=data,reference='YLC'+crypto.randomUUID().replace(/-/g,'').slice(0,12).toUpperCase()
 try{
 await getDb().insert(inquiries).values({reference,createdAt:Date.now(),customer,contact,note,items:items.map(p=>p.label+' × '+p.qty).join('\n')})
 return Response.json({reference},{status:201})
 }catch{return Response.json({error:'暂时无法保存，请稍后再试。'},{status:503})}
}
