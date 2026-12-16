export function validate(x){
 if(!x||typeof x!=='object'||x.website!==''||x.consent!==true||!Array.isArray(x.items)||x.items.length>100)return null
 const text=(s,n)=>typeof s==='string'&&s.trim().length<=n?s.trim():''
 const customer=text(x.customer,60),contact=text(x.contact,120),note=text(x.note,3000)
 if(!customer||!contact||typeof x.note!=='string'||x.note.length>3000||(!x.items.length&&note.length<2))return null
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact)&&!(/^[+()0-9 -]+$/.test(contact)&&/^\d{7,16}$/.test(contact.replace(/\D/g,''))))return null
 const items=[]
 for(const row of x.items){
   const label=text(row?.label,180)
   if(!label||!Number.isInteger(row.qty)||row.qty<1||row.qty>999999)return null
   items.push({label:label.replace(/[\r\n]/g,' '),qty:row.qty})
 }
 return {customer,contact,note,items}
}
export function makeRecord(data){
 return {reference:'YLC'+crypto.randomUUID().replace(/-/g,'').slice(0,12).toUpperCase(),createdAt:Date.now(),customer:data.customer,contact:data.contact,note:data.note,items:data.items.map(x=>x.label+' × '+x.qty).join('\n')}
}
