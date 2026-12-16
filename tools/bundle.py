#!/usr/bin/env python3
"""把采集结果打包进可离线浏览的 web 目录，并同步 CSV 与说明里的统计数字。"""
import csv, json, os, re, shutil

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "source")
CATALOG = os.path.join(SRC, "catalog", "brands.json")
PUBIMG = os.path.join(SRC, "public", "img")
WEB = os.path.join(ROOT, "web")
CATS = ['PLC 与控制系统', '变频器', '伺服与运动控制', '人机界面 HMI', '传感器与编码器', '低压电器',
        '气动与液压', '工业电源', '工业通信与网络', '工控机与嵌入式', '机器人与数控', '仪器仪表',
        '机器视觉', '机械传动与电机', '电气连接与机柜', '工业安全', '工业软件']


def type_name(m):
    if m["cat"] == 16 or m.get("kind") == "software":
        return "软件"
    if m.get("kind") == "series" or "系列" in m["no"]:
        return "系列"
    return "型号"


def patch_site(brands):
    p = os.path.join(WEB, "site.js")
    s = open(p, encoding="utf-8").read()
    i = s.find("var Fp=[")
    j = s.find("[", i)
    depth, in_str, esc, k = 0, False, False, j
    while k < len(s):
        c = s[k]
        if in_str:
            if esc:
                esc = False
            elif c == "\\":
                esc = True
            elif c == '"':
                in_str = False
        else:
            if c == '"':
                in_str = True
            elif c == "[":
                depth += 1
            elif c == "]":
                depth -= 1
                if depth == 0:
                    break
        k += 1
    old = s[j:k + 1]
    new = json.dumps(brands, ensure_ascii=True, separators=(",", ":"))
    s2 = s[:j] + new + s[k + 1:]
    open(p, "w", encoding="utf-8").write(s2)
    print("site.js 数据段 %d -> %d 字符" % (len(old), len(new)))


def copy_images():
    n = 0
    dst = os.path.join(WEB, "img")
    os.makedirs(dst, exist_ok=True)
    for f in os.listdir(PUBIMG):
        src = os.path.join(PUBIMG, f)
        d = os.path.join(dst, f)
        if (not os.path.exists(d)) or os.path.getsize(d) != os.path.getsize(src):
            shutil.copy2(src, d)
            n += 1
    print("新增图片", n, "张，合计", len(os.listdir(dst)))


def write_csv(brands):
    p = os.path.join(ROOT, "品牌类目与产品目录.csv")
    with open(p, "w", encoding="utf-8-sig", newline="") as f:
        w = csv.writer(f)
        w.writerow(["中文名称", "品牌名称", "国家和地区", "产品类目", "类型", "型号、系列或软件名", "品名",
                    "本地产品图", "产品资料", "图片参考页", "品牌网址"])
        for b in brands:
            for m in b["models"]:
                w.writerow([b.get("cn", ""), b["en"], b.get("region", ""), CATS[m["cat"]], type_name(m),
                            m["no"], m["name"], ("web/img/" + m["img"]) if m.get("img") else "",
                            m.get("url", ""), m.get("photoSource", "") or "", b.get("url", "")])
    print("CSV 已更新")


def update_readme(brands):
    p = os.path.join(ROOT, "使用说明.txt")
    s = open(p, encoding="utf-8").read()
    models = [m for b in brands for m in b["models"]]
    n_model = sum(1 for m in models if type_name(m) == "型号")
    n_series = sum(1 for m in models if type_name(m) == "系列")
    n_soft = sum(1 for m in models if type_name(m) == "软件")
    n_img = sum(1 for m in models if m.get("img"))
    regions = len({b.get("region", "") for b in brands})
    cn_brands = sum(1 for b in brands if b.get("region") == "中国大陆")
    combos = sum(len(b["cats"]) for b in brands)
    s = re.sub(r'本版收录 \d+ 个国家和地区的 \d+ 个品牌（含 \d+ 个中国大陆品牌），17 个产品大类，合计 [\d,]+ 个品牌与类目组合。对应 [\d,]+ 条型号、[\d,]+ 条系列和 [\d,]+ 条软件资料，共 [\d,]+ 条，[\d,]+ 条附产品参考图。',
               '本版收录 %d 个国家和地区的 %d 个品牌（含 %d 个中国大陆品牌），17 个产品大类，合计 %s 个品牌与类目组合。对应 %s 条型号、%s 条系列和 %s 条软件资料，共 %s 条，%s 条附产品参考图。'
               % (regions, len(brands), cn_brands, format(combos, ","), format(n_model, ","), format(n_series, ","),
                  format(n_soft, ","), format(len(models), ","), format(n_img, ",")), s)
    open(p, "w", encoding="utf-8").write(s)
    print("统计：品牌 %d，条目 %d，附图 %d" % (len(brands), len(models), n_img))


def main():
    brands = json.load(open(CATALOG, encoding="utf-8"))
    patch_site(brands)
    copy_images()
    write_csv(brands)
    update_readme(brands)


if __name__ == "__main__":
    main()
