import {readFile,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {dbDir} from './server.mjs'
const safe=s=>'"'+(/^[\s]*[=+@-]/.test(s)?"'":'')+String(s).replace(/"/g,'""')+'"'
let raw=''
try{raw=await readFile(join(dbDir,'inquiries.jsonl'),'utf8')}catch(e){if(e.code!=='ENOENT')throw e}
const rows=[['询价编号','提交时间（北京时间）','联系人','手机或邮箱','产品及数量','采购需求']]
for(const line of raw.split('\n').filter(Boolean)){
 const r=JSON.parse(line)
 rows.push([r.reference,new Date(r.createdAt).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',hour12:false}),r.customer,r.contact,r.items,r.note])
}
if(rows.length<2)console.log('暂时没有询价记录。')
else{
 const filename=join(dbDir,'询价汇总-'+Date.now()+'.csv')
 await writeFile(filename,'\ufeff'+rows.map(row=>row.map(safe).join(',')).join('\r\n'),{mode:0o600,flag:'wx'})
 console.log('已导出 '+(rows.length-1)+' 份询价单\n'+filename)
}
