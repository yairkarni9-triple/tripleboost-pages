#!/usr/bin/env python3
"""pages.tripleboost.net — our own free hosting for client pages (replaces Netlify).

Every page lives in docs/<slug>/ and is listed in docs/pages.json, which feeds the
catalog at https://pages.tripleboost.net/all/. Publishing = commit + push to the
public GitHub repo yairkarni9-triple/tripleboost-pages (GitHub Pages serves it).

  python3 scripts/pages.py publish <slug> <dir> --title "..." --client "..." --type "אסטרטגיה"
  python3 scripts/pages.py import <netlify-site-name> [--slug x] [--title ..] [--client ..] [--type ..]
  python3 scripts/pages.py netlify-list            # every site on every Netlify team we are logged into
  python3 scripts/pages.py remove <slug>

Types used so far: אסטרטגיה, דף נחיתה, בריף לצוות, דשבורד, מחקר, אחר.
"""
import argparse, datetime, json, re, shutil, subprocess, sys, tempfile, urllib.error, urllib.parse, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = ROOT / "docs"  # GitHub Pages serves /docs
MANIFEST = SITE / "pages.json"
DOMAIN = "pages.tripleboost.net"
RESERVED = {"all", "assets"}
NOINDEX = '<meta name="robots" content="noindex,nofollow">'
NETLIFY_CONFIG = Path.home() / "Library/Preferences/netlify/config.json"
COMMITTER = ["-c", "user.name=TripleBoost pages", "-c", "user.email=pages-bot@users.noreply.github.com"]


def today():
    return datetime.date.today().isoformat()


def load():
    return json.loads(MANIFEST.read_text(encoding="utf-8"))


