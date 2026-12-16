import type {Metadata} from 'next'
import './globals.css'
export const metadata:Metadata={title:'厦门亿隆畅科技有限公司 | 全球工控产品一站式采购',description:'查询国内外工业自动化品牌产品。按类目和型号查找 PLC、变频器、伺服驱动器、传感器、触摸屏和气动元件，支持多品牌批量询价和备件选型。',icons:{icon:'/favicon.svg'}}
export default function Layout({children}:{children:React.ReactNode}){return <html lang="zh-CN"><body>{children}</body></html>}
