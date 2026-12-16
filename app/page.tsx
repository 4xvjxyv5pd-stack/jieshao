'use client'
import {useState,useEffect} from 'react'
import {Phone,Headset,Search,ClipboardList,X,Menu,ChevronDown,ChevronRight,Plus,Check,Boxes,Settings2,PackageCheck,Globe2,Send,SearchX,Layers3,MessageSquareText} from 'lucide-react'
import {typeName,productId,brands,home,cats,name,all,products,notice,phone,company,tel,parse,catalog,url,label,pick,picks,regions,byBrand,matches,norm,type Product,type Line,type Brand} from './data'
import {Details,Contact,Inquiry} from './dialogs'
const nav=[['home','首页'],['brands','品牌中心'],['products','产品中心'],['services','采购服务'],['about','关于我们']]
const business=[{Icon:Boxes,title:'多品牌集中采购',text:'将不同品牌的型号、数量和交期放在同一份清单中，交由陈经理统一核对。'},{Icon:Settings2,title:'设备配套与选型',text:'提供设备用途、功率、电压和接口要求，沟通适用的控制、驱动和检测产品。'},{Icon:PackageCheck,title:'停产备件寻源',text:'提供产品铭牌、完整订货号和版本信息，咨询原型号货源或可选的替代方案。'}]
function Logo(){return <a className="logo" href="#home" aria-label={company+'首页'}><img src="./favicon.svg" alt=""/><span>亿隆畅科技<small>YILONGCHANG TECH</small></span></a>}
function Mark({b}:{b:Brand}){return b.logo?<img className={'mark '+b.logo.split('.')[0]} alt={b.en} src={'./logos/'+b.logo}/>:<b className="word">{b.en}</b>}
function Heading({title,link,text}:{title:string,link?:string,text?:string}){
 return <div className="heading"><h2><i/>{title}</h2>{link&&<a href={link}>{text}<ChevronRight size={17}/></a>}</div>
}
function Finder({initial='',view}:{initial?:string,view:(p:Product)=>void}){
 const [q,set]=useState(initial),[show,toggle]=useState(false)
 const key=norm(q),active=!!key&&show
 const bs=active?brands.filter(b=>byBrand(b,q)).sort((a,b)=>Number(!norm(a.cn+a.en).includes(key))-Number(!norm(b.cn+b.en).includes(key))).slice(0,4):[]
 const ps=active?all.filter(p=>matches(p,q)).sort((a,b)=>Number(!norm(a.no).includes(key))-Number(!norm(b.no).includes(key))).slice(0,4):[]
 function submit(){
 toggle(false)
 const b=key&&brands.find(x=>norm(x.cn)===key||norm(x.en)===key)
 location.hash=b?catalog(b):catalog(undefined,-1,q.trim())
 }
 return <div className="finder" onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node))toggle(false)}} onKeyDown={e=>{if(e.key==='Escape')toggle(false)}}>
 <form role="search" onSubmit={e=>{e.preventDefault();submit()}}><Search/><input maxLength={160} placeholder="请输入品牌、产品名称或型号" aria-label="搜索产品" autoComplete="off" value={q} onChange={e=>{set(e.target.value);toggle(true)}} onFocus={()=>toggle(true)}/>
 {q&&<button type="button" className="icon" aria-label="清空搜索" onClick={()=>set('')}><X size={18}/></button>}
 <button className="primary searchBtn">搜索</button></form>
 {active&&<div className="suggest">{!!bs.length&&<small>品牌</small>}{bs.map(b=><a key={b.en} href={catalog(b)} onClick={()=>toggle(false)}><b>{name(b)}</b>{b.cn?b.en:''}<span>{b.region}</span></a>)}
 {!!ps.length&&<small>型号及系列</small>}{ps.map(p=><button key={productId(p)} onClick={()=>{toggle(false);view(p)}}>{p.img&&<img src={'./img/'+p.img} alt=""/>}<b>{p.no}</b><span>{name(p.b)}</span></button>)}
 <button className="blue" onClick={submit}><Search size={17}/>查看“{q}”的全部结果</button></div>}</div>
}
function More({n,total,act}:{n:number,total:number,act:()=>void}){return total>n?<button className="more" onClick={act}>加载更多 <span>已显示 {n} / {total}</span><ChevronDown size={17}/></button>:null}
function Empty({request}:{request:()=>void}){
 return <div className="empty"><SearchX size={38}/><h3>未找到匹配的型号</h3><p>可直接提交品牌、型号或设备铭牌信息，由陈经理协助查找。</p><button className="primary" onClick={request}><MessageSquareText/>咨询所需型号</button></div>
}
function Directory({initial,kind,ask}:{initial:string,kind:number,ask:(s?:string)=>void}){
 const [q,set]=useState(initial),[reg,region]=useState(''),[k,cat]=useState(kind),[letter,select]=useState(''),[photo,only]=useState(false),[n,count]=useState(36)
 const list=brands.filter(b=>(!q||byBrand(b,q))&&(!reg||b.region===reg)&&(k===-1||b.cats.includes(k))&&(!letter||b.en[0].toUpperCase()===letter)&&(!photo||b.models.some(p=>p.img&&(k<0||k===p.cat))))
 if(letter)list.sort((a,b)=>a.en.localeCompare(b.en))
 function reset(){set('');region('');cat(-1);select('');only(false);count(36)}
 return <><div className="title"><h1>品牌中心</h1><p>收录 {brands.length} 个工控品牌，可按国家和地区、产品类目或首字母查找。</p></div>
 <div className="filters"><div className="filterTop">
 <div className="find"><Search size={19}/><input value={q} placeholder="搜索中英文品牌名或别称" aria-label="搜索品牌" onChange={e=>{set(e.target.value);count(36)}}/>{q&&<button onClick={()=>set('')} aria-label="清空"><X size={18}/></button>}</div>
 <label className="select"><select aria-label="国家和地区" value={reg} onChange={e=>{region(e.target.value);count(36)}}><option value="">全部国家和地区</option>{regions.map(x=><option key={x}>{x}</option>)}</select><ChevronDown/></label>
 <label className="select"><select aria-label="产品类目" value={k} onChange={e=>{cat(+e.target.value);count(36)}}><option value={-1}>全部产品类目</option>{cats.map((x,i)=><option key={x} value={i}>{x}</option>)}</select><ChevronDown/></label>
 <label className="only"><input type="checkbox" checked={photo} onChange={e=>{only(e.target.checked);count(36)}}/>仅看有图品牌</label></div>
 <div className="letters">{['',...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map(x=><button key={x} className={x===letter?'active':''} onClick={()=>{select(x);count(36)}}>{x||'全部'}</button>)}</div>
 </div>
 <div className="results"><h3>共 {list.length} 个品牌</h3><button onClick={reset}>重置筛选</button></div>
 <div className="dirGrid">{list.slice(0,n).map(b=><a className="dirCard" key={b.en} href={catalog(b,k)}>
 <div><Mark b={b}/><small>{b.region}</small></div>
 {b.cn&&<h3>{b.cn} <small>{b.en}</small></h3>}<p>{k>=0?cats[k]:b.cats.slice(0,3).map(i=>cats[i]).join(' · ')}{k<0&&b.cats.length>3?' 等':''}</p>
 <p className="example"><span>示例</span>{b.models.find(p=>(k<0||p.cat===k)&&p.kind!=='series')?.no||b.models.find(p=>k<0||p.cat===k)?.no}</p>
 <div className="meta">{b.cats.length} 个类目 · {b.models.length} 项产品<ChevronRight size={16}/></div></a>)}</div>
 {!list.length&&<Empty request={()=>ask(q)}/>}<More n={n} total={list.length} act={()=>count(n+36)}/></>
}
type GridProps={view:(p:Product)=>void,add:(p:Product)=>void,lines:Line[]}
function Grid({items,view,add,lines}:{items:Product[]}&GridProps){
 const [n,count]=useState(20)
 return <><div className="productGrid">{items.slice(0,n).map(p=>{
 const has=lines.some(v=>v.label===label(p))
 return <article className="card" key={productId(p)}><button onClick={()=>view(p)} className="info">
 {p.img?<div className="image"><img src={'./img/'+p.img} alt={p.name} loading="lazy"/></div>:<div className="typeCard"><Mark b={p.b}/><small>{cats[p.cat]}</small></div>}
 <div className="caption"><span>{name(p.b)} · {typeName(p)}</span><h3>{p.no}</h3><p>{p.name}</p></div></button>
 <button className={'add'+(has?' added':'')} onClick={()=>add(p)}>{has?<><Check/>已加入，再加一件</>:<><Plus/>加入询价单</>}</button></article>
 })}</div><More n={n} total={items.length} act={()=>count(n+20)}/></>
}
function Notice({act}:{act:()=>void}){return <div className="notice"><div><Headset/>{notice}</div><a href={tel}>陈经理　{phone}</a><button className="primary" onClick={act}>在线询价</button></div>}
function Grouped({items,view,lines,add}:{items:Product[]}&GridProps){
 const groups=[...new Set(items.map(p=>p.cat))].sort((a,b)=>a-b)
 return <div className="groups">{groups.map(code=>{
  const models=items.filter(p=>p.cat===code)
  return <section className="group" key={code}><div className="groupHead"><h3>{cats[code]}</h3><small>{models.length} 项</small></div>
  {models.map(p=>{
   const exists=lines.some(l=>l.label===label(p))
   return <article key={productId(p)} className="modelrow"><button className="rowInfo" onClick={()=>view(p)}>
   {p.img?<img loading="lazy" src={'./img/'+p.img} alt={p.name}/>:<span className="rowCode">{typeName(p)}</span>}
   <strong>{p.no}</strong><span className="modelName">{p.name}</span>{p.img&&typeName(p)!=='型号'&&<small>{typeName(p)}</small>}
   </button><button className="rowDetail" onClick={()=>view(p)}>查看详情</button><button className="add" onClick={()=>add(p)}>{exists?<><Check/>再加一件</>:<><Plus/>加入询价单</>}</button></article>
  })}</section>
 })}</div>
}
function Catalog({hash,ask,...props}:{hash:string,ask:(s?:string)=>void}&GridProps){
 const {b,k,q}=parse(hash),[within,find]=useState('')
 const list=b?products.filter(p=>p.b===b):all
 const inScope=q?list.filter(p=>matches(p,q)):list
 let items=inScope.filter(p=>(k<0||p.cat===k)&&(!within||matches(p,within)))
 const query=norm(q||within)
 if(query){const rank=(p:Product)=>norm(p.no)===query?0:norm(p.no).includes(query)?1:norm(p.name).includes(query)?2:3;items.sort((a,b)=>rank(a)-rank(b))}
 const related=brands.filter(v=>(k<0||v.cats.includes(k))&&(!q||byBrand(v,q)))
 const shownCats=b?[...new Set(list.map(p=>p.cat))].sort((a,b)=>a-b):cats.map((_,i)=>i).filter(i=>!q||inScope.some(p=>p.cat===i))
 const context=[b?name(b):'',k<0?'':cats[k],q,within].filter(Boolean).join(' ')
 return <>
 {b?<div className="brandIntro"><div className="bigMark"><Mark b={b}/></div><div className="introTitle"><h1>{name(b)}</h1><p>{b.cn?b.en+'　·　':''}{b.region}　·　{shownCats.length} 个产品类目　·　{list.length} 项产品</p></div>
 <div className="actions"><button className="primary" onClick={()=>ask(context)}><Send/>品牌询价</button>{b.url&&<a href={b.url} target="_blank" rel="noreferrer"><Globe2/>品牌官网</a>}</div></div>:
 <div className="catalogHead"><div className="title"><h1>{q?'搜索结果':'产品中心'}</h1><p>{q?'查询内容　'+q:'按产品类目浏览，支持多品牌合并询价。'}</p></div><Finder initial={q} view={props.view}/></div>}
 <div className="filters catBox"><h3><Layers3/>产品类目</h3><div className="pills">{[-1,...shownCats].map(i=><a className={k===i?'active':''} key={i} href={catalog(b,i,q)}>{i<0?'全部类目':cats[i]}{i>=0&&<small>{inScope.filter(p=>p.cat===i).length}</small>}</a>)}</div></div>
 {!b&&(k>=0||q)&&!!related.length&&<div className="related"><b>相关品牌</b>{related.slice(0,7).map(x=><a key={x.en} href={catalog(x,k)}>{name(x)}</a>)}{related.length>7&&<a className="blue" href={url('brands',undefined,k,q)}>全部 {related.length} 个品牌</a>}</div>}
 <div className="results"><h3>{k>=0?cats[k]:'展示产品'} <small>共 {items.length} 项</small></h3>
 {b?<div className="find"><Search size={18}/><input placeholder="在品牌内查找型号" aria-label="在品牌内查找型号" value={within} onChange={e=>find(e.target.value)}/>{within&&<button aria-label="清空" onClick={()=>find('')}><X size={18}/></button>}</div>:q&&<a href="#products">清除搜索</a>}</div>
 {items.length?(b?<Grouped items={items} {...props}/>:<Grid key={within} items={items} {...props}/>):<Empty request={()=>ask(context)}/>}
 <Notice act={()=>ask(context)}/></>
}
export default function Home(){
 const [hash,go]=useState(''),[menu,toggle]=useState(false),[modal,open]=useState<Product|null|'contact'|'quote'>(null),[lines,setLines]=useState<Line[]>([]),[note,setNote]=useState(''),[toast,notify]=useState('')
 const {route,b,k,q}=parse(hash)
 function close(){open(null)}
 function ask(s?:string){if(s)setNote(t=>t.includes(s)?t:[t,s].filter(Boolean).join('\n').slice(0,3000));open('quote')}
 function update(list:Line[]){setLines(list);try{localStorage.setItem('ylc-list',JSON.stringify(list))}catch{}}
 function add(p:Product,n=1,show=false){
 const l=label(p),has=lines.some(v=>v.label===l)
 if(!has&&lines.length>=100){notify('最多 100 项，请分批询价');return}
 update(has?lines.map(v=>v.label===l?{...v,qty:Math.min(999999,v.qty+n)}:v):[...lines,{label:l,qty:n,img:p.img}])
 if(show)ask();else{close();notify('已加入询价单')}
 }
 const grid={view:open,add,lines}
 useEffect(()=>{
 const sync=()=>{go(location.hash);toggle(false);close();window.scrollTo(0,0)}
 sync();try{const a=JSON.parse(localStorage.getItem('ylc-list')||'[]');if(Array.isArray(a))setLines(a.filter(v=>v&&typeof v.label==='string'&&typeof v.qty==='number'))}catch{}
 window.addEventListener('hashchange',sync);return()=>window.removeEventListener('hashchange',sync)
 },[])
 useEffect(()=>{const t=setTimeout(()=>notify(''),1900);return()=>clearTimeout(t)},[toast,lines])
 const title=nav.find(n=>n[0]===route)?.[1]
 useEffect(()=>{document.title=(b?name(b)+' · ':'')+(route==='home'?'全球工控产品一站式采购':title)+' | '+company},[route,title,b])
 return <>
 <header><div className="wrap head"><Logo/><nav className={menu?'expanded':''}>{nav.map(([r,t])=><a key={r} href={'#'+r} className={r===route?'current':''} onClick={()=>{toggle(false);if(hash==='#'+r)window.scrollTo(0,0)}}>{t}</a>)}</nav>
 <div className="headRight"><button className="cart" aria-label="询价单" onClick={()=>ask()}><ClipboardList/><span>询价单</span>{lines.length>0&&<b>{lines.length}</b>}</button><button className="primary contact" onClick={()=>open('contact')}><Headset/>联系经理</button><button className="hamburger" aria-expanded={menu} aria-label="主菜单" onClick={()=>toggle(!menu)}>{menu?<X/>:<Menu/>}</button></div></div></header>
 {route==='home'?<main>
 <section className="hero"><div className="wrap heroContent"><div className="eyebrow"><i/>GLOBAL INDUSTRIAL AUTOMATION</div>
 <h1>全球工控产品一站式采购</h1><p>汇集国内外工控品牌，提供自动化产品选型、配套与备件采购服务</p>
 <Finder view={open}/><div className="hot"><span>热门搜索</span>{['西门子','三菱电机','PLC','变频器','伺服电机','传感器'].map((s,i)=><a key={s} href={i<2?catalog(home[i]):catalog(undefined,[0,1,2,4][i-2])}>{s}</a>)}</div>
 </div></section>
 <section className="popular"><div className="wrap"><Heading title="热门品牌" text="全部品牌" link="#brands"/>
 <div className="brandGrid">{home.map(x=><a href={catalog(x)} key={x.en} className="brandBox"><div><Mark b={x}/></div><span>{x.en==='Rockwell Automation'?'罗克韦尔':name(x)}</span></a>)}</div></div></section>
 <section className="homeCats"><div className="wrap"><Heading title="产品分类" text="全部分类" link="#products"/>
 <div className="catGrid">{[0,1,2,3,4,5,6,10].map(i=><a key={i} href={catalog(undefined,i)}>{pick(i)&&<img src={'./img/'+pick(i)!.img} alt="" loading="lazy"/>}<div><h3>{cats[i]}</h3><p>{brands.filter(x=>x.cats.includes(i)).length} 个品牌</p></div></a>)}</div>
 </div></section>
 <section className="featured"><div className="wrap"><Heading title="精选产品" text="全部产品" link="#products"/><Grid items={picks} {...grid}/><Notice act={()=>ask()}/></div></section>
 </main>:<main className="sub"><div className="wrap">
 <div className="crumb"><a href="#home">首页</a><ChevronRight/>{b?<><a href="#brands">品牌中心</a><ChevronRight/>{name(b)}</>:title}</div>

 {route==='brands'&&<Directory key={hash} initial={q} kind={k} ask={ask}/>}
 {route==='products'&&<Catalog key={hash} hash={hash} ask={ask} {...grid}/>}
 {(route==='services'||route==='about')&&<>
 <div className="about"><div className="eyebrow"><i/>{route==='services'?'PROCUREMENT SERVICES':'ABOUT YILONGCHANG'}</div>
 <h1>{route==='services'?'工控产品采购服务':company}</h1>
 <p>{route==='services'?'从单件备件到整套设备配套，提供产品选型、型号核对及批量询价服务。':'亿隆畅科技面向设备制造、自动化集成和工厂维护客户，提供国内外多品牌工控产品的选型与采购服务。'}</p>
 <button className="primary" onClick={()=>ask()}><ClipboardList/>提交采购需求</button></div>
 {route==='about'&&<div className="stats">{[[brands.length,'收录品牌'],[regions.length,'国家和地区'],[cats.length,'产品类目'],[products.length,'展示型号及系列']].map(([n,s])=><div key={s}><b>{n}</b><span>{s}</span></div>)}</div>}
 <Heading title={route==='services'?'服务内容':'主营业务'}/><div className="serviceGrid">{business.map(({Icon,title,text})=><article key={title}><Icon/><h3>{title}</h3><p>{text}</p></article>)}</div>
 {route==='services'&&<div className="instructions"><h2>如何获得报价</h2><p>在产品页选择型号和数量，加入询价单。也可以直接粘贴物料清单，并注明交货地区与期望日期。</p><p>填写联系方式并提交后，请保留询价编号。紧急采购可直接致电陈经理，确认供货渠道、价格、交期及售后条件。</p></div>}
 <Notice act={()=>ask()}/></>}
 </div></main>}
 <footer><div className="wrap"><div className="foot"><div><Logo/><p>{company}</p></div><div className="footNav">{nav.slice(1).map(([r,t])=><a key={r} href={'#'+r}>{t}</a>)}</div><div className="footCall"><span>采购咨询 · 陈经理</span><a href={tel}><Phone/>{phone}</a></div></div>
 <div className="fine"><span>© {new Date().getFullYear()} {company}</span><span>商标归各品牌所有，展示信息仅供选型参考。规格、库存与交期以询价确认为准。</span></div></div></footer>
 {modal==='contact'?<Contact close={close} ask={()=>ask()}/>:modal==='quote'?<Inquiry lines={lines} update={update} close={close} note={note} setNote={setNote}/>:modal?<Details p={modal} close={close} add={add}/>:null}
 {toast&&<div className="toast" role="status"><Check/>{toast}</div>}
 </>
}
