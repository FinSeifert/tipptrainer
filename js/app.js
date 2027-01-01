/* App: views, training loop, results, statistics and settings. */
(function (TT) {
  "use strict";

  const $ = (sel) => document.querySelector(sel);
  const { LESSONS } = TT.lessons;
  const PASS_ERROR_RATE = 0.05;
  const MIN_SAVE_CHARS = 10;
  const MIN_SAVE_MS = 10000;

  // ---------- formatting ----------

  const fmt = (n, digits = 0) =>
    n.toLocaleString("de-DE", { minimumFractionDigits: digits, maximumFractionDigits: digits });
  const pct = (r) => fmt(r * 100, 1) + " %";
  function mmss(ms) {
    const s = Math.max(0, Math.round(ms / 1000));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" })[c]);
  }
  const keyLabel = (c) => (c === " " ? "␣" : c === "ß" ? "ß" : c.toUpperCase());

  // ---------- state ----------

  let data = TT.storage.load();
  let view = "lessons";
  let session = null;
  let lastSpec = null;

  const kbTrain = TT.keyboard.create($("#kb-train"), { guide: true });
  const kbHeat = TT.keyboard.create($("#kb-heat"));
  const textInner = $("#text-inner");

  function save() {
    TT.storage.save(data);
  }

  function specKey(spec) {
    return spec.type === "lesson" ? "l" + spec.id : spec.type;
  }
  function lessonById(id) {
    return LESSONS.find((l) => l.id === id);
  }

  // ---------- views ----------

  function showView(name) {
    if (view === "training" && name !== "training" && session) discardSession();
    document.querySelectorAll(".view").forEach((v) => (v.hidden = v.id !== "view-" + name));
    document.querySelectorAll("[data-nav]").forEach((b) => {
      const active = b.dataset.nav === name || (name !== "stats" && name !== "settings" && b.dataset.nav === "lessons");
      b.classList.toggle("active", active);
    });
    view = name;
    if (name === "lessons") renderLessons();
    if (name === "stats") renderStats();
    if (name === "settings") renderSettings();
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    window.scrollTo(0, 0);
  }

  document.querySelectorAll("[data-nav]").forEach((b) => b.addEventListener("click", () => showView(b.dataset.nav)));

  function applySettings() {
    $("#kb-train").hidden = !data.settings.showKeyboard;
    $("#finger-hint").hidden = !data.settings.showKeyboard;
    $("#kb-train").classList.toggle("no-finger-colors", !data.settings.fingerColors);
  }

  // ---------- lesson overview ----------

  function recommendedLesson() {
    return LESSONS.find((l) => !(data.lessons["l" + l.id] || {}).passed) || null;
  }

  function weakChars() {
    return Object.entries(data.keyStats)
      .filter(([c, s]) => c !== " " && s.n >= 20 && s.e / s.n > 0.02)
      .sort((a, b) => b[1].e / b[1].n - a[1].e / a[1].n)
      .slice(0, 6)
      .map(([c]) => c);
  }

  function card({ num, title, chips, meta, cls, onClick, disabled }) {
    const b = document.createElement("button");
    b.className = "card " + (cls || "");
    b.disabled = !!disabled;
    b.innerHTML = `
      <div class="card-top">
        ${num != null ? `<span class="num">${num}</span>` : ""}
        <span class="card-title">${esc(title)}</span>
        ${cls && cls.includes("passed") ? `<span class="check" title="Bestanden">✓</span>` : ""}
      </div>
      ${chips ? `<div class="chips">${chips.map((c) => `<kbd>${esc(c)}</kbd>`).join("")}</div>` : ""}
      <div class="card-meta">${meta}</div>`;
    b.addEventListener("click", onClick);
    return b;
  }

  function recordMeta(rec) {
    if (!rec) return "Noch nicht geübt";
    return `Bestwert ${fmt(rec.best)} A/min · ${pct(rec.bestErr)} Fehler`;
  }

  function renderLessons() {
    const rec = recommendedLesson();
    const heroBtn = $("#hero-start");
    const anyPractice = data.sessions.length > 0;
    if (rec) {
      heroBtn.textContent = anyPractice ? `Weiter mit Lektion ${rec.id}: ${rec.title}` : "Mit Lektion 1 starten";
      heroBtn.onclick = () => startTraining({ type: "lesson", id: rec.id });
    } else {
      heroBtn.textContent = "Freien Text üben";
      heroBtn.onclick = () => startTraining({ type: "text" });
    }

    const grid = $("#lesson-grid");
    grid.textContent = "";
    for (const l of LESSONS) {
      const r = data.lessons["l" + l.id];
      let cls = "lesson";
      if (r && r.passed) cls += " passed";
      if (rec && rec.id === l.id) cls += " recommended";
      grid.appendChild(card({
        num: l.id,
        title: l.title,
        chips: l.display || [...l.keys].map(keyLabel),
        meta: recordMeta(r),
        cls,
        onClick: () => startTraining({ type: "lesson", id: l.id }),
      }));
    }

    const extra = $("#extra-grid");
    extra.textContent = "";
    const weak = weakChars();
    extra.appendChild(card({
      title: "Schwachstellen",
      chips: weak.length ? weak.map(keyLabel) : null,
      meta: weak.length
        ? "Übt gezielt die Tasten, bei denen du dich am häufigsten vertippst."
        : "Verfügbar, sobald genug Übungen gespeichert sind.",
      disabled: !weak.length,
      onClick: () => startTraining({ type: "weak" }),
    }));
    extra.appendChild(card({
      title: "Freier Text",
      meta: "Ganze Sätze mit allen Zeichen. " + recordMeta(data.lessons.text),
      onClick: () => startTraining({ type: "text" }),
    }));
  }

  // ---------- training ----------

  function startTraining(spec) {
    let gen;
    let title;
    if (spec.type === "lesson") {
      const l = lessonById(spec.id);
      gen = TT.lessons.createGenerator({ type: "lesson", lesson: l });
      title = `Lektion ${l.id}: ${l.title}`;
    } else if (spec.type === "weak") {
      const chars = weakChars();
      if (!chars.length) return;
      gen = TT.lessons.createGenerator({ type: "weak", chars });
      title = "Schwachstellen: " + chars.map(keyLabel).join(" ");
    } else {
      gen = TT.lessons.createGenerator({ type: "text" });
      title = "Freier Text";
    }

    session = {
      spec,
      title,
      gen,
      text: "",
      spans: [],
      pos: 0,
      curSpan: null,
      scrollTop: -1,
      started: false,
      t0: 0,
      pausedTotal: 0,
      paused: false,
      pauseStart: 0,
      done: 0,
      errPos: 0,
      curErr: false,
      keyStats: {},
      duration: data.settings.duration * 1000,
      timer: null,
    };
    lastSpec = spec;

    textInner.textContent = "";
    textInner.style.transform = "";
    $("#train-title").textContent = title;
    $("#pause-overlay").hidden = true;
    $("#start-hint").hidden = false;
    applySettings();
    showView("training");
    fillText();
    updateCursor();
    updateLive();
  }

  function fillText() {
    const s = session;
    let added = "";
    while (s.text.length + added.length - s.pos < 300) {
      const t = s.gen();
      if (t) added += t + " ";
    }
    const frag = document.createDocumentFragment();
    for (const ch of added) {
      const sp = document.createElement("span");
      sp.className = ch === " " ? "c sp" : "c";
      sp.textContent = ch;
      frag.appendChild(sp);
      s.spans.push(sp);
    }
    s.text += added;
    textInner.appendChild(frag);
  }

  function updateCursor() {
    const s = session;
    const sp = s.spans[s.pos];
    if (s.curSpan) s.curSpan.classList.remove("cur", "wrong");
    sp.classList.add("cur");
    if (s.curErr) sp.classList.add("wrong");
    s.curSpan = sp;

    // Keep the current line at the top of the 3-line window.
    const top = sp.offsetTop;
    if (top !== s.scrollTop) {
      s.scrollTop = top;
      textInner.style.transform = `translateY(${-top}px)`;
    }

    const ch = s.text[s.pos];
    const info = kbTrain.highlight(ch);
    $("#finger-hint").textContent = fingerHint(ch, info);
  }

  function fingerHint(ch, info) {
    if (!info) return "";
    const name = ch === " " ? "Leertaste" : `„${ch}“`;
    let text = `${name} – ${info.fingerName}`;
    if (info.shiftCode) text += `, dazu Umschalttaste ${info.shiftCode === "ShiftLeft" ? "links" : "rechts"}`;
    return text;
  }

  function elapsed(s) {
    if (!s.started) return 0;
    const now = s.paused ? s.pauseStart : performance.now();
    return now - s.t0 - s.pausedTotal;
  }

  function begin() {
    const s = session;
    s.started = true;
    s.t0 = performance.now();
    s.timer = setInterval(tick, 200);
    $("#start-hint").hidden = true;
  }

  function tick() {
    const s = session;
    if (!s || s.paused) return;
    if (elapsed(s) >= s.duration) finish(true);
    else updateLive();
  }

  function updateLive() {
    const s = session;
    const ms = elapsed(s);
    $("#live-time").textContent = mmss(s.duration - ms);
    $("#live-cpm").textContent = ms > 2000 ? fmt(s.done / (ms / 60000)) : "–";
    $("#live-err").textContent = s.done ? pct(s.errPos / s.done) : "–";
  }

  function record(ch, isError) {
    const st = session.keyStats[ch] || (session.keyStats[ch] = { n: 0, e: 0 });
    st.n++;
    if (isError) st.e++;
  }

  function advance() {
    const s = session;
    const sp = s.spans[s.pos];
    sp.classList.add(s.curErr ? "fixed" : "done");
    record(s.text[s.pos], s.curErr);
    s.done++;
    if (s.curErr) s.errPos++;
    s.curErr = false;
    s.pos++;
    fillText();
    updateCursor();
  }

  function typeChar(ch, code) {
    const s = session;
    if (!s.started) begin();
    const expected = s.text[s.pos];
    if (ch === expected) {
      kbTrain.flash(code, true);
      advance();
    } else {
      kbTrain.flash(code, false);
      beep();
      s.curErr = true;
      s.curSpan.classList.add("wrong");
      if (!data.settings.stopOnError) advance();
    }
    updateLive();
  }

  function pause() {
    const s = session;
    if (!s || !s.started || s.paused) return;
    s.paused = true;
    s.pauseStart = performance.now();
    $("#pause-overlay").hidden = false;
  }

  function resume() {
    const s = session;
    if (!s || !s.paused) return;
    s.pausedTotal += performance.now() - s.pauseStart;
    s.paused = false;
    $("#pause-overlay").hidden = true;
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  }

  function discardSession() {
    if (!session) return;
    clearInterval(session.timer);
    session = null;
    kbTrain.clear();
  }

  document.addEventListener("keydown", (e) => {
    if (view !== "training" || !session) return;
    const s = session;

    if (e.key === "Escape") {
      e.preventDefault();
      if (!s.started) showView("lessons");
      else if (s.paused) resume();
      else pause();
      return;
    }
    if (s.paused) {
      // Let Tab/Enter/Space operate the overlay buttons; any other key resumes.
      if (["Tab", "Enter", " "].includes(e.key) && document.activeElement && document.activeElement.tagName === "BUTTON") return;
      if (e.key.length === 1) {
        e.preventDefault();
        resume();
      }
      return;
    }
    // Leave browser shortcuts alone (AltGr arrives as Ctrl+Alt and is allowed).
    if (e.metaKey || (e.ctrlKey && !e.altKey) || (e.altKey && !e.ctrlKey)) return;
    if (e.key.length !== 1) {
      if (e.key === "Tab" || e.key === "Backspace" || e.key === "Enter") e.preventDefault();
      return;
    }
    e.preventDefault();
    if (e.repeat) return;
    typeChar(e.key, e.code);
  });

  window.addEventListener("blur", pause);
  $("#train-pause").addEventListener("click", () => {
    if (!session) return;
    if (!session.started) showView("lessons");
    else pause();
  });
  $("#pause-resume").addEventListener("click", resume);
  $("#pause-finish").addEventListener("click", () => finish(false));
  $("#pause-discard").addEventListener("click", () => showView("lessons"));

  let audioCtx = null;
  function beep() {
    if (!data.settings.sound) return;
    try {
      audioCtx = audioCtx || new AudioContext();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "square";
      osc.frequency.value = 180;
      gain.gain.value = 0.04;
      osc.connect(gain).connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.07);
    } catch (err) {
      // Audio is optional.
    }
  }

  // ---------- result ----------

  function finish(completed) {
    const s = session;
    if (!s) return;
    const ms = elapsed(s);
    clearInterval(s.timer);
    session = null;
    kbTrain.clear();

    const minutes = ms / 60000;
    const result = {
      date: Date.now(),
      key: specKey(s.spec),
      title: s.title,
      ms: Math.round(ms),
      chars: s.done,
      errors: s.errPos,
      cpm: minutes > 0 ? Math.round(s.done / minutes) : 0,
      errRate: s.done ? s.errPos / s.done : 0,
      completed,
    };

    const flags = { saved: false, best: false, passed: false };
    if (s.done >= MIN_SAVE_CHARS && ms >= MIN_SAVE_MS) {
      flags.saved = true;
      for (const ch in s.keyStats) {
        const g = data.keyStats[ch] || (data.keyStats[ch] = { n: 0, e: 0 });
        g.n += s.keyStats[ch].n;
        g.e += s.keyStats[ch].e;
      }
      data.sessions.push(result);
      const rec = data.lessons[result.key] || (data.lessons[result.key] = { best: 0, bestErr: 0, passed: false, count: 0 });
      rec.count++;
      if (result.cpm > rec.best) {
        flags.best = rec.count > 1;
        rec.best = result.cpm;
        rec.bestErr = result.errRate;
      }
      if (completed && result.errRate <= PASS_ERROR_RATE) {
        flags.passed = !rec.passed;
        rec.passed = true;
      }
      save();
    }

    renderResult(result, s.keyStats, flags);
    showView("result");
  }

  function verdict(result, flags) {
    const parts = [];
    if (!flags.saved) return "Die Übung war zu kurz und wurde nicht gespeichert.";
    if (flags.best) parts.push("Neuer Bestwert!");
    if (result.errRate <= 0.02) parts.push("Sehr sauber getippt.");
    else if (result.errRate <= PASS_ERROR_RATE) parts.push("Gute Genauigkeit.");
    else parts.push("Noch recht viele Fehler – lieber etwas langsamer und dafür genauer.");
    if (flags.passed) parts.push("Lektion bestanden.");
    else if (!result.completed && result.key.startsWith("l")) parts.push("Zum Bestehen die Übung bis zum Ende tippen (höchstens 5 % Fehler).");
    return parts.join(" ");
  }

  function renderResult(result, keyStats, flags) {
    $("#res-title").textContent = result.title;
    $("#res-verdict").textContent = verdict(result, flags);
    $("#res-cpm").textContent = fmt(result.cpm);
    $("#res-err").textContent = pct(result.errRate);
    $("#res-time").textContent = mmss(result.ms);
    $("#res-chars").textContent = fmt(result.chars);

    const worst = Object.entries(keyStats)
      .filter(([, st]) => st.e > 0)
      .sort((a, b) => b[1].e - a[1].e)
      .slice(0, 6);
    $("#res-keys").innerHTML = worst.length
      ? `<span class="muted">Häufigste Fehler:</span> ` +
        worst.map(([c, st]) => `<span class="err-chip"><kbd>${esc(keyLabel(c))}</kbd> ${st.e}×</span>`).join("")
      : "";

    const next = lastSpec && lastSpec.type === "lesson" ? lessonById(lastSpec.id + 1) : null;
    $("#res-next").hidden = !next;
    $("#res-next").onclick = () => next && startTraining({ type: "lesson", id: next.id });
  }

  $("#res-again").addEventListener("click", () => lastSpec && startTraining(lastSpec));
  $("#res-back").addEventListener("click", () => showView("lessons"));

  // ---------- statistics ----------

  function renderStats() {
    const list = data.sessions;
    $("#stats-empty").hidden = list.length > 0;
    $("#stats-content").hidden = list.length === 0;
    if (!list.length) return;

    const recent = list.slice(-10);
    const avg = (arr, f) => arr.reduce((sum, x) => sum + f(x), 0) / arr.length;
    const totalMs = list.reduce((sum, s) => sum + s.ms, 0);
    const best = Math.max(...list.filter((s) => s.errRate <= PASS_ERROR_RATE).map((s) => s.cpm), 0);
    const hours = Math.floor(totalMs / 3600000);
    const mins = Math.round((totalMs % 3600000) / 60000);

    $("#stats-cards").innerHTML = [
      [fmt(list.length), "Übungen"],
      [hours ? `${hours} h ${mins} min` : mins ? `${mins} min` : "< 1 min", "Übungszeit"],
      [fmt(avg(recent, (s) => s.cpm)), "Ø A/min (letzte 10)"],
      [pct(avg(recent, (s) => s.errRate)), "Ø Fehler (letzte 10)"],
      [best ? fmt(best) : "–", "Bestwert A/min (≤ 5 % Fehler)"],
    ].map(([v, l]) => `<div class="stat"><span>${esc(v)}</span><small>${esc(l)}</small></div>`).join("");

    $("#stats-chart").innerHTML = chartSvg(list.slice(-40));
    kbHeat.heat(TT.keyboard.statsByCode(data.keyStats));

    $("#stats-table").innerHTML = list.slice(-25).reverse().map((s) => {
      const d = new Date(s.date);
      const date = d.toLocaleDateString("de-DE") + " " + d.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
      return `<tr><td>${esc(date)}</td><td>${esc(s.title)}${s.completed ? "" : ' <span class="muted">(abgebrochen)</span>'}</td>` +
        `<td>${mmss(s.ms)}</td><td>${fmt(s.cpm)}</td><td>${pct(s.errRate)}</td></tr>`;
    }).join("");
  }

  function chartSvg(list) {
    const W = 720, H = 200, L = 40, R = 12, T = 12, B = 24;
    const maxVal = Math.max(50, ...list.map((s) => s.cpm));
    const top = Math.ceil(maxVal / 50) * 50;
    const x = (i) => L + (list.length === 1 ? (W - L - R) / 2 : (i * (W - L - R)) / (list.length - 1));
    const y = (v) => T + (H - T - B) * (1 - v / top);
    let svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Anschläge pro Minute je Übung">`;
    for (let i = 0; i <= 4; i++) {
      const v = (top / 4) * i;
      svg += `<line class="grid" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/>`;
      svg += `<text class="axis" x="${L - 6}" y="${y(v) + 4}" text-anchor="end">${fmt(v)}</text>`;
    }
    svg += `<polyline class="line" points="${list.map((s, i) => `${x(i)},${y(s.cpm)}`).join(" ")}"/>`;
    list.forEach((s, i) => {
      const cls = s.errRate <= PASS_ERROR_RATE ? "pt" : "pt bad";
      const date = new Date(s.date).toLocaleDateString("de-DE");
      svg += `<circle class="${cls}" cx="${x(i)}" cy="${y(s.cpm)}" r="4"><title>${esc(`${date} · ${s.title}\n${s.cpm} A/min · ${pct(s.errRate)} Fehler`)}</title></circle>`;
    });
    svg += `<text class="axis" x="${L}" y="${H - 6}">ältere</text><text class="axis" x="${W - R}" y="${H - 6}" text-anchor="end">neueste Übung</text>`;
    return svg + "</svg>";
  }

  // ---------- settings ----------

  function renderSettings() {
    const st = data.settings;
    $("#set-duration").value = String(st.duration);
    $("#set-stop").checked = st.stopOnError;
    $("#set-keyboard").checked = st.showKeyboard;
    $("#set-fingers").checked = st.fingerColors;
    $("#set-sound").checked = st.sound;
  }

  function bindSetting(sel, prop, read) {
    $(sel).addEventListener("change", (e) => {
      data.settings[prop] = read(e.target);
      save();
      applySettings();
    });
  }
  bindSetting("#set-duration", "duration", (el) => Number(el.value));
  bindSetting("#set-stop", "stopOnError", (el) => el.checked);
  bindSetting("#set-keyboard", "showKeyboard", (el) => el.checked);
  bindSetting("#set-fingers", "fingerColors", (el) => el.checked);
  bindSetting("#set-sound", "sound", (el) => el.checked);

  $("#data-export").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `tipptrainer-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });

  $("#data-import").addEventListener("click", () => $("#data-import-file").click());
  $("#data-import-file").addEventListener("change", async (e) => {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    try {
      const raw = JSON.parse(await file.text());
      if (!raw || !Array.isArray(raw.sessions)) throw new Error("no sessions");
      if (!confirm("Die aktuellen Daten werden durch die Sicherung ersetzt. Fortfahren?")) return;
      data = TT.storage.normalize(raw);
      save();
      applySettings();
      renderSettings();
      alert("Sicherung geladen.");
    } catch (err) {
      alert("Die Datei ist keine gültige tipptrainer-Sicherung.");
    }
  });

  $("#data-reset").addEventListener("click", () => {
    if (!confirm("Alle Übungen, Bestwerte und Tastenstatistiken löschen? Die Einstellungen bleiben erhalten.")) return;
    const settings = data.settings;
    data = TT.storage.defaults();
    data.settings = settings;
    save();
  });

  // ---------- init ----------

  applySettings();
  showView("lessons");
})(window.TT = window.TT || {});
