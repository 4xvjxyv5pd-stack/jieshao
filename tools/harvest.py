#!/usr/bin/env python3
"""亿隆畅工控目录采集工具：按品牌/型号检索图片，补齐产品图并扩充真实型号。

用法:
  python tools/harvest.py --mode gaps   --threads 4
  python tools/harvest.py --mode expand --target 6 --threads 4
  python tools/harvest.py --mode all
"""
import argparse, hashlib, io, json, os, random, re, shutil, subprocess, threading, time, urllib.parse
from concurrent.futures import ThreadPoolExecutor, as_completed
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "source")
CATALOG = os.path.join(SRC, "catalog", "brands.json")
IMGDIR = os.path.join(SRC, "public", "img")
CACHE = os.path.join(ROOT, "tools", "cache")
LOG = os.path.join(ROOT, "tools", "harvest-log.jsonl")
CURL = r"C:\Windows\System32\Curl.exe"
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"

CATQ = ['PLC 可编程控制器', '变频器', '伺服电机 驱动器', '触摸屏 人机界面', '传感器 接近开关 光电开关',
        '接触器 断路器 继电器', '气缸 电磁阀 气动元件', '开关电源 电源模块', '交换机 通信模块 网关',
        '工控机 工业电脑', '数控系统 机器人 机械臂', '变送器 压力表 温度控制器 万用表',
        '工业相机 镜头 读码器', '电机 减速机 轴承 导轨', '端子 连接器 电缆 控制柜',
        '安全继电器 安全光幕 安全开关', '组态软件 编程软件 SCADA']

UNIT_RE = re.compile(r'^(\d+(\.\d+)?(V|A|W|KW|MW|MA|UA|MM|CM|M|HZ|KHZ|KG|G|T|P|S|L|NM|MPA|PA|BAR|RPM|VA|KVA|OHM|K|PCS|SET|PC))+$', re.I)
BLACK = {'IP20', 'IP54', 'IP65', 'IP66', 'IP67', 'CE', 'UL', 'ROHS', 'USB', 'LED', 'LCD', 'PCB', 'OEM', 'ODM', 'MOQ', 'ISO',
         'PWM', 'RS485', 'RS232', 'MODBUS', 'PROFIBUS', 'PROFINET', 'ETHERNET', 'ETHERCAT', 'CANOPEN', 'CPU', 'HMI', 'PLC',
         'VFD', 'UPS', 'SPD', 'EMC', 'EMI', 'SSD', 'HDD', 'RAM', 'ROM', 'DIN', 'NPN', 'PNP', 'TTL', 'SPI', 'AC220V', 'DC24V',
         'AC380V', '220V', '380V', '24V', '12V', '48V', '110V', '5V', '3.3V', 'IO', 'AI', 'AO', 'DI', 'DO', 'PDF', 'CAD'}
SITE_SUFFIX = ['阿里巴巴', '1688', '淘宝网', '淘宝', '天猫', '京东', '工控猫', '慧聪网', '中国工控网', '百度爱采购', '百度',
               '爱采购', '马可波罗', '搜了网', '顺企网', '化工设备网', '智能制造网', '中国制造网', '维库仪器仪表网', '仪表网',
               '米思米', '西域', '震坤行', '光电查', '安防展览网', '阿里巴巴国际站']
NOISE = ['原装正品', '全新原装', '全新', '正品', '包邮', '现货', '厂家直销', '厂家直供', '批发', '价格', '促销', '特价',
         '二手', '拆机', '热卖', '爆款', '优惠', '当天发货', '顺丰包邮', '质保一年', '质保', '库存', '大量', '供应',
         '现货供应', '低价', '特价销售', '实物图', '参数', '说明书', '选型', '下载', '官网', '报价', '多少钱', '哪家好',
         '品牌', '系列产品', '产品中心', '有限公司', '科技有限公司']

NAME_LOCK = threading.Lock()
NAME_COUNTER = {}


def jitter(a=0.4, b=1.4):
    time.sleep(random.uniform(a, b))


def curl(args, timeout=30):
    cmd = [CURL, "-s", "-L", "--max-time", str(timeout), "-A", UA,
           "-H", "accept-language: zh-CN,zh;q=0.9", "-H", "accept: */*",
           "-H", "accept-encoding: identity"] + args
    try:
        r = subprocess.run(cmd, capture_output=True, timeout=timeout + 10)
        return r.stdout
    except Exception:
        return b""


