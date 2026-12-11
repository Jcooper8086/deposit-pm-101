/* Deposit Product Management 101: offline course app. No external dependencies. */
(function () {
  "use strict";

  var COURSE = window.COURSE_DATA;
  var STORE_KEY = "dpm101.progress.v1";
  var MODULE_KEY = "dpm101.modules.v1";
  var app = document.getElementById("app");

  // ---------- storage ----------
  function blank() {
    return { v: 1, started: new Date().toISOString(), lastVisit: null, resetAt: 0, lessons: {}, quiz: {}, sims: {}, leader: {}, notes: {}, questions: {}, coachLink: "", myLinks: [], iosHintDismissed: false, stamps: {} };
  }
  function load() {
    try { var s = JSON.parse(localStorage.getItem(STORE_KEY)); if (s && s.v === 1) return Object.assign(blank(), s); } catch (e) {}
    return blank();
  }
  var state = load();
  function touch(path) { state.stamps = state.stamps || {}; state.stamps[path] = Date.now(); }
  function save(fromSync) {
    state.lastVisit = new Date().toISOString();
    if (!fromSync && typeof Sync !== "undefined") Sync.changed();
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { alertBox("Could not save progress on this device."); }
  }
  function loadModules() {
    try { var m = JSON.parse(localStorage.getItem(MODULE_KEY)); if (Array.isArray(m)) return m; } catch (e) {}
    return [];
  }
  var modules = loadModules();
  function allDays() { return COURSE.days.concat(modules); }
  function findDay(id) { return allDays().filter(function (d) { return String(d.id) === String(id); })[0]; }

  // ---------- markdown (small, safe subset) ----------
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function inline(s) {
    s = esc(s);
    s = s.replace(/`([^`]+)`/g, "<code>$1</code>");
    s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    s = s.replace(/(^|[\s(])_([^_]+)_(?=[\s).,;:]|$)/g, "$1<em>$2</em>");
    s = s.replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
    s = s.replace(/(^|[\s(])(https?:\/\/[^\s<)]+)/g, function (m, p, u) {
      var clean = u.replace(/[.,;]+$/, "");
      return p + '<a href="' + clean + '" target="_blank" rel="noopener">' + clean + "</a>" + u.slice(clean.length);
    });
    return s;
  }
  function md(text) {
    var lines = String(text || "").split("\n");
    var out = [], i = 0;
    while (i < lines.length) {
      var l = lines[i];
      if (!l.trim()) { i++; continue; }
      if (/^\|/.test(l)) {
        var rows = [];
        while (i < lines.length && /^\|/.test(lines[i])) { rows.push(lines[i]); i++; }
        var cells = function (r) { return r.replace(/^\||\|$/g, "").split("|").map(function (c) { return c.trim(); }); };
        var h = cells(rows[0]);
        var body = rows.slice(1).filter(function (r) { return !/^\|[\s\-:|]+\|$/.test(r); });
        out.push("<table><thead><tr>" + h.map(function (c) { return "<th>" + inline(c) + "</th>"; }).join("") + "</tr></thead><tbody>" +
          body.map(function (r) { return "<tr>" + cells(r).map(function (c) { return "<td>" + inline(c) + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table>");
        continue;
      }
      var hm = /^(#{1,4})\s+(.*)$/.exec(l);
      if (hm) { var lv = Math.min(4, hm[1].length + 1); out.push("<h" + lv + ">" + inline(hm[2]) + "</h" + lv + ">"); i++; continue; }
      if (/^>\s?/.test(l)) {
        var q = [];
        while (i < lines.length && /^>\s?/.test(lines[i])) { q.push(lines[i].replace(/^>\s?/, "")); i++; }
        out.push("<blockquote>" + inline(q.join(" ")) + "</blockquote>");
        continue;
      }
      if (/^\s*[-*]\s+/.test(l) || /^\s*\d+\.\s+/.test(l)) {
        var ordered = /^\s*\d+\.\s+/.test(l), items = [];
        while (i < lines.length && (/^\s*[-*]\s+/.test(lines[i]) || /^\s*\d+\.\s+/.test(lines[i]) || (/^\s{2,}\S/.test(lines[i]) && items.length))) {
          var t = lines[i];
          if (/^\s*[-*]\s+/.test(t) || /^\s*\d+\.\s+/.test(t)) items.push(t.replace(/^\s*([-*]|\d+\.)\s+/, ""));
          else items[items.length - 1] += " " + t.trim();
          i++;
        }
        var tag = ordered ? "ol" : "ul";
        out.push("<" + tag + ">" + items.map(function (x) { return "<li>" + inline(x) + "</li>"; }).join("") + "</" + tag + ">");
        continue;
      }
      var p = [];
      while (i < lines.length && lines[i].trim() && !/^(\||#{1,4}\s|>|\s*[-*]\s+|\s*\d+\.\s+)/.test(lines[i])) { p.push(lines[i]); i++; }
      if (!p.length) { p.push(l); i++; }
      out.push("<p>" + inline(p.join(" ")) + "</p>");
    }
    return '<div class="md">' + out.join("\n") + "</div>";
  }

  // ---------- progress math ----------
  function leaderItems(day) {
    var items = [];
    String(day.leaderQuestions || "").split("\n").forEach(function (line) {
      var m = /^\d+\.\s+\*\*(.+?)\*\*\s*(.*)$/.exec(line.trim());
      if (m) items.push({ q: m[1], good: m[2].replace(/^What good looks like:\s*/i, "") });
    });
    return items;
  }
  function dayProgress(day) {
    var total = 0, done = 0;
    (day.lessons || []).forEach(function (l, i) { total++; if (state.lessons[day.id + ":" + i]) done++; });
    if (day.quiz && day.quiz.length) { total++; if (state.quiz[day.id] && state.quiz[day.id].completed) done++; }
    if (day.simulation) { total++; if (state.sims[day.id] && state.sims[day.id].done) done++; }
    var lq = leaderItems(day).length;
    if (lq) { total++; var rated = 0; for (var k = 0; k < lq; k++) if (state.leader[day.id + ":" + k]) rated++; if (rated === lq) done++; }
    return { done: done, total: total, pct: total ? Math.round(100 * done / total) : 0 };
  }
  function overall() {
    var d = 0, t = 0;
    COURSE.days.forEach(function (day) { var p = dayProgress(day); d += p.done; t += p.total; });
    return t ? Math.round(100 * d / t) : 0;
  }
  function quizAvg() {
    var s = 0, n = 0;
    COURSE.days.forEach(function (day) { var q = state.quiz[day.id]; if (q && q.completed) { s += q.best; n++; } });
    return n ? Math.round(s / n) : null;
  }
  function bar(pct) { return '<div class="bar" role="progressbar" aria-valuenow="' + pct + '" aria-valuemin="0" aria-valuemax="100"><span style="width:' + pct + '%"></span></div>'; }

  // ---------- views ----------
  function setNav(route) {
    document.querySelectorAll("nav a").forEach(function (a) {
      var h = a.getAttribute("href");
      a.classList.toggle("active", (h === "#/" && (route === "" || route.indexOf("day") === 0)) || h === "#/" + route);
    });
  }

  function cleanLinks(list) {
    return (Array.isArray(list) ? list : []).filter(function (l) { return l && typeof l.t === "string" && /^https:\/\//.test(l.u || ""); })
      .slice(0, 6).map(function (l) { return { t: l.t.slice(0, 40), u: String(l.u).slice(0, 500) }; });
  }
  function linksRow() {
    var L = cleanLinks(state.myLinks);
    if (!L.length) return "";
    return "<div class='row mylinks'>" + L.map(function (l, i) {
      return "<a class='btn" + (i === 0 ? " primary" : "") + "' href='" + esc(l.u) + "' target='_blank' rel='noopener'>" + esc(l.t) + "</a>";
    }).join("") + "</div>";
  }
  function viewHome() {
    var ov = overall(), qa = quizAvg();
    var next = COURSE.days.filter(function (d) { return dayProgress(d).pct < 100; })[0];
    var h = "<h1>" + esc(COURSE.title) + "</h1><p class='muted'>" + esc(COURSE.subtitle) +
      ". Each day has lessons, questions a deposit leader must answer, a knowledge check and a simulation. Plan on 3 to 4 hours a day.</p>";
    h += linksRow();
    h += "<div class='stats'><div class='stat'><span class='muted'>Course complete</span><b>" + ov + "%</b>" + bar(ov) + "</div>" +
      "<div class='stat'><span class='muted'>Average best quiz score</span><b>" + (qa === null ? "Not started" : qa + "%") + "</b></div>" +
      "<div class='stat'><span class='muted'>Next up</span><b style='font-size:17px'>" + (next ? "Day " + esc(next.id) : "All done") + "</b>" +
      (next ? "<a href='#/day/" + esc(next.id) + "'>Continue</a>" : "<a href='#/review'>Go to review</a>") + "</div></div>";
    h += "<h2>Seven days</h2><div class='grid'>";
    COURSE.days.forEach(function (d) {
      var p = dayProgress(d), q = state.quiz[d.id];
      h += "<a class='daycard' href='#/day/" + esc(d.id) + "'><div class='num'>Day " + esc(d.id) + " · about " + Math.round(d.minutes / 60 * 2) / 2 + " hours</div>" +
        "<div class='t'>" + esc(d.title) + "</div>" + bar(p.pct) +
        "<div class='row' style='margin-top:8px'><span class='pill " + (p.pct === 100 ? "ok" : "") + "'>" + p.pct + "%</span>" +
        (q && q.completed ? "<span class='pill " + (q.best >= 80 ? "ok" : "warn") + "'>Quiz best " + q.best + "%</span>" : "") + "</div></a>";
    });
    h += "</div>";
    if (modules.length) {
      h += "<h2>Your private modules</h2><p class='muted'>Stored only on this device.</p><div class='grid'>";
      modules.forEach(function (d) {
        h += "<a class='daycard' href='#/day/" + esc(d.id) + "'><div class='num'>Private module</div><div class='t'>" + esc(d.title) + "</div></a>";
      });
      h += "</div>";
    }
    var ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    if (ios && !navigator.standalone && /^https:$/.test(location.protocol) && !state.iosHintDismissed) {
      h = "<div class='card' id='ios-hint'><strong>Install on your iPhone or iPad.</strong> In Safari, tap the Share button, then <strong>Add to Home Screen</strong>. The app opens full screen and works offline. Progress in the installed app is kept separately from Safari, so install first, or move progress with Settings, Export and Import. <div class='row' style='margin-top:8px'><button id='ios-ok'>Got it</button></div></div>" + h;
    }
    if (state.coachLink) h += "<div class='card'>Your Claude project: <a href='" + esc(state.coachLink) + "' target='_blank' rel='noopener'>open</a></div>";
    app.innerHTML = h;
    var iok = document.getElementById("ios-ok");
    if (iok) iok.addEventListener("click", function () { state.iosHintDismissed = true; touch("iosHintDismissed"); save(); viewHome(); });
  }

  function dayTabs(day, tab) {
    var tabs = [["learn", "Lessons"], ["leader", "Leader questions"]];
    if (day.quiz && day.quiz.length) tabs.push(["quiz", "Knowledge check"]);
    if (day.simulation) tabs.push(["sim", "Simulation"]);
    tabs.push(["sources", "Sources"], ["notes", "My notes"]);
    return "<div class='tabs'>" + tabs.map(function (t) {
      return "<a class='" + (t[0] === tab ? "active" : "") + "' href='#/day/" + esc(day.id) + "/" + t[0] + "'>" + t[1] + "</a>";
    }).join("") + "</div>";
  }

  function viewDay(id, tab) {
    var day = findDay(id);
    if (!day) { app.innerHTML = "<p>That day was not found. <a href='#/'>Back to the course</a></p>"; return; }
    tab = tab || "learn";
    var p = dayProgress(day);
    var h = "<p><a href='#/'>Course</a></p><div class='num muted' style='font-weight:700'>" + (day.private ? "Private module" : "Day " + esc(day.id)) + "</div><h1>" + esc(day.title) + "</h1>" +
      "<div class='row'><span class='pill'>" + p.pct + "% complete</span><span class='muted'>About " + Math.round(day.minutes / 60 * 2) / 2 + " hours</span></div>" + bar(p.pct) + dayTabs(day, tab);
    if (tab === "learn") h += learnView(day);
    else if (tab === "leader") h += leaderView(day);
    else if (tab === "quiz") h += quizView(day);
    else if (tab === "sim") h += simView(day);
    else if (tab === "sources") h += sourcesView(day);
    else if (tab === "notes") h += notesView(day);
    app.innerHTML = h;
    wireDay(day, tab);
  }

  function learnView(day) {
    var h = "";
    if (day.objectives) h += "<div class='card'><h3 style='margin-top:0'>Objectives</h3>" + md(day.objectives) + "</div>";
    (day.lessons || []).forEach(function (l, i) {
      var key = day.id + ":" + i, done = !!state.lessons[key];
      h += "<details class='lesson'" + (i === firstUnread(day) || openAsk === day.id + ":" + i ? " open" : "") + "><summary><span>" + esc(l.title) + "</span><span class='pill " + (done ? "ok" : "") + "'>" + (done ? "Done" : "To read") + "</span></summary>" +
        "<div class='body'>" + md(l.body) + "<label class='check'><input type='checkbox' data-lesson='" + esc(key) + "'" + (done ? " checked" : "") + "> I've read and understood this lesson</label>" + askBox(day, i, l) + "</div></details>";
    });
    (day.extra || []).forEach(function (x) { h += "<details class='lesson'><summary><span>" + esc(x.title) + "</span></summary><div class='body'>" + md(x.body) + "</div></details>"; });
    if (day.quiz && day.quiz.length) h += "<div class='row' style='margin-top:16px'><a class='btn primary' href='#/day/" + esc(day.id) + "/leader'>Next: leader questions</a></div>";
    return h;
  }
  // ---------- questions ----------
  var openAsk = null;
  function qList(filter) {
    return Object.keys(state.questions || {}).map(function (k) { return state.questions[k]; })
      .filter(function (q) { return q && !q.deleted && (!filter || filter(q)); })
      .sort(function (a, b) { return (a.askedAt || 0) - (b.askedAt || 0); });
  }
  function newId() { return "q" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function addQuestion(text, day, lessonIdx, kind) {
    var d = day ? findDay(day) : null, l = d && lessonIdx !== null && lessonIdx !== undefined ? (d.lessons || [])[lessonIdx] : null;
    var q = { id: newId(), kind: kind || "question", day: d ? String(d.id) : null, lesson: l ? lessonIdx : null, lessonTitle: l ? l.title : (d ? d.title : ""), q: text, a: "", askedAt: Date.now(), answeredAt: 0 };
    state.questions[q.id] = q; touch("questions/" + q.id); save();
    return q;
  }
  function askPrompt(q) {
    var where = q.day ? "Day " + q.day + (q.lessonTitle ? ", " + q.lessonTitle : "") : "the course";
    return "Using my Deposit PM 101 connector, read " + where + " and answer my question below in plain language, grounded in the lesson and current sources where needed. " +
      "Then save your answer to the app with answer_question (question id " + q.id + ").\n\nQuestion: " + q.q;
  }
  function askNow(q) {
    var text = askPrompt(q);
    try { if (navigator.clipboard) navigator.clipboard.writeText(text); } catch (e) {}
    window.open(state.coachLink || "https://claude.ai/new", "_blank", "noopener");
    alertBox("Question copied. Paste it into Claude and send.");
  }
  function qaHtml(q, showWhere) {
    var h = "<div class='qa' data-qid='" + esc(q.id) + "'>";
    if (showWhere) h += "<div class='muted small'>" + (q.kind === "feedback" ? "<span class='pill'>Feedback</span> " : "") + (q.day ? "<a href='#/day/" + esc(q.day) + "'>Day " + esc(q.day) + "</a>" + (q.lessonTitle ? " · " + esc(q.lessonTitle) : "") : "General") + " · " + new Date(q.askedAt).toLocaleDateString() + "</div>";
    h += "<p class='q'><strong>" + (q.kind === "feedback" ? "Feedback" : "You asked") + ":</strong> " + inline(q.q) + "</p>";
    if (q.a) h += "<div class='a'><div class='muted small'>Claude answered" + (q.answeredAt ? " · " + new Date(q.answeredAt).toLocaleDateString() : "") + "</div>" + md(q.a) + "</div>";
    else if (q.kind !== "feedback") h += "<p class='muted small'>Waiting for an answer. In Claude, say \"answer my course questions\", or tap Ask now.</p>";
    h += "<div class='row'>" + (!q.a && q.kind !== "feedback" ? "<button data-qnow='" + esc(q.id) + "'>Ask now</button>" : "") + "<button data-qdel='" + esc(q.id) + "'>Delete</button></div></div>";
    return h;
  }
  function askBox(day, i, l) {
    if (day.private) return "";
    var key = day.id + ":" + i, list = qList(function (q) { return q.day === String(day.id) && q.lesson === i; });
    var open = openAsk === key || list.some(function (q) { return !q.a; });
    return "<details class='ask'" + (open ? " open" : "") + " data-askkey='" + esc(key) + "'><summary>Ask any questions" + (list.length ? " (" + list.length + ")" : "") + "</summary>" +
      list.map(function (q) { return qaHtml(q, false); }).join("") +
      "<textarea data-askinput='" + esc(key) + "' placeholder='What would you like to know more about? Type or use your keyboard microphone.'></textarea>" +
      "<div class='row'><button class='primary' data-asksave='" + esc(key) + "'>Save question</button><button data-asknow='" + esc(key) + "'>Save and ask Claude now</button></div></details>";
  }
  function wireQuestions(rerender) {
    app.querySelectorAll("[data-asksave],[data-asknow]").forEach(function (b) {
      b.addEventListener("click", function () {
        var key = b.dataset.asksave || b.dataset.asknow, ta = app.querySelector("[data-askinput='" + key + "']");
        var text = (ta.value || "").trim(); if (!text) return alertBox("Type a question first.");
        var parts = key.split(":"), q = addQuestion(text, parts[0], Number(parts[1]));
        openAsk = key;
        if (b.dataset.asknow) askNow(q); else alertBox("Saved. It's in My questions too.");
        rerender();
      });
    });
    app.querySelectorAll("[data-qnow]").forEach(function (b) { b.addEventListener("click", function () { var q = state.questions[b.dataset.qnow]; if (q) askNow(q); }); });
    app.querySelectorAll("[data-qdel]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (!b.dataset.armed) { b.dataset.armed = "1"; b.textContent = "Press again to delete"; return; }
        var q = state.questions[b.dataset.qdel]; if (!q) return;
        q.deleted = true; q.q = ""; q.a = ""; touch("questions/" + q.id); save(); rerender();
      });
    });
  }
  function viewQuestions(filter) {
    filter = filter || "all";
    var all = qList(), open = all.filter(function (q) { return !q.a && q.kind !== "feedback"; });
    var shown = all.filter(function (q) { return filter === "open" ? (!q.a && q.kind !== "feedback") : filter === "answered" ? !!q.a : filter === "feedback" ? q.kind === "feedback" : true; });
    var h = "<h1>My questions</h1><p class='muted'>Every question you ask in a lesson collects here with its answer. " + all.length + " total, " + open.length + " waiting for an answer.</p>" +
      "<div class='tabs'>" + [["all", "All"], ["open", "Waiting"], ["answered", "Answered"], ["feedback", "Feedback"]].map(function (t) { return "<a href='#/questions/" + t[0] + "'" + (t[0] === filter ? " class='active'" : "") + ">" + t[1] + "</a>"; }).join("") + "</div>" +
      "<div class='card'><h3 style='margin-top:0'>Ask a general question or send feedback</h3><textarea id='gq' placeholder='A question about anything in the course, or feedback on the course itself.'></textarea>" +
      "<div class='row'><button class='primary' id='gq-q'>Save as question</button><button id='gq-f'>Save as feedback</button></div></div>" +
      "<div class='row'><button id='q-copy'>Copy all for review</button><button id='q-synth'>Copy a synthesis prompt for Claude</button></div>";
    var byDay = {};
    shown.forEach(function (q) { var k = q.day || "General"; (byDay[k] = byDay[k] || []).push(q); });
    var keys = Object.keys(byDay).sort(function (a, b) { return a === "General" ? 1 : b === "General" ? -1 : Number(a) - Number(b) || String(a).localeCompare(b); });
    if (!keys.length) h += "<div class='card'>Nothing here yet. Open any lesson and use Ask any questions under the checkbox.</div>";
    keys.forEach(function (k) {
      var d = findDay(k);
      h += "<h2>" + (k === "General" ? "General" : "Day " + esc(k) + (d ? ": " + esc(d.title) : "")) + "</h2><div class='card'>" + byDay[k].map(function (q) { return qaHtml(q, true); }).join("") + "</div>";
    });
    app.innerHTML = h;
    wireQuestions(function () { viewQuestions(filter); });
    function saveGeneral(kind) { var t = document.getElementById("gq").value.trim(); if (!t) return alertBox("Type something first."); addQuestion(t, null, null, kind); alertBox("Saved."); viewQuestions(filter); }
    document.getElementById("gq-q").addEventListener("click", function () { saveGeneral("question"); });
    document.getElementById("gq-f").addEventListener("click", function () { saveGeneral("feedback"); });
    function copy(text, msg) { (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(function () { alertBox(msg); }, function () { alertBox("Could not copy on this device."); }); }
    document.getElementById("q-copy").addEventListener("click", function () {
      copy(all.map(function (q) { return "## " + (q.day ? "Day " + q.day + (q.lessonTitle ? ": " + q.lessonTitle : "") : "General") + (q.kind === "feedback" ? " (feedback)" : "") + "\n\n**Q:** " + q.q + "\n\n" + (q.a ? "**A:** " + q.a : "_Not answered yet._"); }).join("\n\n---\n\n"), "Copied " + all.length + " items.");
    });
    document.getElementById("q-synth").addEventListener("click", function () {
      copy("Using my Deposit PM 101 connector, read all my questions and answers with list_my_questions (status all). Synthesize them: the main themes, what they say about gaps in my understanding, which lessons to revisit, follow-up questions a deposit leader should be ready for, and any feedback that should change the course.", "Prompt copied. Paste it into Claude.");
    });
  }

  function firstUnread(day) {
    for (var i = 0; i < (day.lessons || []).length; i++) if (!state.lessons[day.id + ":" + i]) return i;
    return -1;
  }

  function leaderView(day) {
    var items = leaderItems(day);
    if (!items.length) return "<p class='muted'>No leader questions for this section.</p>";
    var h = "<p class='muted'>Answer each out loud in under two minutes, then reveal what good looks like and rate yourself honestly.</p><div class='card'>";
    items.forEach(function (it, k) {
      var key = day.id + ":" + k, r = state.leader[key];
      h += "<div class='lq'><strong>" + (k + 1) + ". " + inline(it.q) + "</strong>" +
        "<details style='margin:8px 0'><summary class='muted' style='cursor:pointer'>Reveal what good looks like</summary><div class='explain'>" + inline(it.good) + "</div></details>" +
        "<div class='row'><button data-leader='" + esc(key) + "' data-val='confident' class='" + (r === "confident" ? "primary" : "") + "'>I can answer this</button>" +
        "<button data-leader='" + esc(key) + "' data-val='review' class='" + (r === "review" ? "primary" : "") + "'>Needs work</button></div></div>";
    });
    return h + "</div>";
  }

  // Stable shuffled display order so the correct answer is not always in the same position.
  function order(n, seed) {
    var h = 2166136261;
    for (var c = 0; c < seed.length; c++) { h ^= seed.charCodeAt(c); h = Math.imul(h, 16777619) >>> 0; }
    var idx = []; for (var i = 0; i < n; i++) idx.push(i);
    for (var j = n - 1; j > 0; j--) { h = (Math.imul(h, 1664525) + 1013904223) >>> 0; var k = h % (j + 1); var t = idx[j]; idx[j] = idx[k]; idx[k] = t; }
    return idx;
  }

  function quizView(day) {
    var qs = day.quiz, st = state.quiz[day.id] || {};
    var cur = st.current || {};
    var answered = Object.keys(cur).length;
    var h = "<p class='muted'>" + qs.length + " questions. Pick an answer to see the explanation." + (st.completed ? " Best score: " + st.best + "% over " + st.attempts + " attempt" + (st.attempts === 1 ? "" : "s") + "." : "") + "</p>";
    qs.forEach(function (q, qi) {
      var pick = cur[q.id];
      h += "<div class='card'><div class='muted' style='font-size:13px;font-weight:700'>Question " + (qi + 1) + "</div><p><strong>" + inline(q.question) + "</strong></p>";
      order(q.options.length, day.id + ":" + q.id).forEach(function (oi) {
        var o = q.options[oi], cls = "";
        if (pick !== undefined) { if (o.correct) cls = "correct"; else if (pick === oi) cls = "wrong"; }
        h += "<button class='opt " + cls + "' data-q='" + esc(q.id) + "' data-o='" + oi + "'" + (pick !== undefined ? " disabled" : "") + ">" + inline(o.text) + "</button>";
      });
      if (pick !== undefined) h += "<div class='explain'>" + (q.options[pick].correct ? "<strong>Correct.</strong> " : "<strong>Not quite.</strong> ") + inline(q.why) + "</div>";
      h += "</div>";
    });
    if (answered === qs.length) {
      var score = Math.round(100 * qs.filter(function (q) { return q.options[cur[q.id]] && q.options[cur[q.id]].correct; }).length / qs.length);
      h += "<div class='card'><h3 style='margin-top:0'>Score: " + score + "%</h3><p class='muted'>" + (score >= 80 ? "Strong. Move on to the simulation." : "Review the lessons behind the questions you missed, then retake.") + "</p>" +
        "<div class='row'><button id='retake'>Retake the quiz</button>" + (day.simulation ? "<a class='btn primary' href='#/day/" + esc(day.id) + "/sim'>Next: simulation</a>" : "") + "</div></div>";
    }
    return h;
  }

  function simView(day) {
    var sim = day.simulation, st = state.sims[day.id] || { choices: [] };
    var h = "<div class='card'><h3 style='margin-top:0'>" + esc(sim.title) + "</h3>" + md(sim.situation) + "</div>";
    for (var i = 0; i < sim.decisions.length; i++) {
      var d = sim.decisions[i], pick = st.choices[i];
      if (i > st.choices.length) break;
      h += "<div class='card'><div class='muted' style='font-size:13px;font-weight:700'>" + esc(d.title) + "</div>" + md(d.prompt);
      order(d.options.length, day.id + ":sim:" + i).forEach(function (oi) {
        var o = d.options[oi], cls = "";
        if (pick !== undefined) { if (o.correct) cls = "correct"; else if (pick === oi) cls = "wrong"; }
        h += "<button class='opt " + cls + "' data-d='" + i + "' data-o='" + oi + "'" + (pick !== undefined ? " disabled" : "") + ">" + inline(o.text) + "</button>";
        if (pick !== undefined) h += "<div class='fb " + (o.correct ? "good" : "") + "'>" + (o.correct ? "Best choice. " : "") + inline(o.feedback) + "</div>";
      });
      h += "</div>";
      if (pick === undefined) break;
    }
    if (st.choices.length === sim.decisions.length) {
      var best = sim.decisions.filter(function (d, i) { return d.options[st.choices[i]] && d.options[st.choices[i]].correct; }).length;
      h += "<div class='card'><h3 style='margin-top:0'>Debrief: " + best + " of " + sim.decisions.length + " best choices</h3>" + md(sim.debrief) +
        "<div class='row'><button id='resim'>Run it again</button><a class='btn primary' href='#/'>Back to the course</a></div></div>";
    }
    return h;
  }

  function sourcesView(day) {
    if (!day.sources || !day.sources.length) return "<p class='muted'>No sources listed.</p>";
    return "<div class='card'><ul class='sources'>" + day.sources.map(function (s) {
      return "<li>" + (s.id ? "<strong>[" + esc(s.id) + "]</strong> " : "") + inline(s.text) + "</li>";
    }).join("") + "</ul></div>";
  }

  function notesView(day) {
    return "<p class='muted'>Private notes for this day. Saved on this device, and synced to your other devices if sync is on.</p><textarea id='notes'>" + esc(state.notes[day.id] || "") + "</textarea><p class='muted' id='notes-status'></p>";
  }

  function wireDay(day, tab) {
    wireQuestions(function () { viewDay(day.id, tab); });
    app.querySelectorAll("[data-lesson]").forEach(function (cb) {
      cb.addEventListener("change", function () {
        if (cb.checked) state.lessons[cb.dataset.lesson] = new Date().toISOString(); else delete state.lessons[cb.dataset.lesson];
        touch("lessons/" + cb.dataset.lesson);
        save(); viewDay(day.id, "learn");
      });
    });
    app.querySelectorAll("[data-leader]").forEach(function (b) {
      b.addEventListener("click", function () { state.leader[b.dataset.leader] = b.dataset.val; touch("leader/" + b.dataset.leader); save(); viewDay(day.id, "leader"); });
    });
    app.querySelectorAll("[data-q]").forEach(function (b) {
      b.addEventListener("click", function () {
        var st = state.quiz[day.id] = state.quiz[day.id] || { attempts: 0, best: 0, completed: false, missed: [] };
        st.current = st.current || {};
        touch("quiz/" + day.id);
        st.current[b.dataset.q] = Number(b.dataset.o);
        if (Object.keys(st.current).length === day.quiz.length) {
          var right = day.quiz.filter(function (q) { return q.options[st.current[q.id]].correct; });
          var score = Math.round(100 * right.length / day.quiz.length);
          st.attempts++; st.last = score; st.best = Math.max(st.best || 0, score); st.completed = true;
          st.missed = day.quiz.filter(function (q) { return !q.options[st.current[q.id]].correct; }).map(function (q) { return q.id; });
        }
        save(); var y = window.scrollY; viewDay(day.id, "quiz"); window.scrollTo(0, y);
      });
    });
    var rt = document.getElementById("retake");
    if (rt) rt.addEventListener("click", function () { state.quiz[day.id].current = {}; touch("quiz/" + day.id); save(); viewDay(day.id, "quiz"); window.scrollTo(0, 0); });
    app.querySelectorAll("[data-d]").forEach(function (b) {
      b.addEventListener("click", function () {
        var st = state.sims[day.id] = state.sims[day.id] || { choices: [], done: false };
        st.choices[Number(b.dataset.d)] = Number(b.dataset.o);
        touch("sims/" + day.id);
        if (st.choices.length === day.simulation.decisions.length) st.done = true;
        save(); var y = window.scrollY; viewDay(day.id, "sim"); window.scrollTo(0, y);
      });
    });
    var rs = document.getElementById("resim");
    if (rs) rs.addEventListener("click", function () { state.sims[day.id].choices = []; touch("sims/" + day.id); save(); viewDay(day.id, "sim"); window.scrollTo(0, 0); });
    var nt = document.getElementById("notes");
    if (nt) nt.addEventListener("input", function () { state.notes[day.id] = nt.value; touch("notes/" + day.id); save(); document.getElementById("notes-status").textContent = "Saved."; });
  }

  function viewReview() {
    var h = "<h1>Review</h1><p class='muted'>Questions you missed on your latest attempt and leader questions you marked as needing work.</p>";
    var any = false;
    COURSE.days.concat(modules).forEach(function (day) {
      var st = state.quiz[day.id], missed = (st && st.missed) || [];
      var lq = leaderItems(day).map(function (it, k) { return { it: it, k: k }; }).filter(function (x) { return state.leader[day.id + ":" + x.k] === "review"; });
      if (!missed.length && !lq.length) return;
      any = true;
      h += "<h2>" + (day.private ? "Private module" : "Day " + esc(day.id)) + ": " + esc(day.title) + "</h2>";
      missed.forEach(function (qid) {
        var q = (day.quiz || []).filter(function (x) { return x.id === qid; })[0]; if (!q) return;
        var right = q.options.filter(function (o) { return o.correct; })[0];
        h += "<div class='card'><p><strong>" + inline(q.question) + "</strong></p><details><summary class='muted' style='cursor:pointer'>Show the answer</summary><div class='explain'><strong>" + inline(right.text) + "</strong><br>" + inline(q.why) + "</div></details></div>";
      });
      lq.forEach(function (x) {
        h += "<div class='card'><span class='pill warn'>Leader question</span><p><strong>" + inline(x.it.q) + "</strong></p><details><summary class='muted' style='cursor:pointer'>What good looks like</summary><div class='explain'>" + inline(x.it.good) + "</div></details></div>";
      });
    });
    if (!any) h += "<div class='card'>Nothing to review yet. Missed questions and leader questions you mark as needing work will collect here.</div>";
    h += "<h2>All leader questions</h2><p class='muted'>A drill list for interviews: " + COURSE.days.reduce(function (n, d) { return n + leaderItems(d).length; }, 0) + " questions across the course.</p>";
    COURSE.days.forEach(function (day) {
      h += "<details class='lesson'><summary><span>Day " + esc(day.id) + "</span></summary><div class='body'>" +
        leaderItems(day).map(function (it, k) { return "<p><strong>" + (k + 1) + ". " + inline(it.q) + "</strong><br><span class='muted'>" + inline(it.good) + "</span></p>"; }).join("") + "</div></details>";
    });
    app.innerHTML = h;
  }

  function viewSettings() {
    var h = "<h1>Settings</h1>" + Sync.card();
    h += "<div class='card'><h3 style='margin-top:0'>Back up or move your progress</h3><p class='muted'>Progress lives in this browser on this device. Export a backup file to keep it safe or move it to another device.</p>" +
      "<div class='row'><button id='export' class='primary'>Export progress</button><label class='btn'>Import progress<input type='file' id='import' accept='application/json,.json' hidden></label></div></div>";
    h += "<div class='card'><h3 style='margin-top:0'>Your Claude link</h3><p class='muted'>Optional. Paste the link to the Claude project or chat where you work through the course. Ask Claude now opens it (instead of a new chat), and the home page shows it. Saved on this device and synced to your other devices if sync is on.</p>" +
      "<input type='url' id='coach' placeholder='https://' value='" + esc(state.coachLink || "") + "'><div class='row' style='margin-top:8px'><button id='coach-save'>Save link</button></div></div>";
    h += "<div class='card'><h3 style='margin-top:0'>Your links</h3><p class='muted'>Optional buttons at the top of the home page, such as your own planning pages. One per line, as Name | https://link. Up to six. Saved on this device and synced if sync is on; never part of the public course.</p>" +
      "<textarea id='mylinks' rows='4' placeholder='Prep Hub | https://...'>" + esc(cleanLinks(state.myLinks).map(function (l) { return l.t + " | " + l.u; }).join("\n")) + "</textarea><div class='row' style='margin-top:8px'><button id='links-save'>Save links</button></div></div>";
    h += "<div class='card'><h3 style='margin-top:0'>Private modules</h3><p class='muted'>Load an optional practice module file (.json). It stays on this device and is never uploaded.</p>" +
      "<label class='btn'>Load a module<input type='file' id='module' accept='application/json,.json' hidden></label>" +
      (modules.length ? "<ul>" + modules.map(function (m, i) { return "<li>" + esc(m.title) + " <button data-rm='" + i + "'>Remove</button></li>"; }).join("") + "</ul>" : "") + "</div>";
    if (/^https?:$/.test(location.protocol)) h += "<div class='card'><h3 style='margin-top:0'>Download the course</h3><p class='muted'>This site already works offline once loaded, and you can install it from your browser menu (Add to Home Screen or Install app). You can also download the whole course as a single file that opens in any browser with no internet connection.</p><a class='btn' href='deposit-pm-101-offline.html' download>Download single-file copy</a></div>";
    h += "<div class='card'><h3 style='margin-top:0'>Start over</h3><p class='muted'>Clears all progress, scores and notes on this device, and on your other devices if sync is on. Your questions and answers are kept.</p><button id='reset'>Reset progress</button></div>";
    h += "<p class='muted'>Course version " + esc(COURSE.version) + " · content dated " + esc(COURSE.asOf || "") + ". Sources are cited on every day; check time-sensitive rules before relying on them.</p>";
    app.innerHTML = h;
    Sync.wire();
    document.getElementById("export").addEventListener("click", function () {
      var blob = new Blob([JSON.stringify(state, null, 1)], { type: "application/json" });
      var a = document.createElement("a"); a.href = URL.createObjectURL(blob);
      a.download = "deposit-pm-101-progress-" + new Date().toISOString().slice(0, 10) + ".json"; document.body.appendChild(a); a.click(); a.remove();
    });
    document.getElementById("import").addEventListener("change", function (e) {
      readJson(e.target.files[0], function (obj) {
        if (!obj || obj.v !== 1 || typeof obj.lessons !== "object") return alertBox("That file is not a progress backup from this app.");
        state = window.mergeProgress ? Object.assign(blank(), window.mergeProgress(state, obj)) : Object.assign(blank(), obj); save(); alertBox("Progress imported and merged."); viewSettings();
      });
    });
    document.getElementById("coach-save").addEventListener("click", function () {
      var v = document.getElementById("coach").value.trim();
      if (v && !/^https:\/\//.test(v)) return alertBox("Use a link that starts with https://");
      state.coachLink = v; touch("coachLink"); save(); alertBox("Saved.");
    });
    document.getElementById("links-save").addEventListener("click", function () {
      var raw = document.getElementById("mylinks").value.split("\n").map(function (x) { return x.trim(); }).filter(Boolean);
      var list = raw.map(function (x) { var i = x.lastIndexOf("|"); return i < 0 ? { t: "Link", u: x } : { t: x.slice(0, i).trim(), u: x.slice(i + 1).trim() }; });
      var ok = cleanLinks(list);
      if (ok.length !== list.length) return alertBox("Each line needs a name, a | and a link that starts with https://");
      state.myLinks = ok; touch("myLinks"); save(); alertBox("Saved.");
    });
    document.getElementById("module").addEventListener("change", function (e) {
      readJson(e.target.files[0], function (obj) {
        var list = Array.isArray(obj) ? obj : (obj && obj.modules) ? obj.modules : [obj];
        var ok = list.filter(function (m) { return m && m.id && m.title && (m.lessons || m.extra); });
        if (!ok.length) return alertBox("That file is not a course module.");
        ok.forEach(function (m) { m.private = true; modules = modules.filter(function (x) { return x.id !== m.id; }); modules.push(m); });
        localStorage.setItem(MODULE_KEY, JSON.stringify(modules)); alertBox("Module loaded."); viewSettings();
      });
    });
    app.querySelectorAll("[data-rm]").forEach(function (b) {
      b.addEventListener("click", function () { modules.splice(Number(b.dataset.rm), 1); localStorage.setItem(MODULE_KEY, JSON.stringify(modules)); viewSettings(); });
    });
    document.getElementById("reset").addEventListener("click", function () {
      if (document.getElementById("reset").dataset.armed) { var keepQ = state.questions || {}, keepStamps = {}; Object.keys(state.stamps || {}).forEach(function (k) { if (k.indexOf("questions/") === 0) keepStamps[k] = state.stamps[k]; }); state = blank(); state.resetAt = Date.now(); state.questions = keepQ; state.stamps = keepStamps; save(); alertBox("Progress cleared" + (Sync.code() ? " on every synced device." : ".")); viewSettings(); }
      else { document.getElementById("reset").dataset.armed = "1"; document.getElementById("reset").textContent = "Press again to confirm"; }
    });
  }

  function readJson(file, cb) {
    if (!file) return;
    var r = new FileReader();
    r.onload = function () { try { cb(JSON.parse(r.result)); } catch (e) { alertBox("Could not read that file."); } };
    r.readAsText(file);
  }
  function alertBox(msg) {
    var n = document.createElement("div"); n.className = "notice"; n.setAttribute("role", "status"); n.textContent = msg;
    n.style.cssText = "position:fixed;left:50%;bottom:20px;transform:translateX(-50%);z-index:9;max-width:90%";
    document.body.appendChild(n); setTimeout(function () { n.remove(); }, 2600);
  }


  // ---------- sync across devices (optional) ----------
  var Sync = (function () {
    var KEY = "dpm101.sync.v1";
    var cfg = (function () { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } })();
    var timer = null, busy = false, lastError = "";
    var hosted = /^https?:$/.test(location.protocol);
    function persist() { localStorage.setItem(KEY, JSON.stringify(cfg)); }
    function code() { return cfg.code || ""; }
    function fmt(t) { return t ? new Date(t).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : "never"; }
    function changed() {
      if (!cfg.code) return;
      cfg.pending = true; persist();
      clearTimeout(timer); timer = setTimeout(function () { run(); }, 15000);
    }
    function api(method, path, body) {
      return fetch("api/sync/" + path, { method: method, headers: body ? { "content-type": "application/json" } : {}, body: body ? JSON.stringify(body) : undefined, keepalive: method === "PUT" })
        .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.error || "Sync failed."); return j; }); });
    }
    function visible(st) { // what the learner can see; timestamps alone never count as a change
      var c = Object.assign({}, st); delete c.lastVisit; delete c.stamps; delete c.started; return JSON.stringify(c);
    }
    function apply(remote) {
      var before = visible(state);
      state = Object.assign(blank(), window.mergeProgress(state, remote || {}));
      save(true);
      return before !== visible(state);
    }
    function run(force) {
      if (!cfg.code || busy || !hosted || !navigator.onLine) { refreshStatus(); return Promise.resolve(); }
      busy = true; refreshStatus("Syncing…");
      return api("GET", cfg.code).then(function (res) {
        var changedLocal = apply(res.state);
        var needPush = cfg.pending || force || JSON.stringify(state) !== JSON.stringify(window.mergeProgress(res.state || {}, {}));
        var p = needPush ? api("PUT", cfg.code, { state: state }).then(function (r2) { apply(r2.state); }) : Promise.resolve();
        return p.then(function () {
          cfg.pending = false; cfg.lastSync = Date.now(); lastError = ""; persist();
          if (changedLocal && !/\/(quiz|sim)$/.test(location.hash) && !(document.activeElement && /TEXTAREA|INPUT/.test(document.activeElement.tagName))) route(true);
        });
      }).catch(function (e) { lastError = e.message || "Sync failed."; })
        .then(function () { busy = false; refreshStatus(); });
    }
    function status() {
      if (!cfg.code) return "";
      if (!hosted) return "Sync works on the hosted site, not the single-file copy.";
      if (lastError) return "Not synced: " + lastError;
      if (!navigator.onLine) return "Offline. Changes will sync when you reconnect.";
      return (cfg.pending ? "Changes waiting to sync. " : "") + "Last synced " + fmt(cfg.lastSync) + ".";
    }
    function refreshStatus(msg) { var el = document.getElementById("sync-status"); if (el) el.textContent = msg || status(); }
    function card() {
      if (!hosted) return "<div class='card'><h3 style='margin-top:0'>Sync across devices</h3><p class='muted'>Sync is available on the hosted site. This single-file copy saves progress on this device only.</p></div>";
      var h = "<div class='card'><h3 style='margin-top:0'>Sync across devices</h3>";
      if (cfg.code) {
        h += "<p>Your sync code: <strong style='font-size:20px;letter-spacing:.06em'>" + esc(cfg.code) + "</strong></p>" +
          "<p class='muted'>Enter this code on your other devices to share progress, scores and notes. Keep it private: anyone with the code can see and change your progress. Private modules stay on each device.</p>" +
          "<p class='muted' id='sync-status'>" + esc(status()) + "</p>" +
          "<div class='row'><button id='sync-now' class='primary'>Sync now</button><button id='sync-copy'>Copy code</button><button id='sync-off'>Turn off on this device</button></div>" +
          "</div><div class='card'><h3 style='margin-top:0'>Connect Claude to your course</h3>" +
          "<p class='muted'>Lets Claude, on your own Claude plan, read the lessons, answer the questions you save here, and write the answers back into the right lesson. Add it once and it works in Claude on your phone, tablet and computer.</p>" +
          "<ol><li>In Claude, open Settings, then Connectors (or Customize, then Connectors), and choose Add custom connector.</li><li>Name it Deposit PM 101 and paste this address. Leave sign-in off.</li><li>In a chat, say \"answer my course questions\".</li></ol>" +
          "<p><code id='mcp-url' style='word-break:break-all'>" + esc(location.origin + "/mcp/" + cfg.code) + "</code></p>" +
          "<div class='row'><button id='mcp-copy'>Copy connector address</button></div><p class='muted'>The address contains your sync code, so keep it private.</p>";
      } else {
        h += "<p class='muted'>Use one private code to keep your progress in step on your iPhone, iPad and computer. No account needed. Works offline and catches up when you reconnect.</p>" +
          "<div class='row'><button id='sync-new' class='primary'>Create a sync code</button></div>" +
          "<p style='margin:14px 0 6px'><strong>Already have a code?</strong> Enter it here:</p>" +
          "<div class='row'><input type='text' id='sync-code' placeholder='XXXX-XXXX-XXXX' autocomplete='off' autocapitalize='characters' spellcheck='false' style='max-width:220px'><button id='sync-join'>Connect</button></div>" +
          "<p class='muted' id='sync-status'></p>";
      }
      return h + "</div>";
    }
    function wire() {
      function on(id, fn) { var el = document.getElementById(id); if (el) el.addEventListener("click", function () { fn(el); }); }
      on("sync-new", function (b) {
        b.disabled = true; refreshStatus("Creating your code…");
        fetch("api/sync/new", { method: "POST" }).then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.error || "Could not create a code."); return j; }); })
          .then(function (j) { cfg = { code: j.code, pending: true }; persist(); return run(true); })
          .then(function () { viewSettings(); })
          .catch(function (e) { b.disabled = false; refreshStatus(e.message); });
      });
      on("sync-join", function () {
        var raw = document.getElementById("sync-code").value.toUpperCase().replace(/[^A-Z0-9]/g, "");
        if (raw.length !== 12) return refreshStatus("Codes have 12 letters and numbers, like ABCD-EFGH-JKLM.");
        var c = raw.slice(0, 4) + "-" + raw.slice(4, 8) + "-" + raw.slice(8);
        refreshStatus("Connecting…");
        api("GET", c).then(function () { cfg = { code: c, pending: true }; persist(); return run(true); })
          .then(function () { alertBox("Connected. Progress from both devices is merged."); viewSettings(); })
          .catch(function (e) { refreshStatus(e.message); });
      });
      on("sync-now", function () { run(true).then(function () { refreshStatus(); }); });
      on("mcp-copy", function () {
        var u = location.origin + "/mcp/" + cfg.code;
        (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(function () { alertBox("Connector address copied."); }, function () { alertBox(u); });
      });
      on("sync-copy", function () {
        (navigator.clipboard ? navigator.clipboard.writeText(cfg.code) : Promise.reject()).then(function () { alertBox("Code copied."); }, function () { alertBox(cfg.code); });
      });
      on("sync-off", function (b) {
        if (!b.dataset.armed) { b.dataset.armed = "1"; b.textContent = "Press again to turn off"; return; }
        cfg = {}; persist(); viewSettings();
      });
    }
    window.addEventListener("online", function () { run(); });
    // while the app is open, check for new answers and other devices' changes every minute
    setInterval(function () { if (cfg.code && document.visibilityState === "visible") run(); }, 60000);
    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "hidden" && cfg.pending) run();
      if (document.visibilityState === "visible") run();
    });
    return { changed: changed, run: run, card: card, wire: wire, code: code };
  })();

  // ---------- router ----------
  function keepView(render) { // re-render without collapsing open sections or moving the page
    var keyOf = function (d, i) { return d.getAttribute("data-askkey") || ("i" + i); };
    var open = {}, y = window.scrollY;
    app.querySelectorAll("details").forEach(function (d, i) { open[keyOf(d, i)] = d.open; });
    render();
    app.querySelectorAll("details").forEach(function (d, i) { var k = keyOf(d, i); if (k in open) d.open = open[k]; });
    window.scrollTo(0, y);
  }
  function route(fromSync) {
    if (fromSync === true && !route.inner) { route.inner = true; try { keepView(function () { route("sync"); }); } finally { route.inner = false; } return; }
    var hash = location.hash.replace(/^#\/?/, "");
    var parts = hash.split("/");
    setNav(parts[0]);
    if (parts[0] === "day") viewDay(decodeURIComponent(parts[1] || ""), parts[2]);
    else if (parts[0] === "review") viewReview();
    else if (parts[0] === "questions") viewQuestions(parts[1]);
    else if (parts[0] === "settings") viewSettings();
    else if (parts[0] === "links" && parts[1]) {
      try {
        var b = parts.slice(1).join("/").replace(/-/g, "+").replace(/_/g, "/");
        var got = cleanLinks(JSON.parse(decodeURIComponent(escape(atob(b)))));
        if (got.length) { state.myLinks = got; touch("myLinks"); save(); }
      } catch (e) { }
      history.replaceState(null, "", location.pathname + "#/"); viewHome();
    }
    else viewHome();
    if (!fromSync && !/\/(quiz|sim)$/.test(hash)) window.scrollTo(0, 0);
  }
  window.addEventListener("hashchange", function () { route(); });
  route();
  save(true);
  Sync.run();

  // ---------- offline ----------
  var os = document.getElementById("offline-status");
  function net() { os.textContent = navigator.onLine ? "" : "Offline: everything still works."; }
  window.addEventListener("online", net); window.addEventListener("offline", net); net();
  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
    var hadController = !!navigator.serviceWorker.controller, reloaded = false;
    navigator.serviceWorker.addEventListener("controllerchange", function () {
      if (hadController && !reloaded) { reloaded = true; location.reload(); } // pick up a new course version right away
    });
    navigator.serviceWorker.register("sw.js").then(function (r) { r.update(); }).catch(function () {});
  }
})();
