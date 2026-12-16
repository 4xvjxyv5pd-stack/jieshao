import data from '@/catalog/brands.json'
export type Model={kind?:string,photoSource?:string,cat:number,no:string,name:string,img:string,url:string}
export type Brand={en:string,cn:string,url:string,cats:number[],models:Model[],region:string,alias:string,logo?:string}
export type Product=Model&{b:Brand}
export type Line={label:string,img:string,qty:number}
export const brands:Brand[]=data
export const cats=['PLC 与控制系统','变频器','伺服与运动控制','人机界面 HMI','传感器与编码器','低压电器','气动与液压','工业电源','工业通信与网络','工控机与嵌入式','机器人与数控','仪器仪表','机器视觉','机械传动与电机','电气连接与机柜','工业安全','工业软件']
const keywords=['PLC 可编程控制器 控制模块 DCS CPU IO模块 逻辑控制器 I/O PAC 远程IO','变频调速器 VFD 交流驱动器 调速器','伺服电机 伺服驱动器 步进驱动器 步进电机 运动控制器 Servo','触摸屏 HMI 操作面板 工业显示屏','接近开关 光电开关 传感器 光纤传感器 编码器 sensor','接触器 断路器 空气开关 热继电器 限位开关 熔断器 软启动器 按钮 开关','气缸 电磁阀 液压阀 阀岛 真空 吸盘 气动元件 过滤器 气源处理','电源模块 开关电源 UPS 不间断电源','通讯 网络交换机 以太网 网关 EtherCAT 通信模块 工业网络','工业计算机 主板 IPC 工控电脑 工业电脑','CNC 数控系统 机械手 机械臂 工业机器人 协作机器人 Robot','变送器 流量计 压力表 过程仪表 万用表 温控器 温度控制器','工业相机 智能相机 镜头 读码器 扫码器 视觉系统','轴承 导轨 直线导轨 丝杆 联轴器 齿轮 同步带 减速机 马达 电机','端子 连接器 接插件 电缆 线缆 控制柜 配电柜','安全继电器 安全光幕 安全开关 安全门','SCADA MES 组态软件 编程软件 工控软件']
export const company='厦门亿隆畅科技有限公司',phone='18759802798',tel='tel:'+phone,notice='型号齐全，如需更多型号，请联系公司经理'
export const regions=[...new Set(brands.map(b=>b.region))].sort((a,b)=>brands.filter(x=>x.region===b).length-brands.filter(x=>x.region===a).length)
export const name=(b:Brand)=>b.cn||b.en
export const label=(p:Product)=>[name(p.b),p.no,p.name].join(' ')
export const norm=(s:string)=>s.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'')
export const brandKey=(b:Brand)=>norm([b.en,b.cn,b.alias].join(' '))
export const byBrand=(b:Brand,q:string)=>brandKey(b).includes(norm(q))
export const products:Product[]=brands.flatMap(b=>b.models.map(m=>({...m,b})))
export const home=brands.slice(0,12)
const display=['ylc-00','ylc-15','asia-004','ylc-04','asia-008','ylc-08','ylc-21','asia-018','us-b32','','ylc-20']
export const pick=(i:number)=>products.find(p=>p.img===display[i]+'.webp')||products.find(p=>p.cat===i)
export const picks=['ylc-00','asia-004','ylc-08','ylc-15','asia-008','cn-005','asia-016','ylc-21','us-b32','ylc-20'].map(img=>products.find(p=>p.img===img+'.webp')).filter(Boolean) as Product[]
export const all=[...picks,...products.filter(p=>!picks.includes(p)&&p.img),...products.filter(p=>!p.img)]
export const typeName=(p:Product)=>p.cat===16||p.kind==='software'?'软件':p.kind==='series'||p.no.includes('系列')?'系列':'型号'
export const productId=(p:Product)=>[p.b.en,p.cat,p.no].join('|')
export function matches(p:Product,q:string){
 const key=norm(p.no+' '+p.name)
 const compact=norm(q)
 const rest=[p.b.cn,p.b.en].map(norm).find(s=>s&&compact.startsWith(s))
 if(rest && compact.length>rest.length){
  const end=compact.slice(rest.length)
  return key.includes(end)||norm(cats[p.cat]+' '+keywords[p.cat]).includes(end)
 }
 return key.includes(compact)||q.trim().split(/\s+/).map(norm).every(w=>key.includes(w)||brandKey(p.b).includes(w)||norm(cats[p.cat]+' '+keywords[p.cat]).includes(w))
}
export function url(route:string,b?:Brand,k=-1,q=''){
 const params=new URLSearchParams()
 if(b)params.set('b',b.en)
 if(k>=0)params.set('c',String(k))
 if(q)params.set('q',q)
 return '#'+route+(params.size?'?'+params.toString():'')
}
export const catalog=(b?:Brand,k=-1,q='')=>url('products',b,k,q)
export function parse(hash:string){
 const [part,qs]=hash.slice(1).split('?'),params=new URLSearchParams(qs)
 const route=['brands','products','services','about'].includes(part)?part:'home'
 const b=brands.find(x=>x.en===params.get('b'))
 const c=Number(params.get('c')??-1),k=cats[c]?c:-1
 return {route,b,k,q:(params.get('q')||'').slice(0,180)}
}
