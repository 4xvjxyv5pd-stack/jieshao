'use client'
import {useState,useEffect,useRef} from 'react'
import {ClipboardList,MessageSquareText,Phone,CheckCircle2,Copy,Share2,Plus,Minus,Download,Trash2,Send,X} from 'lucide-react'
import {typeName,type Product,type Line,notice,catalog,cats,company,tel,phone} from './data'

function Box({title,close,children,small=false}:{title:string,close:()=>void,children:React.ReactNode,small?:boolean}){
 const ref=useRef<HTMLDialogElement>(null)
 useEffect(()=>{const el=ref.current!;el.showModal();document.body.style.overflow='hidden';return()=>{el.close();document.body.style.overflow=''}},[])
 return <dialog ref={ref} aria-label={title} className={small?'small':''} onCancel={close} onClick={e=>{if(e.target===e.currentTarget)close()}}>
 <div className="inside"><div className="dialogTitle"><h2>{title}</h2><button aria-label="关闭" className="icon" onClick={close}><X/></button></div>{children}</div></dialog>
}
function Step({qty,change}:{qty:number,change:(x:number)=>void}){
 return <div className="step"><button aria-label="减少数量" disabled={qty<=1} onClick={()=>change(qty-1)}><Minus/></button>
 <input aria-label="采购数量" type="number" min={1} max={999999} value={qty||''} onFocus={e=>e.target.select()} onChange={e=>change(Math.max(0,Math.min(999999,Math.floor(+e.target.value))))} onBlur={()=>{if(!qty)change(1)}}/><button aria-label="增加数量" disabled={qty>=999999} onClick={()=>change(qty+1)}><Plus/></button></div>
}
export function Details({p,close,add}:{p:Product,close:()=>void,add:(p:Product,n:number,open:boolean)=>void}){
 const [n,set]=useState(1)
 return <Box title="产品详情" close={close}><div className="details">
 <div className="photo">{p.img?<img src={'./img/'+p.img} alt={p.no}/>:<div className="noPic">{p.b.logo?<img src={'./logos/'+p.b.logo} alt={p.b.en}/>:<strong>{p.b.en}</strong>}<p>{cats[p.cat]}</p></div>}</div>
 <div><a className="blue" href={catalog(p.b)} onClick={close}>{p.b.cn} {p.b.en}</a><h2>{p.no}</h2><p>{p.name} · {typeName(p)}</p><p className="muted">产品类目　{cats[p.cat]}</p>
 <div className="line">采购数量 <Step qty={n} change={set}/></div>
 <div className="buttons"><button className="secondary" onClick={()=>add(p,n||1,false)}><Plus/>加入询价单</button><button className="primary" onClick={()=>add(p,n||1,true)}>立即询价</button></div></div></div>
 <div className="callrow"><span>{notice}</span><a href={tel}><Phone/>陈经理 {phone}</a></div>
 <small>型号、系列与图片仅供参考，具体规格、价格和交期以询价确认为准。</small></Box>
}
export function Contact({close,ask}:{close:()=>void,ask:()=>void}){
 const [copied,set]=useState(false)
 return <Box title="联系公司经理" close={close} small><div className="contactInfo"><img width={56} src="./favicon.svg" alt=""/>
 <h3>{company}</h3><p>陈经理 · 工控产品咨询与报价</p><strong>{phone}</strong>
 <button className="plain" onClick={async()=>{try{await navigator.clipboard.writeText(phone);set(true)}catch{window.prompt('请复制电话号码',phone)}}}><Copy/>{copied?'号码已复制':'复制号码'}</button>
 <div className="buttons"><a className="primary" href={tel}><Phone/>拨打电话</a><button className="secondary" onClick={ask}><MessageSquareText/>在线询价</button></div></div></Box>
}
export function Inquiry({lines,update,close,note,setNote}:{lines:Line[],update:(l:Line[])=>void,close:()=>void,note:string,setNote:(t:string)=>void}){
 const [manual,write]=useState(''),[qty,set]=useState(1),[sending,busy]=useState(false),[ref,receipt]=useState(''),[err,error]=useState(''),[copied,copy]=useState(false),[share,enable]=useState(false)
 const [offline,local]=useState(false)
 useEffect(()=>{enable(!!navigator.share);local(location.protocol==='file:')},[])
 const items=manual.trim()?[...lines,{label:manual.trim(),qty:qty||1,img:''}]:lines
 const ready=items.length>0||note.trim().length>1
 const content=['陈经理您好，我想咨询以下工控产品的价格和交期。',...items.map((v,i)=>(i+1)+'. '+v.label+' × '+v.qty),note].join('\n')
 function download(){
 const data=[['产品或型号','数量'],...items.map(x=>[x.label,String(x.qty)]),...(note?[['备注',note]]:[]),[company,'陈经理 '+phone]]
 const text=data.map(row=>row.map(s=>'"'+(/^[\s]*[=+@-]/.test(s)?"'":'')+s.replaceAll('"','""')+'"').join(',')).join('\r\n')
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob(['\ufeff'+text],{type:'text/csv;charset=utf-8'}));link.download='亿隆畅工控询价单.csv';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),3000)
 }
 async function send(e:React.FormEvent<HTMLFormElement>){
 e.preventDefault()
 if(offline)return
 if(!ready){error('请输入产品型号或采购需求。');return}
 if(items.length>100){error('每份询价单最多 100 项，请分批提交。');return}
 const f=new FormData(e.currentTarget);busy(true);error('')
 try{
 const res=await fetch('/api/quote',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({customer:f.get('customer'),contact:f.get('contact'),consent:f.get('consent')==='on',website:f.get('website'),note,items:items.map(x=>({qty:x.qty||1,label:x.label}))})})
 const result=await res.json() as {reference?:string}
 if(!res.ok||!result.reference)throw Error()
 receipt(result.reference);update([]);setNote('')
 }catch{error('未能提交，请检查手机号码或邮箱后重试，或直接致电陈经理。')}finally{busy(false)}
 }
 return <Box title={ref?'询价已提交':'我的询价单'} close={close}>
 {ref?<div className="contactInfo"><CheckCircle2 size={52} color="#095ef3"/><h2>询价单已保存</h2><p>询价编号　<b>{ref}</b></p><p>如需跟进，请致电陈经理并提供此编号。</p><a className="primary" href={tel}><Phone/>{phone}</a></div>:<>
 <div className="callrow"><div><b>联系陈经理</b><small>{company}</small></div><a href={tel}><Phone/>{phone}</a></div>
 {lines.map((v,i)=><div className="cartLine" key={i}>{v.img?<img src={'./img/'+v.img} alt=""/>:<ClipboardList/>}<b>{v.label}</b>
 <Step qty={v.qty} change={n=>update(lines.map((x,j)=>i===j?{...x,qty:n}:x))}/><button className="icon" aria-label="删除此项" onClick={()=>update(lines.filter((_,j)=>j!==i))}><Trash2/></button></div>)}
 <div className="manual"><input placeholder="手动输入品牌、型号" aria-label="手动输入品牌型号" maxLength={160} value={manual} onChange={e=>write(e.target.value)}/><Step qty={qty} change={set}/><button className="secondary" disabled={!manual.trim()||lines.length>=100} onClick={()=>{update(items);write('');set(1)}}><Plus/>添加</button></div>
 <form onSubmit={send}><label>采购需求<textarea maxLength={3000} rows={3} value={note} onChange={e=>setNote(e.target.value)} placeholder="可粘贴整份采购清单，或描述产品规格、数量和期望交期。"/></label>
 <div className="tools"><button type="button" disabled={!ready} onClick={async()=>{try{await navigator.clipboard.writeText(content);copy(true);setTimeout(()=>copy(false),2000)}catch{window.prompt('请复制询价内容',content)}}}><Copy/>{copied?'已复制':'复制清单'}</button><button type="button" disabled={!ready} onClick={download}><Download/>导出清单</button>
 {share&&<button type="button" disabled={!ready} onClick={()=>navigator.share({title:'亿隆畅工控询价单',text:content}).catch(()=>{})}><Share2/>分享清单</button>}</div>
 {offline?<div className="offline">当前为离线版，可导出清单或致电陈经理。启动网站服务后即可在线提交。</div>:<>
 <div className="fields"><label>联系人<input required name="customer" maxLength={60} placeholder="您的称呼"/></label><label>手机号或邮箱<input required name="contact" maxLength={120} placeholder="方便经理回复报价"/></label></div>
 <input type="hidden" name="website" value=""/>
 <label className="permission"><input type="checkbox" name="consent" required/>同意由厦门亿隆畅科技有限公司保存以上信息，用于本次询价及回复。</label>
 {err&&<p style={{color:'#b33020'}} role="alert">{err}</p>}<button className="primary submit" disabled={sending}><Send/>{sending?'正在提交…':'提交询价单'}</button></>}
 </form></>}</Box>
}
