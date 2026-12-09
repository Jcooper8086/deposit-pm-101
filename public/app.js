/* Deposit Product Management 101: offline course app. No external dependencies. */
(function () {
  "use strict";

  var COURSE = window.COURSE_DATA;
  var STORE_KEY = "dpm101.progress.v1";
  var MODULE_KEY = "dpm101.modules.v1";
  var app = document.getElementById("app");

  // ---------- storage ----------
  function blank() {
    return { v: 1, started: new Date().toISOString(), lastVisit: null, lessons: {}, quiz: {}, sims: {}, leader: {}, notes: {}, coachLink: "" };
  }
  function load() {
    try { var s = JSON.parse(localStorage.getItem(STORE_KEY)); if (s && s.v === 1) return Object.assign(blank(), s); } catch (e) {}
    return blank();
  }
  var state = load();
  function save() {
    state.lastVisit = new Date().toISOString();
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

  function viewHome() {
    var ov = overall(), qa = quizAvg();
    var next = COURSE.days.filter(function (d) { return dayProgress(d).pct < 100; })[0];
    var h = "<h1>" + esc(COURSE.title) + "</h1><p class='muted'>" + esc(COURSE.subtitle) +
      ". Each day has lessons, questions a deposit leader must answer, a knowledge check and a simulation. Plan on 3 to 4 hours a day.</p>";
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
    if (state.coachLink) h += "<div class='card'>Your coaching thread: <a href='" + esc(state.coachLink) + "' target='_blank' rel='noopener'>open</a></div>";
    app.innerHTML = h;
    var iok = document.getElementById("ios-ok");
    if (iok) iok.addEventListener("click", function () { state.iosHintDismissed = true; save(); viewHome(); });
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
      h += "<details class='lesson'" + (i === firstUnread(day) ? " open" : "") + "><summary><span>" + esc(l.title) + "</span><span class='pill " + (done ? "ok" : "") + "'>" + (done ? "Done" : "To read") + "</span></summary>" +
        "<div class='body'>" + md(l.body) + "<label class='check'><input type='checkbox' data-lesson='" + esc(key) + "'" + (done ? " checked" : "") + "> I've read and understood this lesson</label></div></details>";
    });
    (day.extra || []).forEach(function (x) { h += "<details class='lesson'><summary><span>" + esc(x.title) + "</span></summary><div class='body'>" + md(x.body) + "</div></details>"; });
    if (day.quiz && day.quiz.length) h += "<div class='row' style='margin-top:16px'><a class='btn primary' href='#/day/" + esc(day.id) + "/leader'>Next: leader questions</a></div>";
    return h;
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
    return "<p class='muted'>Private notes for this day, saved on this device.</p><textarea id='notes'>" + esc(state.notes[day.id] || "") + "</textarea><p class='muted' id='notes-status'></p>";
  }

  function wireDay(day, tab) {
    app.querySelectorAll("[data-lesson]").forEach(function (cb) {
      cb.addEventListener("change", function () {
        if (cb.checked) state.lessons[cb.dataset.lesson] = new Date().toISOString(); else delete state.lessons[cb.dataset.lesson];
        save(); viewDay(day.id, "learn");
      });
    });
    app.querySelectorAll("[data-leader]").forEach(function (b) {
      b.addEventListener("click", function () { state.leader[b.dataset.leader] = b.dataset.val; save(); viewDay(day.id, "leader"); });
    });
    app.querySelectorAll("[data-q]").forEach(function (b) {
      b.addEventListener("click", function () {
        var st = state.quiz[day.id] = state.quiz[day.id] || { attempts: 0, best: 0, completed: false, missed: [] };
        st.current = st.current || {};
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
    if (rt) rt.addEventListener("click", function () { state.quiz[day.id].current = {}; save(); viewDay(day.id, "quiz"); window.scrollTo(0, 0); });
    app.querySelectorAll("[data-d]").forEach(function (b) {
      b.addEventListener("click", function () {
        var st = state.sims[day.id] = state.sims[day.id] || { choices: [], done: false };
        st.choices[Number(b.dataset.d)] = Number(b.dataset.o);
        if (st.choices.length === day.simulation.decisions.length) st.done = true;
        save(); var y = window.scrollY; viewDay(day.id, "sim"); window.scrollTo(0, y);
      });
    });
    var rs = document.getElementById("resim");
    if (rs) rs.addEventListener("click", function () { state.sims[day.id].choices = []; save(); viewDay(day.id, "sim"); window.scrollTo(0, 0); });
    var nt = document.getElementById("notes");
    if (nt) nt.addEventListener("input", function () { state.notes[day.id] = nt.value; save(); document.getElementById("notes-status").textContent = "Saved."; });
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
    var h = "<h1>Settings</h1>";
    h += "<div class='card'><h3 style='margin-top:0'>Back up or move your progress</h3><p class='muted'>Progress lives in this browser on this device. Export a backup file to keep it safe or move it to another device.</p>" +
      "<div class='row'><button id='export' class='primary'>Export progress</button><label class='btn'>Import progress<input type='file' id='import' accept='application/json,.json' hidden></label></div></div>";
    h += "<div class='card'><h3 style='margin-top:0'>Coaching thread link</h3><p class='muted'>Optional. Paste a link (for example to the conversation where you work through the course) to show it on the home page. Saved on this device only.</p>" +
      "<input type='url' id='coach' placeholder='https://' value='" + esc(state.coachLink || "") + "'><div class='row' style='margin-top:8px'><button id='coach-save'>Save link</button></div></div>";
    h += "<div class='card'><h3 style='margin-top:0'>Private modules</h3><p class='muted'>Load an optional practice module file (.json). It stays on this device and is never uploaded.</p>" +
      "<label class='btn'>Load a module<input type='file' id='module' accept='application/json,.json' hidden></label>" +
      (modules.length ? "<ul>" + modules.map(function (m, i) { return "<li>" + esc(m.title) + " <button data-rm='" + i + "'>Remove</button></li>"; }).join("") + "</ul>" : "") + "</div>";
    if (/^https?:$/.test(location.protocol)) h += "<div class='card'><h3 style='margin-top:0'>Download the course</h3><p class='muted'>This site already works offline once loaded, and you can install it from your browser menu (Add to Home Screen or Install app). You can also download the whole course as a single file that opens in any browser with no internet connection.</p><a class='btn' href='deposit-pm-101-offline.html' download>Download single-file copy</a></div>";
    h += "<div class='card'><h3 style='margin-top:0'>Start over</h3><p class='muted'>Clears all progress, scores and notes on this device.</p><button id='reset'>Reset progress</button></div>";
    h += "<p class='muted'>Course version " + esc(COURSE.version) + " · content dated " + esc(COURSE.asOf || "") + ". Sources are cited on every day; check time-sensitive rules before relying on them.</p>";
    app.innerHTML = h;
    document.getElementById("export").addEventListener("click", function () {
      var blob = new Blob([JSON.stringify(state, null, 1)], { type: "application/json" });
      var a = document.createElement("a"); a.href = URL.createObjectURL(blob);
      a.download = "deposit-pm-101-progress-" + new Date().toISOString().slice(0, 10) + ".json"; document.body.appendChild(a); a.click(); a.remove();
    });
    document.getElementById("import").addEventListener("change", function (e) {
      readJson(e.target.files[0], function (obj) {
        if (!obj || obj.v !== 1 || typeof obj.lessons !== "object") return alertBox("That file is not a progress backup from this app.");
        state = Object.assign(blank(), obj); save(); alertBox("Progress imported."); viewSettings();
      });
    });
    document.getElementById("coach-save").addEventListener("click", function () {
      var v = document.getElementById("coach").value.trim();
      if (v && !/^https:\/\//.test(v)) return alertBox("Use a link that starts with https://");
      state.coachLink = v; save(); alertBox("Saved.");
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
      if (document.getElementById("reset").dataset.armed) { state = blank(); save(); alertBox("Progress cleared."); viewSettings(); }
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

  // ---------- router ----------
  function route() {
    var hash = location.hash.replace(/^#\/?/, "");
    var parts = hash.split("/");
    setNav(parts[0]);
    if (parts[0] === "day") viewDay(decodeURIComponent(parts[1] || ""), parts[2]);
    else if (parts[0] === "review") viewReview();
    else if (parts[0] === "settings") viewSettings();
    else viewHome();
    if (!/\/(quiz|sim)$/.test(hash)) window.scrollTo(0, 0);
  }
  window.addEventListener("hashchange", route);
  route();
  save();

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
