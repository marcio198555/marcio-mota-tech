# usage : python3 -I auto_verif.py TAG ... -> valide les candidats sans alerte bloquante (domaine différent, adresse interdite, gratuit, syntaxe, doublon)
import sys, subprocess, json
out = subprocess.run([sys.executable, "-I", "verif_noel.py"] + sys.argv[1:], capture_output=True, text=True).stdout
BLOCK = ("domaine e-mail différent", "adresse interdite", "gratuit", "syntaxe", "doublon")
v = []
for l in out.splitlines():
    p = l.split("|"); a = p[-1]
    bad = [b for b in BLOCK if b in a]
    v.append({"id": p[0], "ok": not bad, "reason": ", ".join(bad) or None})
    if bad or a: print(l)
r = subprocess.run([sys.executable, "-I", "add_verified.py"], input="\n".join(json.dumps(x) for x in v), capture_output=True, text=True)
print(r.stdout)