def bing_images(query, count=35):
    key = hashlib.sha1(query.encode("utf-8")).hexdigest()
    path = os.path.join(CACHE, key + ".json")
    if os.path.exists(path):
        try:
            return json.load(open(path, encoding="utf-8"))
        except Exception:
            pass
    url = ("https://cn.bing.com/images/search?q=" + urllib.parse.quote(query) +
           "&form=HDRSC2&first=1&mkt=zh-CN&setlang=zh-Hans")
    items = []
    for attempt in range(3):
        raw = curl([url])
        if len(raw) > 20000:
            txt = raw.decode("utf-8", "ignore")
            for b in re.findall(r' m="(\{.*?\})"', txt):
                try:
                    j = json.loads(b.replace("&quot;", '"').replace("&amp;", "&"))
                except Exception:
                    continue
                murl = j.get("murl") or ""
                if not murl:
                    continue
                items.append({"t": j.get("t") or "", "purl": j.get("purl") or "",
                              "murl": murl, "turl": j.get("turl") or ""})
                if len(items) >= count:
                    break
            if items:
                break
        time.sleep(3 + attempt * 5)
    if items:  # 只缓存成功结果，失败留给下次重试
        os.makedirs(CACHE, exist_ok=True)
        json.dump(items, open(path, "w", encoding="utf-8"), ensure_ascii=False)
    return items


def norm(s):
    return re.sub(r'[^0-9a-z\u4e00-\u9fff]', '', (s or "").lower())


def token_ok(t):
    if not (4 <= len(t) <= 26):
        return False
    if not re.search(r'[A-Za-z]', t) or not re.search(r'\d', t):
        return False
    up = t.upper()
    if up in BLACK or UNIT_RE.match(up):
        return False
    if re.match(r'^(IP|AC|DC|RS|USB|LED|LCD|GB|TB|MB)\d', up):
        return False
    return True


def model_tokens(title):
    out = []
    for t in re.findall(r'[A-Za-z][A-Za-z0-9\-\./_]{2,24}', title or ""):
        t = t.strip('-./_')
        if '/' in t or ',' in t:
            continue
        if token_ok(t):
            out.append(t)
    return out


def brand_ok(b, title):
    t = norm(title)
    keys = [norm(b.get("cn")), norm(b.get("en"))]
    keys += [norm(w) for w in re.split(r'[\s,，、/]+', b.get("alias") or "") if len(w) >= 2]
    return any(len(k) >= 3 and k in t for k in keys)


def clean_title(t, brand_cn="", brand_en=""):
    s = t or ""
    s = re.sub(r'[（(][^）)]{0,30}[）)]\s*$', '', s)
    for suf in SITE_SUFFIX:
        s = re.split(r'\s*[-–—_|,，·]\s*' + re.escape(suf), s)[0]
        if s.endswith(suf):
            s = s[: -len(suf)]
    s = re.sub(r'[|｜].*$', '', s)
    s = re.sub(r'[¥￥]\s*\d+(\.\d+)?(起|元)?', '', s)
    for w in NOISE:
        s = s.replace(w, ' ')
    s = re.sub(r'\s+', ' ', s).strip(' -–—_|,，·:：')
    if len(s) > 34:
        s = s[:34].rstrip(' -–—_|,，·:：')
    return s or (brand_cn or brand_en)


BAD_PURL = re.compile(r'(baike|zhidao|wenku|news|video|/shop|/store|about|help|login|search)', re.I)
GOOD_PURL = re.compile(r'(detail|product|products|item|goods|offer|/p/|prodetail|prod)', re.I)


def score(it, token):
    s = 0
    t = it.get("t") or ""
    p = it.get("purl") or ""
    if norm(token) and norm(token) in norm(t):
        s += 4
    if GOOD_PURL.search(p):
        s += 3
    if BAD_PURL.search(p):
        s -= 5
    if re.search(r'(海报|宣传|促销|横幅|广告|banner|logo|标志|画册|手册|图纸)', t, re.I):
        s -= 3
    if re.search(r'(原装|现货|实拍|全新|实物)', t):
        s += 1
    return s


def pick_image(items, token, seen=None):
    cands = sorted(items, key=lambda it: -score(it, token))[:10]
    for it in cands:
        for field in ("murl", "turl"):
            u = it.get(field)
            if not u:
                continue
            args = [u]
            if it.get("purl"):
                args = ["-e", it["purl"]] + args
            raw = curl(args, timeout=25)
            if not raw or len(raw) < 6000:
                continue
            key = hashlib.md5(raw).hexdigest()
            if seen is not None and key in seen:
                continue
            try:
                im = Image.open(io.BytesIO(raw))
                im.load()
            except Exception:
                continue
            if min(im.size) < 150:
                continue
            w, h = im.size
            if not (0.55 <= w / h <= 2.4):
                continue
            return raw, (it.get("purl") or u), im.size, key
    return None, None, None, None


