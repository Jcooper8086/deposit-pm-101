// Progress merge rules, shared by the browser app and the sync Worker.
// Every change records a timestamp in state.stamps[path]. Merging keeps, item by item,
// whichever side changed it last. A reset records resetAt; anything changed before the
// latest reset is dropped. Quiz best scores and attempt counts never go down.
window.mergeProgress = function mergeProgress(a, b) {
  a = a || {}; b = b || {};
  const sa = a.stamps || {}, sb = b.stamps || {};
  const resetAt = Math.max(a.resetAt || 0, b.resetAt || 0);
  const out = {
    v: 1,
    started: [a.started, b.started].filter(Boolean).sort()[0] || new Date().toISOString(),
    lastVisit: [a.lastVisit, b.lastVisit].filter(Boolean).sort().pop() || null,
    resetAt, lessons: {}, quiz: {}, sims: {}, leader: {}, notes: {}, questions: {}, coachLink: "", myLinks: [], iosHintDismissed: false, stamps: {}
  };
  const pick = (path, va, vb) => {
    const ta = sa[path] || 0, tb = sb[path] || 0;
    const t = Math.max(ta, tb);
    if (t && t < resetAt) return { skip: true };
    if (!ta && !tb) {
      // legacy data with no stamps: keep whichever exists, but not if a reset happened
      if (resetAt) return { skip: true };
      return { v: va !== undefined ? va : vb, t: 0 };
    }
    return tb > ta ? { v: vb, t: tb } : { v: va, t: ta };
  };
  for (const group of ["lessons", "leader", "notes", "sims"]) {
    const keys = new Set([...Object.keys(a[group] || {}), ...Object.keys(b[group] || {})]);
    for (const k of keys) {
      const path = group + "/" + k;
      const r = pick(path, (a[group] || {})[k], (b[group] || {})[k]);
      if (r.skip) continue;
      if (r.t) out.stamps[path] = r.t;
      if (r.v !== undefined && r.v !== null && r.v !== false) out[group][k] = r.v;
    }
  }
  // sims: once done on any device, stays done (unless reset)
  for (const k of Object.keys(out.sims)) {
    const da = a.sims && a.sims[k] && a.sims[k].done && (sa["sims/" + k] || 0) >= resetAt;
    const db = b.sims && b.sims[k] && b.sims[k].done && (sb["sims/" + k] || 0) >= resetAt;
    if (da || db) out.sims[k] = Object.assign({}, out.sims[k], { done: true });
  }
  const qkeys = new Set([...Object.keys(a.quiz || {}), ...Object.keys(b.quiz || {})]);
  for (const k of qkeys) {
    const path = "quiz/" + k;
    const r = pick(path, (a.quiz || {})[k], (b.quiz || {})[k]);
    if (r.skip || !r.v) continue;
    const qa = (sa[path] || 0) >= resetAt ? (a.quiz || {})[k] : null;
    const qb = (sb[path] || 0) >= resetAt ? (b.quiz || {})[k] : null;
    const q = Object.assign({}, r.v);
    q.best = Math.max((qa && qa.best) || 0, (qb && qb.best) || 0);
    q.attempts = Math.max((qa && qa.attempts) || 0, (qb && qb.attempts) || 0);
    q.completed = !!((qa && qa.completed) || (qb && qb.completed));
    out.quiz[k] = q;
    if (r.t) out.stamps[path] = r.t;
  }
  // questions: kept through resets (they are for later review). Newest edit wins for the
  // question itself; the most recent answer is kept even if the other side edited later.
  const ka = a.questions || {}, kb = b.questions || {};
  for (const id of new Set([...Object.keys(ka), ...Object.keys(kb)])) {
    const path = "questions/" + id, x = ka[id], y = kb[id];
    const tx = sa[path] || 0, ty = sb[path] || 0;
    const base = !x ? y : !y ? x : (ty > tx ? y : x);
    if (!base) continue;
    const q = Object.assign({}, base);
    const ans = [x, y].filter(v => v && v.a).sort((m, n) => (m.answeredAt || 0) - (n.answeredAt || 0)).pop();
    if (ans && !q.deleted) { q.a = ans.a; q.answeredAt = ans.answeredAt || 0; }
    if ((x && x.deleted) || (y && y.deleted)) q.deleted = true;
    out.questions[id] = q;
    const t = Math.max(tx, ty); if (t) out.stamps[path] = t;
  }
  for (const f of ["coachLink", "myLinks", "iosHintDismissed"]) {
    const r = pick(f, a[f], b[f]);
    if (!r.skip && r.v !== undefined) { out[f] = r.v; if (r.t) out.stamps[f] = r.t; }
  }
  return out;
}
