/* On-screen German QWERTZ keyboard: layout, finger mapping and rendering. */
(function (TT) {
  "use strict";

  const FINGER_NAMES = {
    L5: "linker kleiner Finger",
    L4: "linker Ringfinger",
    L3: "linker Mittelfinger",
    L2: "linker Zeigefinger",
    R2: "rechter Zeigefinger",
    R3: "rechter Mittelfinger",
    R4: "rechter Ringfinger",
    R5: "rechter kleiner Finger",
    TH: "Daumen",
  };

  function key(code, base, shift, finger, extra) {
    return Object.assign({ code, base, shift, finger, w: 1 }, extra);
  }
  function letter(code, ch, finger, extra) {
    return key(code, ch, ch.toUpperCase(), finger, Object.assign({ letter: true }, extra));
  }
  function mod(code, label, w, finger) {
    return key(code, null, null, finger || null, { label, w, mod: true });
  }

  // Widths are in key units; every row adds up to 15.
  const ROWS = [
    [
      key("Backquote", "^", "°", "L5"), key("Digit1", "1", "!", "L5"), key("Digit2", "2", "\"", "L4"),
      key("Digit3", "3", "§", "L3"), key("Digit4", "4", "$", "L2"), key("Digit5", "5", "%", "L2"),
      key("Digit6", "6", "&", "R2"), key("Digit7", "7", "/", "R2"), key("Digit8", "8", "(", "R3"),
      key("Digit9", "9", ")", "R4"), key("Digit0", "0", "=", "R5"), key("Minus", "ß", "?", "R5"),
      key("Equal", "´", "`", "R5"), mod("Backspace", "⟵", 2),
    ],
    [
      mod("Tab", "Tab", 1.5), letter("KeyQ", "q", "L5"), letter("KeyW", "w", "L4"), letter("KeyE", "e", "L3"),
      letter("KeyR", "r", "L2"), letter("KeyT", "t", "L2"), letter("KeyY", "z", "R2"), letter("KeyU", "u", "R2"),
      letter("KeyI", "i", "R3"), letter("KeyO", "o", "R4"), letter("KeyP", "p", "R5"),
      letter("BracketLeft", "ü", "R5"), key("BracketRight", "+", "*", "R5"), mod("Enter", "Enter", 1.5),
    ],
    [
      mod("CapsLock", "Caps", 1.75), letter("KeyA", "a", "L5"), letter("KeyS", "s", "L4"),
      letter("KeyD", "d", "L3"), letter("KeyF", "f", "L2", { home: true }), letter("KeyG", "g", "L2"),
      letter("KeyH", "h", "R2"), letter("KeyJ", "j", "R2", { home: true }), letter("KeyK", "k", "R3"),
      letter("KeyL", "l", "R4"), letter("Semicolon", "ö", "R5"), letter("Quote", "ä", "R5"),
      key("Backslash", "#", "'", "R5"), mod("EnterLower", "", 1.25),
    ],
    [
      mod("ShiftLeft", "⇧", 1.25, "L5"), key("IntlBackslash", "<", ">", "L5"), letter("KeyZ", "y", "L5"),
      letter("KeyX", "x", "L4"), letter("KeyC", "c", "L3"), letter("KeyV", "v", "L2"), letter("KeyB", "b", "L2"),
      letter("KeyN", "n", "R2"), letter("KeyM", "m", "R2"), key("Comma", ",", ";", "R3"),
      key("Period", ".", ":", "R4"), key("Slash", "-", "_", "R5"), mod("ShiftRight", "⇧", 2.75, "R5"),
    ],
    [
      mod("ControlLeft", "Strg", 1.25), mod("MetaLeft", "", 1.25), mod("AltLeft", "Alt", 1.25),
      key("Space", " ", null, "TH", { w: 6.25 }),
      mod("AltRight", "AltGr", 1.25), mod("MetaRight", "", 1.25), mod("ContextMenu", "", 1.25),
      mod("ControlRight", "Strg", 1.25),
    ],
  ];

  const CHAR_MAP = {};
  for (const row of ROWS) {
    for (const k of row) {
      if (k.base != null) CHAR_MAP[k.base] = { key: k, shift: false };
      if (k.shift != null) CHAR_MAP[k.shift] = { key: k, shift: true };
    }
  }

  /** How to type a character: key, finger and which Shift key (opposite hand). */
  function infoFor(ch) {
    const m = CHAR_MAP[ch];
    if (!m) return null;
    let shiftCode = null;
    if (m.shift) shiftCode = m.key.finger.startsWith("L") ? "ShiftRight" : "ShiftLeft";
    return { key: m.key, finger: m.key.finger, fingerName: FINGER_NAMES[m.key.finger], shiftCode };
  }

  /** Sums per-character statistics ({ch: {n, e}}) into per-key statistics ({code: {n, e}}). */
  function statsByCode(keyStats) {
    const out = {};
    for (const ch in keyStats) {
      const m = CHAR_MAP[ch];
      if (!m) continue;
      const s = out[m.key.code] || (out[m.key.code] = { n: 0, e: 0 });
      s.n += keyStats[ch].n;
      s.e += keyStats[ch].e;
    }
    return out;
  }

  function fingerClass(finger) {
    if (!finger) return null;
    return finger === "TH" ? "th" : "f" + finger.slice(1);
  }

  const HOME = {
    L5: "KeyA", L4: "KeyS", L3: "KeyD", L2: "KeyF",
    R2: "KeyJ", R3: "KeyK", R4: "KeyL", R5: "Semicolon",
  };

  const LEGEND = [
    ["f5", "kleiner Finger", "A · Ö"],
    ["f4", "Ringfinger", "S · L"],
    ["f3", "Mittelfinger", "D · K"],
    ["f2", "Zeigefinger", "F · J"],
    ["th", "Daumen", "Leertaste"],
  ];

  function legend() {
    const el = document.createElement("div");
    el.className = "kb-legend";
    el.innerHTML =
      `<p><span class="tip-demo"></span> Grundstellung: Jeder Finger ruht auf seiner markierten Taste und kehrt nach jedem Anschlag dorthin zurück. ` +
      `F und J haben fühlbare Rillen. Die Farbe einer Taste zeigt, welcher Finger sie drückt.</p>` +
      `<ul>${LEGEND.map(([cls, name, keys]) =>
        `<li><span class="swatch ${cls}"></span>${name} <span class="muted">(${keys})</span></li>`).join("")}</ul>`;
    return el;
  }

  /** opts.guide: show resting finger markers and a legend. */
  function create(container, opts = {}) {
    container.textContent = "";
    container.classList.add("keyboard");
    const els = {};

    for (const row of ROWS) {
      const rowEl = document.createElement("div");
      rowEl.className = "kb-row";
      for (const k of row) {
        const el = document.createElement("div");
        el.className = "key";
        el.style.flex = `${k.w} 1 0`;
        if (k.mod) el.classList.add("mod");
        if (k.home) el.classList.add("home");
        const fc = fingerClass(k.finger);
        if (fc) el.classList.add(fc);

        if (k.mod) {
          el.textContent = k.label;
        } else if (k.letter) {
          el.textContent = k.shift;
        } else if (k.code !== "Space") {
          const top = document.createElement("span");
          top.className = "sh";
          top.textContent = k.shift;
          const bottom = document.createElement("span");
          bottom.className = "bs";
          bottom.textContent = k.base;
          el.append(top, bottom);
        }
        els[k.code] = el;
        rowEl.appendChild(el);
      }
      container.appendChild(rowEl);
    }

    // Resting fingers of the home position: one fingertip marker per finger.
    const tips = {};
    if (opts.guide) {
      container.classList.add("guide");
      for (const finger in HOME) {
        const tip = document.createElement("span");
        tip.className = "tip";
        tip.title = FINGER_NAMES[finger] + " – Ruheposition";
        els[HOME[finger]].appendChild(tip);
        tips[finger] = [tip];
      }
      // Both thumbs rest on the space bar.
      tips.TH = ["l", "r"].map((side) => {
        const tip = document.createElement("span");
        tip.className = "tip thumb " + side;
        tip.title = "Daumen – Ruheposition";
        els.Space.appendChild(tip);
        return tip;
      });
      container.appendChild(legend());
    }

    let marked = [];
    function clearMarks() {
      for (const el of marked) el.classList.remove("target", "active");
      marked = [];
    }
    function mark(el, cls) {
      el.classList.add(cls);
      marked.push(el);
    }

    return {
      highlight(ch) {
        clearMarks();
        const info = infoFor(ch);
        if (!info) return null;
        for (const code of [info.key.code, info.shiftCode]) {
          const el = code && els[code];
          if (el) mark(el, "target");
        }
        // Show which resting finger has to move (Shift is pressed by the other pinky).
        for (const t of tips[info.finger] || []) mark(t, "active");
        if (info.shiftCode) for (const t of tips[info.shiftCode === "ShiftLeft" ? "L5" : "R5"]) mark(t, "active");
        return info;
      },
      clear: clearMarks,
      flash(code, ok) {
        const el = els[code];
        if (!el) return;
        const cls = ok ? "hit" : "miss";
        el.classList.remove("hit", "miss");
        void el.offsetWidth; // restart the animation
        el.classList.add(cls);
        clearTimeout(el._flashTimer);
        el._flashTimer = setTimeout(() => el.classList.remove(cls), 200);
      },
      heat(byCode) {
        for (const code in els) {
          const el = els[code];
          el.classList.remove("heat");
          el.style.removeProperty("--heat");
          el.removeAttribute("title");
          const s = byCode[code];
          if (!s || !s.n) continue;
          const rate = s.e / s.n;
          const hue = Math.round(120 * (1 - Math.min(rate / 0.1, 1)));
          el.classList.add("heat");
          el.style.setProperty("--heat", `hsl(${hue} 55% 40%)`);
          el.title = `${s.n} Anschläge, ${s.e} Fehler (${(rate * 100).toFixed(1).replace(".", ",")} %)`;
        }
      },
    };
  }

  TT.keyboard = { create, infoFor, statsByCode, FINGER_NAMES };
})(window.TT = window.TT || {});