def save_webp(raw, path, max_side=760, quality=72):
    im = Image.open(io.BytesIO(raw))
    if im.mode in ("RGBA", "LA", "P"):
        im = im.convert("RGBA")
        bg = Image.new("RGB", im.size, (255, 255, 255))
        bg.paste(im, mask=im.split()[-1])
        im = bg
    else:
        im = im.convert("RGB")
    w, h = im.size
    if min(w, h) < 150:
        return False
    if max(w, h) > max_side:
        k = max_side / max(w, h)
        im = im.resize((max(1, int(w * k)), max(1, int(h * k))), Image.LANCZOS)
    im.save(path, "WEBP", quality=quality, method=4)
    return True


def slug(b, idx):
    s = re.sub(r'[^a-z0-9]', '', (b.get("en") or "").lower())
    return (s or ("brand%d" % idx))[:14]


def alloc_name(base):
    with NAME_LOCK:
        n = NAME_COUNTER.get(base, 0)
        while True:
            n += 1
            name = "%s-%02d.webp" % (base, n)
            if not os.path.exists(os.path.join(IMGDIR, name)):
                NAME_COUNTER[base] = n
                return name


class Harvester:
    def __init__(self, brands):
        self.brands = brands
        self.lock = threading.Lock()
        self.filled = 0
        self.added = 0
        self.dirty = 0
        self.seen = set()
        for f in os.listdir(IMGDIR):
            try:
                self.seen.add(hashlib.md5(open(os.path.join(IMGDIR, f), "rb").read()).hexdigest())
            except Exception:
                pass
        self.logf = open(LOG, "a", encoding="utf-8")

    def log(self, **kw):
        kw["ts"] = time.strftime("%Y-%m-%d %H:%M:%S")
        with self.lock:
            self.logf.write(json.dumps(kw, ensure_ascii=False) + "\n")
            self.logf.flush()

    def flush(self):
        with self.lock:
            tmp = CATALOG + ".tmp"
            json.dump(self.brands, open(tmp, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
            os.replace(tmp, CATALOG)
            self.dirty = 0

    # ---------- 补图 ----------
    def gap_task(self, idx, b, m):
        q = "%s %s" % ((b.get("cn") or b.get("en")), m["no"])
        items = bing_images(q)
        jitter()
        raw, src, size, key = pick_image(items, m["no"], self.seen)
        if not raw:
            self.log(act="gap-miss", brand=b["en"], no=m["no"], hits=len(items))
            return None
        name = alloc_name(slug(b, idx))
        try:
            if not save_webp(raw, os.path.join(IMGDIR, name)):
                return None
        except Exception as e:
            self.log(act="gap-err", brand=b["en"], no=m["no"], err=str(e)[:100])
            return None
        self.log(act="gap-fill", brand=b["en"], no=m["no"], img=name, src=src, size=size)
        return name, src, key

    def fill_gaps(self, threads=4, limit=0):
        tasks = []
        for idx, b in enumerate(self.brands):
            for m in b["models"]:
                if not m.get("img") and m.get("kind") != "software":
                    tasks.append((idx, b, m))
        if limit:
            tasks = tasks[:limit]
        print("gap tasks:", len(tasks), flush=True)
        with ThreadPoolExecutor(max_workers=threads) as ex:
            futs = {ex.submit(self.gap_task, i, b, m): (b, m) for i, b, m in tasks}
            for n, f in enumerate(as_completed(futs), 1):
                b, m = futs[f]
                try:
                    r = f.result()
                except Exception as e:
                    self.log(act="gap-exc", brand=b["en"], no=m["no"], err=str(e)[:100])
                    r = None
                if r:
                    m["img"], m["photoSource"], key = r
                    self.seen.add(key)
                    self.filled += 1
                self.dirty += 1
                if self.dirty >= 40:
                    self.flush()
                if n % 50 == 0:
                    print("gap %d/%d filled=%d" % (n, len(tasks), self.filled), flush=True)

    # ---------- 扩品 ----------
    def expand_task(self, idx, b, target, relax=False):
        out = []
        have = {norm(m["no"]) for m in b["models"]}
        cats = sorted(b["cats"], key=lambda c: (sum(1 for p in b["models"] if p["cat"] == c), c))
        for cat in cats:
            if len(b["models"]) + len(out) >= target:
                break
            if cat == 16:
                continue
            q = "%s %s" % ((b.get("cn") or b.get("en")), CATQ[cat])
            items = [it for it in bing_images(q) if brand_ok(b, it["t"])]
            jitter()
            if not items:
                self.log(act="exp-empty", brand=b["en"], cat=cat, q=q)
                continue
            counter, first_title = {}, {}
            for it in items:
                for t in set(model_tokens(it["t"])):
                    counter[t] = counter.get(t, 0) + 1
                    first_title.setdefault(t, it["t"])
            cands = sorted([t for t, c in counter.items() if c >= 2], key=lambda t: (-counter[t], -len(t)))
            if relax:
                cands = sorted([t for t, c in counter.items()], key=lambda t: (-counter[t], -len(t)))
            picks = []
            for t in cands:
                if norm(t) in have or any(norm(t) in norm(p) for p in have):
                    continue
                if any(norm(t) in norm(p) or norm(p) in norm(t) for p in picks):
                    continue
                if relax and counter.get(t, 0) < 2:
                    # 单一命中先做一次证伪检索：品牌+型号能搜到多条同样标题才算真实型号
                    items2 = [it for it in bing_images("%s %s" % ((b.get("cn") or b.get("en")), t)) if brand_ok(b, it["t"])]
                    jitter()
                    same = sum(1 for it in items2 if norm(t) in norm(it["t"]))
                    self.log(act="verify", brand=b["en"], no=t, hits=len(items2), same=same)
                    if same < 2:
                        continue
                picks.append(t)
                if len(picks) >= max(1, target - len(b["models"]) - len(out)):
                    break
            for t in picks:
                if len(b["models"]) + len(out) >= target:
                    break
                raw, src, size, key = pick_image([it for it in items if norm(t) in norm(it["t"])] or items, t, self.seen)
                if not raw:
                    self.log(act="exp-nopic", brand=b["en"], cat=cat, no=t)
                    continue
                name = alloc_name(slug(b, idx))
                try:
                    if not save_webp(raw, os.path.join(IMGDIR, name)):
                        continue
                except Exception as e:
                    self.log(act="exp-err", brand=b["en"], no=t, err=str(e)[:100])
                    continue
                out.append({"name": clean_title(first_title.get(t, t), b.get("cn", ""), b.get("en", "")),
                            "no": t, "cat": cat, "img": name, "url": src or b.get("url"),
                            "kind": "model", "photoSource": src})
                self.seen.add(key)
                have.add(norm(t))
                self.log(act="exp-add", brand=b["en"], cat=cat, no=t, img=name, size=size,
                         title=first_title.get(t, "")[:70])
        return out

    def expand(self, target=6, threads=4, limit=0, relax=False):
        tasks = [(idx, b) for idx, b in enumerate(self.brands) if len(b["models"]) < target]
        if limit:
            tasks = tasks[:limit]
        print("expand tasks:", len(tasks), flush=True)
        with ThreadPoolExecutor(max_workers=threads) as ex:
            futs = {ex.submit(self.expand_task, i, b, target, relax): b for i, b in tasks}
            for n, f in enumerate(as_completed(futs), 1):
                b = futs[f]
                try:
                    new = f.result()
                except Exception as e:
                    self.log(act="exp-exc", brand=b["en"], err=str(e)[:100])
                    new = []
                b["models"].extend(new)
                self.added += len(new)
                self.dirty += 1
                if self.dirty >= 15:
                    self.flush()
                if n % 25 == 0:
                    print("expand %d/%d added=%d" % (n, len(tasks), self.added), flush=True)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--mode", default="all", choices=["gaps", "expand", "all"])
    ap.add_argument("--limit", type=int, default=0)
    ap.add_argument("--target", type=int, default=6)
    ap.add_argument("--threads", type=int, default=4)
    ap.add_argument("--relax", action="store_true")
    a = ap.parse_args()

    brands = json.load(open(CATALOG, encoding="utf-8"))
    os.makedirs(CACHE, exist_ok=True)
    shutil.copyfile(CATALOG, CATALOG + ".bak")
    h = Harvester(brands)
    t0 = time.time()
    if a.mode in ("expand", "all"):
        h.expand(a.target, a.threads, a.limit, a.relax)
    if a.mode in ("gaps", "all"):
        h.fill_gaps(a.threads, a.limit)
    h.flush()
    print(json.dumps({"filled": h.filled, "added": h.added, "seconds": round(time.time() - t0),
                      "images": len(os.listdir(IMGDIR))}, ensure_ascii=False))


if __name__ == "__main__":
    main()
