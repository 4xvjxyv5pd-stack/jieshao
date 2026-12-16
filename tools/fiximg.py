#!/usr/bin/env python3
"""对新增产品图做一次质量复筛：优先白底棚拍图，剔除长条宣传图/画册页，重下不合格的图。"""
import argparse, hashlib, io, json, os, random, re, subprocess, threading, time, urllib.parse
from concurrent.futures import ThreadPoolExecutor, as_completed
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CATALOG = os.path.join(ROOT, "source", "catalog", "brands.json")
IMGDIR = os.path.join(ROOT, "source", "public", "img")
CACHE = os.path.join(ROOT, "tools", "cache")
LOG = os.path.join(ROOT, "tools", "fiximg-log.jsonl")
sys_path = os.path.dirname(os.path.abspath(__file__))
import sys
sys.path.insert(0, sys_path)
from harvest import bing_images, brand_ok, norm, curl, CATQ, score, clean_title  # noqa

LOCK = threading.Lock()
STATS = {"scan": 0, "ok": 0, "replaced": 0, "miss": 0}


def white_ratio(im):
    g = im.convert("L").resize((72, 72))
    px = list(g.getdata())
    return sum(1 for p in px if p > 236) / len(px)


def quality(im):
    w, h = im.size
    ar = w / h
    wr = white_ratio(im)
    return ar, wr


def good(ar, wr):
    return 0.72 <= ar <= 1.9 and wr >= 0.28


def save(raw, path, max_side=760, quality_=72):
    im = Image.open(io.BytesIO(raw))
    if im.mode in ("RGBA", "LA", "P"):
        im = im.convert("RGBA")
        bg = Image.new("RGB", im.size, (255, 255, 255))
        bg.paste(im, mask=im.split()[-1])
        im = bg
    else:
        im = im.convert("RGB")
    w, h = im.size
    if max(w, h) > max_side:
        k = max_side / max(w, h)
        im = im.resize((max(1, int(w * k)), max(1, int(h * k))), Image.LANCZOS)
    im.save(path, "WEBP", quality=quality_, method=4)


def try_pick(items, token, seen):
    """按 白底优先 + 标题匹配 排序，返回 (raw, src, key)"""
    def sc(it):
        s = score(it, token) * 2
        return -s
    for it in sorted(items, key=sc)[:12]:
        for field in ("murl", "turl"):
            u = it.get(field)
            if not u:
                continue
            args = ([ "-e", it["purl"]] if it.get("purl") else []) + [u]
            raw = curl(args, timeout=25)
            if not raw or len(raw) < 6000:
                continue
            key = hashlib.md5(raw).hexdigest()
            if key in seen:
                continue
            try:
                im = Image.open(io.BytesIO(raw)); im.load()
            except Exception:
                continue
            if min(im.size) < 180:
                continue
            ar, wr = quality(im)
            if not good(ar, wr):
                continue
            return raw, (it.get("purl") or u), key
    return None, None, None


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--threads", type=int, default=5)
    ap.add_argument("--limit", type=int, default=0)
    a = ap.parse_args()
    brands = json.load(open(CATALOG, encoding="utf-8"))
    jobs = []
    for b in brands:
        for m in b["models"]:
            if m.get("photoSource") and m.get("img"):
                jobs.append((b, m))
    if a.limit:
        jobs = jobs[:a.limit]
    print("检查图片", len(jobs), flush=True)
    seen = set()
    for f in os.listdir(IMGDIR):
        try:
            seen.add(hashlib.md5(open(os.path.join(IMGDIR, f), "rb").read()).hexdigest())
        except Exception:
            pass
    logf = open(LOG, "a", encoding="utf-8")

    def work(b, m):
        p = os.path.join(IMGDIR, m["img"])
        try:
            im = Image.open(p); im.load()
        except Exception:
            return "miss"
        ar, wr = quality(im)
        if good(ar, wr):
            return "ok"
        q = "%s %s" % ((b.get("cn") or b.get("en")), m["no"]) if m.get("kind") == "model" else None
        items = bing_images(q) if q else []
        if m.get("photoSource"):
            items = items or []
        items = [it for it in items if m["no"].lower().replace(" ", "") in norm(it["t"])] or items
        raw, src, key = try_pick(items, m["no"], seen)
        if not raw:
            # 换品牌+类目重新找
            items2 = [it for it in bing_images("%s %s" % ((b.get("cn") or b.get("en")), CATQ[m["cat"]])) if brand_ok(b, it["t"])]
            raw, src, key = try_pick(items2, m["no"], seen)
        if not raw:
            return "miss"
        save(raw, p)
        with LOCK:
            seen.add(key)
            logf.write(json.dumps({"ts": time.strftime("%F %T"), "act": "replace", "brand": b["en"],
                                   "no": m["no"], "img": m["img"], "src": src,
                                   "old_ar": round(ar, 2), "old_wr": round(wr, 2)}, ensure_ascii=False) + "\n")
            logf.flush()
        m["photoSource"] = src
        return "replaced"

    with ThreadPoolExecutor(max_workers=a.threads) as ex:
        futs = {ex.submit(work, b, m): (b, m) for b, m in jobs}
        for n, f in enumerate(as_completed(futs), 1):
            try:
                r = f.result()
            except Exception as e:
                r = "miss"
            STATS["scan"] += 1
            STATS[r] = STATS.get(r, 0) + 1
            if n % 100 == 0:
                print(n, STATS, flush=True)
    tmp = CATALOG + ".tmp"
    json.dump(brands, open(tmp, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    os.replace(tmp, CATALOG)
    print(STATS)


if __name__ == "__main__":
    main()
