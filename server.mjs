import {createServer} from 'node:http'
import {mkdir,appendFile,readFile} from 'node:fs/promises'
import {join,extname,dirname,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {validate,makeRecord} from './validate.mjs'
const here=dirname(fileURLToPath(import.meta.url))
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.jpeg':'image/jpeg'}
export const dbDir=resolve(process.env.YLC_DATA_DIR||join(here,'private-data'))
export function siteServer(dir=dbDir){
 if(dir===join(here,'web')||dir.startsWith(join(here,'web')+'/'))throw Error('询价记录必须保存在网站公开目录以外')
 return createServer(async(req,res)=>{
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('Cache-Control','no-store')
  res.setHeader('Referrer-Policy','no-referrer')
  res.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'")
  const send=(code,data)=>{res.writeHead(code,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(data))}
  let path
  try{path=decodeURIComponent(new URL(req.url,'http://localhost').pathname)}catch{return send(400,{error:'请求地址错误'})}
  if(path==='/api/quote'){
   if(req.method!=='POST')return send(405,{error:'仅允许提交'})
   if(!req.headers['content-type']?.startsWith('application/json')||req.headers['sec-fetch-site']==='cross-site')return send(403,{error:'请在本站提交'})
   let value
   try{
    if(Number(req.headers['content-length'])>90000)return send(413,{error:'请分批提交'})
    const parts=[];let bytes=0
    for await(const chunk of req){bytes+=chunk.length;if(bytes>90000)return send(413,{error:'请分批提交'});parts.push(chunk)}
    const raw=Buffer.concat(parts).toString('utf8')
    if(raw.length>50000)return send(413,{error:'请分批提交'})
    value=validate(JSON.parse(raw))
   }catch{value=null}
   if(!value)return send(400,{error:'请检查型号、数量和联系信息'})
   try{
    const record=makeRecord(value)
    await mkdir(dir,{recursive:true,mode:0o700})
    await appendFile(join(dir,'inquiries.jsonl'),JSON.stringify(record)+'\n',{encoding:'utf8',mode:0o600,flush:true})
    return send(201,{reference:record.reference})
   }catch{return send(503,{error:'暂时无法保存'})}
  }
  if(req.method!=='GET'&&req.method!=='HEAD')return send(405,{})
  if(path==='/')path='/index.html'
  if(!['/index.html','/site.js','/style.css','/favicon.svg'].includes(path)&&!/^\/(img|logos)\/[\w.-]+\.(png|webp|svg|jpg|jpeg)$/i.test(path))return send(404,{})
  try{
   const data=await readFile(join(here,'web',path.slice(1)))
   res.writeHead(200,{'Content-Type':mime[extname(path).toLowerCase()],'Content-Length':data.length,'Cache-Control':'no-cache'})
   res.end(req.method==='HEAD'?undefined:data)
  }catch{return send(404,{})}
 })
}
if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const host=process.env.HOST||'127.0.0.1',port=Number(process.env.PORT||8080)
 siteServer().listen(port,host,()=>console.log('厦门亿隆畅科技有限公司  http://'+host+':'+port+'/\n询价记录保存在 '+dbDir+'\n按 Ctrl+C 停止网站服务'))
}
