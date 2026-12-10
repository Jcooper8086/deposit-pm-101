"""Parse course markdown into course.json and validate structure.
Usage: python3 build_course.py <content_dir> <out_json> [--include-private]
"""
import json, re, sys, pathlib

FORBIDDEN = [r"\bfront door\b", r"\bcommittee\b(?!.*Bank On)"]  # 'committee' is checked in private modules only

def parse_frontmatter(text):
    m = re.match(r"---\n(.*?)\n---\n", text, re.S)
    meta = {}
    for line in m.group(1).splitlines():
        k, v = line.split(":", 1)
        meta[k.strip()] = v.strip()
    return meta, text[m.end():]

def split_h2(body):
    parts = re.split(r"^## ", body, flags=re.M)
    head = parts[0]
    secs = []
    for p in parts[1:]:
        title, _, rest = p.partition("\n")
        secs.append((title.strip(), rest.strip()))
    return head, secs

def parse_options(block):
    """Options: lines '- [x] text' or '- [ ] text', optional following '  > feedback' lines."""
    opts = []
    for line in block.splitlines():
        m = re.match(r"- \[( |x)\] (.*)", line)
        if m:
            opts.append({"text": m.group(2).strip(), "correct": m.group(1) == "x", "feedback": ""})
        elif line.startswith("  > ") and opts:
            opts[-1]["feedback"] = (opts[-1]["feedback"] + " " + line[4:]).strip()
    return opts

def parse_quiz(text, errs, where):
    qs = []
    for chunk in re.split(r"^### ", text, flags=re.M)[1:]:
        qid, _, rest = chunk.partition("\n")
        stem = rest.split("\n- [")[0].strip()
        opts = parse_options(rest)
        why = re.search(r"^> \*\*Why:\*\* (.*)$", rest, re.M)
        n = sum(o["correct"] for o in opts)
        if n != 1: errs.append(f"{where} {qid}: {n} correct options")
        if len(opts) < 3: errs.append(f"{where} {qid}: only {len(opts)} options")
        if not why: errs.append(f"{where} {qid}: missing Why")
        if n == 1 and len(opts) > 1:
            c = next(len(o["text"]) for o in opts if o["correct"]); d = max(len(o["text"]) for o in opts if not o["correct"])
            if c > 1.15 * d and c - d > 8: errs.append(f"{where} {qid}: correct option is much longer than every wrong one ({c} vs {d} chars), which gives it away")
        qs.append({"id": qid.strip(), "question": stem, "options": [{"text": o["text"], "correct": o["correct"]} for o in opts], "why": why.group(1) if why else ""})
    return qs

def parse_sim(title, text, errs, where):
    situation = text.split("\n### ")[0].strip()
    decisions = []
    debrief = ""
    for chunk in re.split(r"^### ", text, flags=re.M)[1:]:
        h, _, rest = chunk.partition("\n")
        if h.strip().lower() == "debrief":
            debrief = rest.strip(); continue
        prompt = rest.split("\n- [")[0].strip()
        opts = parse_options(rest)
        n = sum(o["correct"] for o in opts)
        if n != 1: errs.append(f"{where} {h}: {n} best options")
        if any(not o["feedback"] for o in opts): errs.append(f"{where} {h}: option missing feedback")
        decisions.append({"title": h.strip(), "prompt": prompt, "options": opts})
    if not debrief: errs.append(f"{where}: missing debrief")
    return {"title": title.replace("Simulation: ", ""), "situation": situation, "decisions": decisions, "debrief": debrief}

def parse_day(path, errs):
    text = path.read_text()
    meta, body = parse_frontmatter(text)
    where = path.name
    private = meta.get("private") == "true"
    for pat in FORBIDDEN:
        for m in re.finditer(pat, text, re.I):
            line = text[:m.start()].count("\n") + 1
            if "front door" in pat or private:
                errs.append(f"{where}:{line}: forbidden term '{m.group(0)}'")
    head, secs = split_h2(body)
    day = {"id": meta["day"], "title": meta["title"], "minutes": int(meta["minutes"]), "private": private,
           "objectives": "", "lessons": [], "leaderQuestions": "", "quiz": [], "simulation": None, "sources": [], "extra": []}
    cited = set(re.findall(r"\[(S\d+)\]", body))
    for title, content in secs:
        if title == "Objectives": day["objectives"] = content
        elif title.startswith("Lesson") : day["lessons"].append({"title": title, "body": content})
        elif title.startswith("Questions a deposit leader"): day["leaderQuestions"] = content
        elif title == "Knowledge check": day["quiz"] = parse_quiz(content, errs, where)
        elif title.startswith("Simulation"): day["simulation"] = parse_sim(title, content, errs, where)
        elif title == "Sources":
            for line in content.splitlines():
                m = re.match(r"- (\[(S\d+)\] )?(.*)", line)
                if m and m.group(3).strip():
                    url = re.search(r"https?://\S+", line)
                    day["sources"].append({"id": m.group(2) or "", "text": m.group(3).strip(), "url": url.group(0) if url else ""})
        else: day["extra"].append({"title": title, "body": content})
    listed = {s["id"] for s in day["sources"] if s["id"]}
    for c in sorted(cited):
        if c not in listed: errs.append(f"{where}: cites {c} but it is not in Sources")
    for c in sorted(listed - cited):
        errs.append(f"{where}: source {c} is listed but never cited (warning)")
    if not private:
        if not day["quiz"]: errs.append(f"{where}: no knowledge check")
        if not day["simulation"]: errs.append(f"{where}: no simulation")
    return day

def main():
    cdir = pathlib.Path(sys.argv[1]); out = pathlib.Path(sys.argv[2])
    inc_private = "--include-private" in sys.argv
    errs = []
    days = [parse_day(p, errs) for p in sorted(cdir.glob("day*.md"))]
    private = [parse_day(p, errs) for p in sorted(cdir.glob("module-*.md"))]
    course = {"title": "Deposit Product Management 101", "subtitle": "Seven days to fluency", "version": "1.0", "days": days}
    if inc_private: course["modules"] = private
    out.write_text(json.dumps(course, indent=1))
    # length tell across the public course: the correct option should not be the longest much more often than chance
    qs = [q for d in days for q in d["quiz"]]
    lw = sum(1 for q in qs if len(q["options"]) > 1 and (lambda L, c: L[c] == max(L) and L.count(max(L)) == 1)([len(o["text"]) for o in q["options"]], [o["correct"] for o in q["options"]].index(True)))
    if qs and lw / len(qs) > 0.35: errs.append(f"course: the correct option is the longest in {lw} of {len(qs)} questions (limit 35%)")
    hard = [e for e in errs if "(warning)" not in e]
    for e in errs: print(("WARN " if "(warning)" in e else "ERR  ") + e)
    nq = sum(len(d["quiz"]) for d in days); nd = sum(len(d["simulation"]["decisions"]) for d in days if d["simulation"])
    print(f"days={len(days)} quiz_questions={nq} sim_decisions={nd} correct_is_longest={lw} errors={len(hard)}")
    sys.exit(1 if hard else 0)

main()
