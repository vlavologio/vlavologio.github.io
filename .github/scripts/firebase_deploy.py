#!/usr/bin/env python3
"""Ανεβάζει τον φάκελο site/ στο Firebase Hosting μέσω του REST API.

Χρησιμοποιείται από το .github/workflows/firebase.yml με προσωρινό access token
(GitHub OIDC -> Google), ώστε να μη χρειάζεται κανένα μόνιμο κλειδί.
Οι κεφαλίδες (headers) διαβάζονται από το firebase.json, όπως θα έκανε το firebase-tools.
Χρήση: FIREBASE_ACCESS_TOKEN=... python3 firebase_deploy.py <site-id>
"""
import fnmatch, gzip, hashlib, json, os, sys, urllib.request, urllib.error

SITE = sys.argv[1] if len(sys.argv) > 1 else "checkair"
TOKEN = os.environ["FIREBASE_ACCESS_TOKEN"]
API = "https://firebasehosting.googleapis.com/v1beta1/"
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))


def call(method, url, body=None, raw=None, ctype="application/json"):
    data = raw if raw is not None else (json.dumps(body).encode() if body is not None else None)
    req = urllib.request.Request(url, data=data, method=method)
    req.add_header("Authorization", "Bearer " + TOKEN)
    if data is not None:
        req.add_header("Content-Type", ctype)
    try:
        with urllib.request.urlopen(req, timeout=300) as r:
            txt = r.read().decode() or "{}"
            return json.loads(txt) if txt.strip().startswith("{") else {}
    except urllib.error.HTTPError as e:
        sys.exit(f"{method} {url} -> {e.code}: {e.read().decode()[:800]}")


cfg = json.load(open(os.path.join(ROOT, "firebase.json")))["hosting"]
public = os.path.join(ROOT, cfg.get("public", "public"))
ignore = cfg.get("ignore", [])


def ignored(rel):
    parts = rel.split("/")
    for pat in ignore:
        if fnmatch.fnmatch(rel, pat) or fnmatch.fnmatch(rel, pat.replace("**/", "")):
            return True
        if pat == "**/.*" and any(p.startswith(".") for p in parts):
            return True
        if pat.startswith("**/") and pat.endswith("/**") and pat[3:-3] in parts:
            return True
    return False


# Ρυθμίσεις έκδοσης: headers από το firebase.json (source -> glob)
vcfg = {}
if cfg.get("headers"):
    vcfg["headers"] = [
        {"glob": h["source"], "headers": {x["key"]: x["value"] for x in h["headers"]}}
        for h in cfg["headers"]
    ]
if "cleanUrls" in cfg:
    vcfg["cleanUrls"] = cfg["cleanUrls"]
if "trailingSlash" in cfg:
    vcfg["trailingSlashBehavior"] = "ADD" if cfg["trailingSlash"] else "REMOVE"

files, blobs = {}, {}
for d, _, names in os.walk(public):
    for n in names:
        full = os.path.join(d, n)
        rel = os.path.relpath(full, public).replace(os.sep, "/")
        if ignored(rel):
            continue
        gz = gzip.compress(open(full, "rb").read(), mtime=0)
        h = hashlib.sha256(gz).hexdigest()
        files["/" + rel] = h
        blobs[h] = gz
print(f"{len(files)} αρχεία από {public}")

ver = call("POST", f"{API}sites/{SITE}/versions", {"config": vcfg})["name"]
print("Έκδοση:", ver)

items = list(files.items())
for i in range(0, len(items), 1000):
    res = call("POST", f"{API}{ver}:populateFiles", {"files": dict(items[i:i + 1000])})
    need = res.get("uploadRequiredHashes", [])
    url = res.get("uploadUrl")
    print(f"Ανέβασμα {len(need)} νέων αρχείων")
    for h in need:
        call("POST", f"{url}/{h}", raw=blobs[h], ctype="application/octet-stream")

call("PATCH", f"{API}{ver}?update_mask=status", {"status": "FINALIZED"})
rel = call("POST", f"{API}sites/{SITE}/releases?versionName={ver}", {"message": os.environ.get("GITHUB_SHA", "")[:7]})
print("Δημοσιεύτηκε:", rel.get("name"))
