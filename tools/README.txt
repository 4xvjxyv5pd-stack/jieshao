采集工具（可选，用于继续扩充产品与图片）
================================================

这些脚本是本次补充产品资料时使用的工具，不影响网站运行，删除也不影响 web 目录浏览。

harvest.py   按品牌/型号检索图片与商品页，给无图条目补图，并给条目少的品牌补真实型号。
             python tools/harvest.py --mode gaps   --threads 5
             python tools/harvest.py --mode expand --target 8 --threads 5
             python tools/harvest.py --mode expand --relax   # 更宽松，覆盖率更高，需要逐条核对
fiximg.py    对新增图片做质量复筛，优先白底棚拍图，替换长条宣传图。
strictimg.py 严格复核：只保留标题中出现该型号的图片，避免图文不符。
bundle.py    把 data 写回 web/site.js、同步图片到 web/img、更新 CSV 与使用说明里的统计数字。

流程：harvest -> fiximg -> strictimg -> bundle -> node source/scripts/check-catalog.mjs

依赖：Python 3.10+、Pillow；Windows 自带 curl。
图片来自公开商品页与图片检索结果，仅作选型参考，公开推广前请确认版权或换用自有图片。
