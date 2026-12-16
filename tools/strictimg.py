#!/usr/bin/env python3
"""严格模式复核：新增条目的图片必须来自标题里出现该型号的页面，否则保留原图。"""
import argparse, hashlib, io, json, os, sys, time
from concurrent.futures import ThreadPoolExecutor, as_completed
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CATALOG = os.path.join(ROOT, "source", "catalog", "brands.json")
IMGDIR = os.path.join(ROOT, "source", "public", "img")
LOG = os.path.join(ROOT, "tools", "strict-log.jsonl")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from harvest import bing_images, brand_ok, norm, curl, score, save_webp  # noqa

STATS = {"scan": 0, "keep": 0, "replaced": 0}


def white_ratio(im):
    g = im.convert("L").resize((64, 64))
    px = list(g.get_flattened_data()) if hasattr(g, "get_flattened_data") else list(g.getdata())
    return sum(1 for p in px if p > 232) / len(px)


def pick(items, token, cur_key):
    best = [it for it in items if norm(token) in norm(it["t"])]
    best.sort(key=lambda it: -score(it, token))
    for it in best[:8]:
        for field in ("murl", "turl"):
            u = it.get(field)
            if not u:
                continue
            args = (["-e", it["purl"]] if it.get("purl") else []) + [u]
            raw = curl(args, timeout=25)
            if not raw or len(raw) < 6000:
                continue
            key = hashlib.md5(raw).hexdigest()
            if key == cur_key:
                return None, None, None
            try:
                im = Image.open(io.BytesIO(raw)); im.load()
            except Exception:
                continue
            w, h = im.size
            if min(w, h) < 200 or not (0.6 <= w / h <= 2.0):
                continue
            if white_ratio(im) < 0.2:
                continue
            return raw, (it.get("purl") or u), key
    return None, None, None


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--threads", type=int, default=6)
    a = ap.parse_args()
    brands = json.load(open(CATALOG, encoding="utf-8"))
    jobs = [(b, m) for b in brands for m in b["models"] if m.get("photoSource") and m.get("img")]
    print("复核", len(jobs), flush=True)
    logf = open(LOG, "a", encoding="utf-8")

    def work(b, m):
        p = os.path.join(IMGDIR, m["img"])
        try:
            cur_key = hashlib.md5(open(p, "rb").read()).hexdigest()
        except Exception:
            return "keep"
        items = bing_images("%s %s" % ((b.get("cn") or b.get("en")), m["no"]))
        if not [it for it in items if norm(m["no"]) in norm(it["t"])]:
            items2 = bing_images("%s %s" % ((b.get("en") or b.get("cn")), m["no"]))
            items = items + items2
        raw, src, key = pick(items, m["no"], cur_key)
        if not raw:
            return "keep"
        try:
            save_webp(raw, p)
        except Exception:
            return "keep"
        m["photoSource"] = src
        logf.write(json.dumps({"ts": time.strftime("%F %T"), "act": "strict", "brand": b["en"],
                               "no": m["no"], "img": m["img"], "src": src}, ensure_ascii=False) + "\n")
        logf.flush()
        return "replaced"

    with ThreadPoolExecutor(max_workers=a.threads) as ex:
        futs = [ex.submit(work, b, m) for b, m in jobs]
        for n, f in enumerate(as_completed(futs), 1):
            try:
                r = f.result()
            except Exception:
                r = "keep"
            STATS[r] = STATS.get(r, 0) + 1
            STATS["scan"] += 1
            if n % 150 == 0:
                print(n, STATS, flush=True)
    tmp = CATALOG + ".tmp"
    json.dump(brands, open(tmp, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    os.replace(tmp, CATALOG)
    print(STATS)


if __name__ == "__main__":
    main()
