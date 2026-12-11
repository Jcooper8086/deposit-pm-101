// Remote MCP server for Deposit PM 101 (streamable HTTP, JSON responses, no sessions).
// Lets Claude, on the learner's own Claude plan, read the course and answer the questions
// the learner saved in the app, writing answers back into synced progress.
// Course tools are open (the course is public). Question and progress tools need the
// learner's sync code, given in the connector URL (/mcp/<code>) or as a Bearer token.

const SERVER = { name: "deposit-pm-101", title: "Deposit PM 101", version: "1.0.0" };
const PROTOCOLS = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];
const INSTRUCTIONS =
  "Deposit PM 101 is a seven-day course on deposit product management. Use get_lesson or search_course to ground answers in the course, " +
  "and add current, reputable sources when a fact may have changed. When the learner asks you to answer their course questions, call " +
  "list_my_questions with status open, answer each one in plain language for a banking executive (short paragraphs, bold key terms, " +
  "simple tables where useful, no em dashes), and save each with answer_question. Never change lesson progress or scores.";

const TOOLS = [
  { name: "list_course", title: "List course days and lessons",
    description: "List the course's days and lessons with their numbers. Use it to find the lesson a question is about.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true } },
  { name: "get_lesson", title: "Read a lesson",
    description: "Read one lesson's full text and the day's sources. day is the day number (1 to 7). lesson is the lesson number such as \"4.2\", or its position in the day starting at 0.",
    inputSchema: { type: "object", properties: { day: { type: "string" }, lesson: { type: "string" } }, required: ["day", "lesson"], additionalProperties: false },
    annotations: { readOnlyHint: true } },
  { name: "search_course", title: "Search the course",
    description: "Search lesson titles and text for a word or phrase, for example \"loan-to-deposit\". Returns matching lessons with a short excerpt.",
    inputSchema: { type: "object", properties: { query: { type: "string" } }, required: ["query"], additionalProperties: false },
    annotations: { readOnlyHint: true } },
  { name: "list_my_questions", title: "List my saved questions",
    description: "List the questions and feedback the learner saved in the app, with the lesson each is about. status: open (no answer yet), answered, or all.",
    inputSchema: { type: "object", properties: { status: { type: "string", enum: ["open", "answered", "all"] } }, additionalProperties: false },
    annotations: { readOnlyHint: true } },
  { name: "answer_question", title: "Save an answer to a question",
    description: "Save your answer to one of the learner's saved questions. It appears under that lesson in the app and in My questions on every synced device. Markdown: bold, lists and simple tables.",
    inputSchema: { type: "object", properties: { id: { type: "string" }, answer: { type: "string" } }, required: ["id", "answer"], additionalProperties: false },
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true } },
  { name: "save_question", title: "Save a new question and answer",
    description: "Save a question the learner asked here in Claude, with your answer, into the app. day and lesson are optional (lesson like \"4.2\").",
    inputSchema: { type: "object", properties: { question: { type: "string" }, answer: { type: "string" }, day: { type: "string" }, lesson: { type: "string" } }, required: ["question"], additionalProperties: false },
    annotations: { readOnlyHint: false, destructiveHint: false } },
  { name: "get_all_qa", title: "Export all questions and answers",
    description: "Full text of every saved question, answer and feedback item, grouped by day and lesson in course order, as Markdown. Use it to rebuild a reference document of the learner's Q&A.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true } },
  { name: "get_my_progress", title: "Get my course progress",
    description: "Summarize the learner's progress: lessons read, quiz scores, simulations finished and open questions, by day.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true } }
];

const rpcResult = (id, result) => ({ jsonrpc: "2.0", id, result });
const rpcError = (id, code, message) => ({ jsonrpc: "2.0", id, error: { code, message } });
const text = (t, isError) => ({ content: [{ type: "text", text: t }], ...(isError ? { isError: true } : {}) });

function findLesson(day, lesson) {
  if (!day) return null;
  const s = String(lesson ?? "").trim();
  let idx = -1;
  if (/^\d+\.\d+$/.test(s)) idx = (day.lessons || []).findIndex(l => new RegExp("^Lesson " + s.replace(".", "\\.") + "\\b").test(l.title));
  else if (/^\d+$/.test(s)) idx = Number(s);
  return idx >= 0 && day.lessons && day.lessons[idx] ? { idx, l: day.lessons[idx] } : null;
}
const dayOf = (course, d) => course.days.find(x => String(x.id) === String(d ?? "").replace(/^day\s*/i, "").trim());

export async function handleMcp(request, env, code, store) {
  if (request.method === "GET" || request.method === "DELETE") return new Response(null, { status: 405, headers: { allow: "POST" } });
  if (request.method !== "POST") return new Response(null, { status: 405, headers: { allow: "POST" } });
  let msg;
  try { msg = JSON.parse(await request.text()); } catch { return json(rpcError(null, -32700, "Parse error"), 400); }
  const batch = Array.isArray(msg), list = batch ? msg : [msg];
  let course = null;
  const getCourse = async () => course || (course = await store.course());
  const out = [];
  for (const m of list) {
    if (!m || m.jsonrpc !== "2.0" || typeof m.method !== "string") { out.push(rpcError(m && m.id !== undefined ? m.id : null, -32600, "Invalid request")); continue; }
    if (m.id === undefined || m.id === null) continue; // notification
    try { out.push(await dispatch(m, getCourse, code, store)); }
    catch (e) { out.push(rpcError(m.id, -32603, "Internal error")); }
  }
  if (!out.length) return new Response(null, { status: 202 });
  return json(batch ? out : out[0]);
}

async function dispatch(m, getCourse, code, store) {
  const p = m.params || {};
  if (m.method === "initialize") {
    const v = PROTOCOLS.includes(p.protocolVersion) ? p.protocolVersion : PROTOCOLS[0];
    return rpcResult(m.id, { protocolVersion: v, capabilities: { tools: { listChanged: false } }, serverInfo: SERVER, instructions: INSTRUCTIONS });
  }
  if (m.method === "ping") return rpcResult(m.id, {});
  if (m.method === "tools/list") return rpcResult(m.id, { tools: TOOLS });
  if (m.method === "resources/list") return rpcResult(m.id, { resources: [] });
  if (m.method === "prompts/list") return rpcResult(m.id, { prompts: [] });
  if (m.method !== "tools/call") return rpcError(m.id, -32601, "Method not found");
  const name = p.name, a = p.arguments || {};
  if (!TOOLS.some(t => t.name === name)) return rpcError(m.id, -32602, "Unknown tool " + name);
  const c = await getCourse();

  if (name === "list_course") {
    return rpcResult(m.id, text(c.days.map(d => "Day " + d.id + ": " + d.title + "\n" + (d.lessons || []).map(l => "  - " + l.title).join("\n")).join("\n\n")));
  }
  if (name === "get_lesson") {
    const d = dayOf(c, a.day), f = findLesson(d, a.lesson);
    if (!f) return rpcResult(m.id, text("No lesson " + a.lesson + " on day " + a.day + ". Use list_course to see lesson numbers.", true));
    const src = (d.sources || []).map(s => "- [" + s.id + "] " + s.text).join("\n");
    return rpcResult(m.id, text("Day " + d.id + ": " + d.title + "\n# " + f.l.title + "\n\n" + f.l.body + (src ? "\n\nSources for this day:\n" + src : "")));
  }
  if (name === "search_course") {
    const q = String(a.query || "").toLowerCase().trim();
    if (q.length < 2) return rpcResult(m.id, text("Give a longer search phrase.", true));
    const words = q.split(/\s+/).filter(Boolean), hits = [];
    for (const d of c.days) (d.lessons || []).forEach((l, i) => {
      const hay = (l.title + " " + l.body).toLowerCase();
      const score = words.reduce((n, w) => n + (hay.split(w).length - 1), 0) + (hay.includes(q) ? 5 : 0);
      if (score && words.every(w => hay.includes(w))) {
        const at = Math.max(0, hay.indexOf(words[0]) - 120);
        hits.push({ score, line: "Day " + d.id + " · " + l.title + "\n  ..." + (l.title + " " + l.body).slice(at, at + 320).replace(/\s+/g, " ") + "..." });
      }
    });
    hits.sort((x, y) => y.score - x.score);
    return rpcResult(m.id, text(hits.length ? hits.slice(0, 8).map(h => h.line).join("\n\n") : "No lessons mention \"" + a.query + "\"."));
  }

  // learner tools need the sync code
  if (!code) return rpcResult(m.id, text("This connector address has no sync code. In the app, open Settings and copy the connector address, then add that address in Claude.", true));
  const rec = await store.read(code);
  if (!rec) return rpcResult(m.id, text("No saved progress was found for this connector's sync code. Check the address in the app's Settings.", true));
  const state = rec.state || { v: 1, lessons: {}, quiz: {}, sims: {}, leader: {}, notes: {}, questions: {}, stamps: {} };
  state.questions = state.questions || {}; state.stamps = state.stamps || {};
  const live = Object.values(state.questions).filter(q => q && !q.deleted);

  if (name === "list_my_questions") {
    const st = a.status || "open";
    const rows = live.filter(q => st === "all" ? true : st === "answered" ? !!q.a : (!q.a && q.kind !== "feedback"))
      .sort((x, y) => (x.askedAt || 0) - (y.askedAt || 0));
    if (!rows.length) return rpcResult(m.id, text(st === "open" ? "No open questions. Everything saved has an answer." : "No questions match."));
    return rpcResult(m.id, text(rows.map(q => {
      const d = q.day ? dayOf(c, q.day) : null, l = d && q.lesson !== null && q.lesson !== undefined ? (d.lessons || [])[q.lesson] : null;
      return "id: " + q.id + "\nkind: " + (q.kind || "question") + "\nlesson: " + (d ? "Day " + d.id + (l ? ", " + l.title + " (get_lesson day " + d.id + ", lesson " + q.lesson + ")" : "") : "general") +
        "\nasked: " + new Date(q.askedAt || 0).toISOString().slice(0, 10) + "\nquestion: " + q.q + (q.a ? "\nanswer: " + q.a : "");
    }).join("\n\n")));
  }
  if (name === "get_all_qa") {
    if (!live.length) return rpcResult(m.id, text("No questions saved yet."));
    const key = q => { const d = q.day ? c.days.findIndex(x => String(x.id) === String(q.day)) : -1; return [d < 0 ? 999 : d, q.lesson === null || q.lesson === undefined ? 999 : q.lesson, q.askedAt || 0]; };
    const rows = live.slice().sort((x, y) => { const a1 = key(x), b1 = key(y); return a1[0] - b1[0] || a1[1] - b1[1] || a1[2] - b1[2]; });
    const out = []; let lastDay = null, lastLesson = null;
    for (const q of rows) {
      const d = q.day ? dayOf(c, q.day) : null, l = d && q.lesson !== null && q.lesson !== undefined ? (d.lessons || [])[q.lesson] : null;
      const dh = d ? "## Day " + d.id + ": " + d.title : "## General questions and course feedback";
      if (dh !== lastDay) { out.push(dh); lastDay = dh; lastLesson = null; }
      const lh = l ? "### " + l.title : (d ? "### Day " + d.id + " general" : null);
      if (lh && lh !== lastLesson) { out.push(lh); lastLesson = lh; }
      out.push("**" + (q.kind === "feedback" ? "Feedback" : "Q") + " (" + new Date(q.askedAt || 0).toISOString().slice(0, 10) + ", id " + q.id + "):** " + q.q + "\n\n" + (q.a ? "**A:** " + q.a : (q.kind === "feedback" ? "" : "_Not answered yet._")));
    }
    return rpcResult(m.id, text(out.join("\n\n")));
  }
  if (name === "get_my_progress") {
    const lines = c.days.map(d => {
      const n = (d.lessons || []).length, read = (d.lessons || []).filter((_, i) => state.lessons && state.lessons[d.id + ":" + i]).length;
      const qz = state.quiz && state.quiz[d.id], sim = state.sims && state.sims[d.id] && state.sims[d.id].done;
      const open = live.filter(q => q.day === String(d.id) && !q.a && q.kind !== "feedback").length;
      return "Day " + d.id + " (" + d.title + "): " + read + " of " + n + " lessons read; quiz " + (qz && qz.completed ? "best " + qz.best + "%" : "not finished") + "; simulation " + (sim ? "done" : "not done") + (open ? "; " + open + " open questions" : "");
    });
    return rpcResult(m.id, text(lines.join("\n")));
  }
  const now = Date.now();
  if (name === "answer_question") {
    const q = state.questions[a.id];
    if (!q || q.deleted) return rpcResult(m.id, text("No question with id " + a.id + ". Use list_my_questions to see ids.", true));
    const ans = String(a.answer || "").trim();
    if (!ans) return rpcResult(m.id, text("The answer is empty.", true));
    q.a = ans.slice(0, 20000); q.answeredAt = now; q.answeredBy = "claude";
    state.stamps["questions/" + q.id] = now;
    await store.write(code, state, [q.id]);
    return rpcResult(m.id, text("Saved. The answer will appear under that lesson and in My questions the next time the app syncs (it syncs when opened)."));
  }
  if (name === "save_question") {
    const qtext = String(a.question || "").trim();
    if (!qtext) return rpcResult(m.id, text("The question is empty.", true));
    const d = a.day ? dayOf(c, a.day) : null, f = d && a.lesson ? findLesson(d, a.lesson) : null;
    const id = "q" + now.toString(36) + Math.random().toString(36).slice(2, 6);
    state.questions[id] = { id, kind: "question", day: d ? String(d.id) : null, lesson: f ? f.idx : null, lessonTitle: f ? f.l.title : (d ? d.title : ""),
      q: qtext.slice(0, 4000), a: String(a.answer || "").trim().slice(0, 20000), askedAt: now, answeredAt: a.answer ? now : 0, answeredBy: a.answer ? "claude" : undefined, source: "claude" };
    state.stamps["questions/" + id] = now;
    await store.write(code, state, [id]);
    return rpcResult(m.id, text("Saved to My questions" + (f ? " under " + f.l.title : "") + "."));
  }
  return rpcError(m.id, -32601, "Unhandled tool");
}

function json(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
}