def save(pages):
    pages.sort(key=lambda p: p["slug"])
    MANIFEST.write_text(json.dumps(pages, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")


def check_slug(slug):
    if not re.fullmatch(r"[a-z0-9][a-z0-9-]{1,60}", slug) or slug in RESERVED:
        sys.exit(f"bad slug: {slug!r} (lowercase letters, digits and dashes only)")


def add_noindex(folder):
    """Client pages must never show up in Google under our domain."""
    for f in folder.rglob("*.htm*"):
        s = f.read_text(encoding="utf-8", errors="ignore")
        if re.search(r'<meta[^>]+name=["\']robots["\']', s, re.I):
            continue
        new, n = re.subn(r"(<head[^>]*>)", r"\1\n" + NOINDEX, s, count=1, flags=re.I)
        if n:
            f.write_text(new, encoding="utf-8")


def git(*args):
    return subprocess.run(["git", "-C", str(ROOT), *args], check=True, text=True, capture_output=True)


def push(message):
    git("add", "-A")
    if not git("status", "--porcelain").stdout.strip():
        print("nothing changed")
        return
    git(*COMMITTER, "commit", "-qm", message)
    subprocess.run(["git", "-C", str(ROOT), "-c", "credential.helper=", "-c", "credential.helper=!gh auth git-credential",
                    "pull", "-q", "--rebase", "origin", "main"], check=True)
    subprocess.run(["git", "-C", str(ROOT), "-c", "credential.helper=", "-c", "credential.helper=!gh auth git-credential",
                    "push", "-q", "origin", "main"], check=True)


def register(slug, title, client, typ, source=None):
    pages = load()
    old = next((p for p in pages if p["slug"] == slug), None)
    entry = old or {"slug": slug, "created": today()}
    entry.update({k: v for k, v in {"title": title, "client": client, "type": typ, "from": source}.items() if v})
    entry["updated"] = today()
    entry.setdefault("title", slug)
    entry.setdefault("type", "אחר")
    if not old:
        pages.append(entry)
    save(pages)
    return entry


def publish(slug, src, title=None, client=None, typ=None, source=None, do_push=True):
    check_slug(slug)
    src = Path(src)
    if not (src / "index.html").exists():
        sys.exit(f"{src}/index.html is missing")
    dest = SITE / slug
    if dest.exists():
        shutil.rmtree(dest)
    shutil.copytree(src, dest, ignore=shutil.ignore_patterns(".git", ".netlify", "netlify.toml", "_redirects", "_headers", ".DS_Store"))
    add_noindex(dest)
    register(slug, title, client, typ, source)
    if do_push:
        push(f"publish {slug}")
    print(f"https://{DOMAIN}/{slug}/")


# ---------- Netlify import ----------

def netlify_tokens():
    cfg = json.loads(NETLIFY_CONFIG.read_text())
    return [u["auth"]["token"] for u in cfg.get("users", {}).values() if u.get("auth", {}).get("token")]


def napi(token, path, raw=False):
    headers = {"Authorization": "Bearer " + token, "User-Agent": "tripleboost-pages"}
    if raw:
        headers["Accept"] = "application/vnd.bitballoon.v1.raw"
    req = urllib.request.Request("https://api.netlify.com/api/v1/" + path, headers=headers)
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read() if raw else json.load(r)


_SITES = None


def all_netlify_sites():
    global _SITES
    if _SITES is not None:
        return _SITES
    out = []
    for tok in netlify_tokens():
        page = 1
        while True:
            batch = napi(tok, f"sites?filter=all&per_page=100&page={page}")
            if not batch:
                break
            for s in batch:
                pd = s.get("published_deploy") or {}
                out.append({"token": tok, "team": s.get("account_slug"), "id": s["id"], "name": s["name"],
                            "url": s.get("ssl_url") or s.get("url"), "domain": s.get("custom_domain"),
                            "updated": pd.get("published_at") or s.get("updated_at"),
                            "functions": bool(pd.get("available_functions"))})
            page += 1
    _SITES = out
    return out


def import_site(name, slug=None, title=None, client=None, typ=None, do_push=True):
    site = next((s for s in all_netlify_sites() if s["name"] == name), None)
    if not site:
        sys.exit(f"no Netlify site named {name}")
    files = napi(site["token"], f"sites/{site['id']}/files")
    tmp = Path(tempfile.mkdtemp(prefix="nl-"))
    tmp.chmod(0o755)
    # The API's raw-file endpoint returns metadata, so take each file from the live site itself.
    base = site["url"].rstrip("/")
    for f in files:
        rel = f["path"].lstrip("/")
        if not rel or rel.startswith(".netlify/") or rel in ("netlify.toml", "_redirects", "_headers"):
            continue
        req = urllib.request.Request(f"{base}/{urllib.parse.quote(rel)}", headers={"User-Agent": "tripleboost-pages"})
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                data = r.read()
        except urllib.error.HTTPError as e:
            print(f"skipped /{rel} ({e.code})")
            continue
        p = tmp / rel
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_bytes(data)
    if not title:
        idx = tmp / "index.html"
        html = idx.read_text(encoding="utf-8", errors="ignore") if idx.exists() else ""
        m = re.search(r"<title>(.*?)</title>", html, re.S | re.I)
        title = re.sub(r"\s+", " ", m.group(1)).strip() if m else name
    if site["functions"]:
        print(f"WARNING: {name} uses Netlify Functions; its /api parts will not work here until moved to Supabase")
    publish(slug or name, tmp, title, client, typ, site["url"], do_push)
    shutil.rmtree(tmp, ignore_errors=True)


def main():
    ap = argparse.ArgumentParser()
    sub = ap.add_subparsers(dest="cmd", required=True)
    p = sub.add_parser("publish"); p.add_argument("slug"); p.add_argument("dir")
    p.add_argument("--from", dest="source")
    i = sub.add_parser("import"); i.add_argument("name"); i.add_argument("--slug")
    for x in (p, i):
        x.add_argument("--title"); x.add_argument("--client"); x.add_argument("--type", dest="typ")
        x.add_argument("--no-push", action="store_true")
    sub.add_parser("netlify-list")
    r = sub.add_parser("remove"); r.add_argument("slug")
    a = ap.parse_args()
    if a.cmd == "publish":
        publish(a.slug, a.dir, a.title, a.client, a.typ, a.source, not a.no_push)
    elif a.cmd == "import":
        import_site(a.name, a.slug, a.title, a.client, a.typ, not a.no_push)
    elif a.cmd == "netlify-list":
        print(json.dumps([{k: v for k, v in s.items() if k != "token"} for s in all_netlify_sites()], ensure_ascii=False, indent=1))
    elif a.cmd == "remove":
        check_slug(a.slug)
        shutil.rmtree(SITE / a.slug, ignore_errors=True)
        save([x for x in load() if x["slug"] != a.slug])
        push(f"remove {a.slug}")


if __name__ == "__main__":
    main()
