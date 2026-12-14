"""Classify open PRs per repo as duplicate / superseded / still-useful.

Inputs: <repo>.jsonl (open PR list) and <repo>.cmp (compare base...head) in cwd.
Output: markdown report on stdout, JSON summary in summary.json.
"""
import json, re, sys, glob, datetime
from collections import defaultdict

TODAY = datetime.date(2026, 12, 15)
DATE_RE = re.compile(r"-?(20\d\d-?\d\d-?\d\d)")
PREFIX_RE = re.compile(r"^(draft:\s*)?([a-z]+(\([^)]*\))?!?:\s*)", re.I)


def family(branch):
    b = DATE_RE.sub("", branch)
    b = re.sub(r"-(current-main|main|b)$", "", b)
    b = re.sub(r"-\d+(-\d+)?$", "", b) if b.startswith("automation/") else b
    return b.split("/", 1)[-1]


def norm_title(t):
    t = PREFIX_RE.sub("", t.strip()).lower()
    t = DATE_RE.sub("", t)
    return [w[:-1] if w.endswith("s") and len(w) > 3 else w
            for w in re.sub(r"[^a-z0-9 ]+", " ", t).split()]


def dep_pkg(pr):
    if not pr["h"].startswith("dependabot/"):
        return None
    m = re.search(r"bump (\S+)", pr["t"])
    return (m.group(1) if m else pr["h"]).lower()


import subprocess, os
CAND = []
NOTES = defaultdict(list)
OVERLAP = defaultdict(list)
REPO = None
_cache = {}


def added_lines(repo, p):
    key = (repo, p["n"])
    if key in _cache:
        return _cache[key]
    path = f"diffs/{repo}-{p['n']}.diff"
    if not os.path.exists(path):
        os.makedirs("diffs", exist_ok=True)
        r = subprocess.run(["gh", "api", "-H", "Accept: application/vnd.github.diff",
                            f"repos/conz20/Brightdesk-{repo}/compare/{p['b']}...{p['hs']}"],
                           capture_output=True, text=True)
        open(path, "w").write(r.stdout if r.returncode == 0 else "")
    lines = set()
    for ln in open(path, errors="replace"):
        if ln.startswith("+") and not ln.startswith("+++"):
            t = ln[1:].strip()
            if len(t) > 3:
                lines.add(t)
    _cache[key] = lines
    return lines


def jacc(a, b):
    a, b = set(a), set(b)
    return len(a & b) / max(1, len(a | b))


def load(repo):
    prs = {}
    for line in open(f"{repo}.jsonl"):
        p = json.loads(line)
        prs[p["n"]] = p
    for line in open(f"{repo}.cmp"):
        c = json.loads(line)
        prs[c["n"]].update(cmp=c)
    return prs


def classify(prs):
    out = {}
    # 1. already in main / self-declared superseded
    for n, p in prs.items():
        c = p.get("cmp", {})
        if c.get("err"):
            out[n] = ("needs-check", "compare API failed (head branch missing or diverged history)")
        elif c.get("ah") == 0:
            out[n] = ("superseded", "no commits beyond main — content already in main")
        elif re.search(r"superseded|do not merge", p["t"], re.I):
            out[n] = ("superseded", "title marks it superseded / do-not-merge")
    live = [p for n, p in prs.items() if n not in out]
    # 2. dependabot: several open bumps for the same package
    deps = defaultdict(list)
    for p in live:
        k = dep_pkg(p)
        if k:
            deps[k].append(p)
    for k, grp in deps.items():
        grp.sort(key=lambda p: p["c"], reverse=True)
        for p in grp[1:]:
            out[p["n"]] = ("superseded", f"older bump of `{k}`; newer #{grp[0]['n']} open")
    live = [p for p in live if p["n"] not in out]
    # 3. duplicates: same branch family, same normalised title, or same files + similar title
    parent = {p["n"]: p["n"] for p in live}

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    for i, a in enumerate(live):
        for b in live[i + 1:]:
            if dep_pkg(a) or dep_pkg(b):
                continue
            ta, tb = norm_title(a["t"]), norm_title(b["t"])
            fa, fb = a.get("cmp", {}).get("files", []), b.get("cmp", {}).get("files", [])
            fover = len(set(fa) & set(fb)) / max(1, min(len(fa), len(fb)))
            intent = family(a["h"]) == family(b["h"]) or (jacc(ta, tb) >= 0.7 and fover >= 0.5)
            cand = intent or (fa and fb and jacc(fa, fb) >= 0.8)
            if not cand:
                continue
            la, lb = added_lines(REPO, a), added_lines(REPO, b)
            sim = jacc(la, lb)
            CAND.append((a["n"], b["n"], round(sim, 2), len(la), len(lb)))
            if sim >= 0.6:
                parent[find(a["n"])] = find(b["n"])
            elif la and lb:
                inA = len(la & lb) / len(la)
                inB = len(la & lb) / len(lb)
                if inA >= 0.9 and len(lb) > len(la):
                    NOTES[a["n"]].append(f"changes contained in #{b['n']} (stacked)")
                elif inB >= 0.9 and len(la) > len(lb):
                    NOTES[b["n"]].append(f"changes contained in #{a['n']} (stacked)")
                elif intent:
                    OVERLAP[a["n"]].append(b["n"])
                    OVERLAP[b["n"]].append(a["n"])
    groups = defaultdict(list)
    for p in live:
        groups[find(p["n"])].append(p)
    for grp in groups.values():
        if len(grp) < 2:
            continue
        grp.sort(key=lambda p: (p["cmp"].get("bh", 10**6), -int(p["n"])))
        keep = grp[0]
        for p in grp[1:]:
            out[p["n"]] = ("duplicate", f"same work as #{keep['n']} (keep #{keep['n']}: fewest commits behind main)")
    # 4. remainder
    for p in live:
        if p["n"] in out:
            continue
        c = p["cmp"]
        age = (TODAY - datetime.date.fromisoformat(p["c"][:10])).days
        notes = []
        if c.get("bh", 0) > 50:
            notes.append(f"{c['bh']} commits behind main — needs rebase")
        if age > 30:
            notes.append(f"{age} days old")
        notes = NOTES.get(p["n"], []) + notes
        others = [o for o in OVERLAP.get(p["n"], []) if out.get(o, ("",))[0] != "duplicate"]
        if others:
            notes.insert(0, "same intent as " + ", ".join(f"#{o}" for o in others) + " but different diff — pick one")
            out[p["n"]] = ("overlap", "; ".join(notes))
        else:
            out[p["n"]] = ("still-useful", "; ".join(notes) or "current")
    return out


def main():
    repos = sorted(f[:-6] for f in glob.glob("*.jsonl"))
    summary, md = {}, []
    totals = defaultdict(int)
    for r in repos:
        global REPO
        REPO = r
        OVERLAP.clear(); NOTES.clear()
        prs = load(r)
        res = classify(prs)
        counts = defaultdict(int)
        for k, _ in res.values():
            counts[k] += 1
            totals[k] += 1
        summary[r] = {"open": len(prs), **counts}
        md.append(f"\n### Brightdesk-{r} — {len(prs)} open\n")
        md.append("| PR | Title | Class | Evidence | Ahead/behind main |")
        md.append("|---|---|---|---|---|")
        order = {"duplicate": 0, "superseded": 1, "overlap": 2, "needs-check": 3, "still-useful": 4}
        for n in sorted(res, key=lambda n: (order[res[n][0]], -n)):
            p, (k, why) = prs[n], res[n]
            c = p.get("cmp", {})
            ab = f"{c.get('ah','?')}/{c.get('bh','?')}"
            t = p["t"].replace("|", "\\|")[:90]
            md.append(f"| #{n} | {t} | **{k}** | {why} | {ab} |")
        for c in [c for c in CAND if c[0] in prs]:
            pass
    json.dump({"repos": summary, "totals": totals, "candidates": CAND}, open("summary.json", "w"), indent=1)
    print("\n".join(md))


if __name__ == "__main__":
    main()
