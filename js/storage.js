/* Persistence in localStorage. Everything stays in the browser. */
(function (TT) {
  "use strict";

  const KEY = "tipptrainer.v1";
  const MAX_SESSIONS = 1000;

  function defaults() {
    return {
      version: 1,
      settings: {
        duration: 180, // seconds
        stopOnError: true,
        sound: false,
        showKeyboard: true,
        fingerColors: true,
      },
      sessions: [], // {date, key, title, ms, chars, errors, cpm, errRate, completed}
      keyStats: {}, // char -> {n, e}
      lessons: {}, // key -> {best, bestErr, passed, count}
    };
  }

  function normalize(raw) {
    const d = defaults();
    if (!raw || typeof raw !== "object") return d;
    return {
      version: 1,
      settings: Object.assign(d.settings, raw.settings),
      sessions: Array.isArray(raw.sessions) ? raw.sessions : [],
      keyStats: raw.keyStats && typeof raw.keyStats === "object" ? raw.keyStats : {},
      lessons: raw.lessons && typeof raw.lessons === "object" ? raw.lessons : {},
    };
  }

  function load() {
    try {
      return normalize(JSON.parse(localStorage.getItem(KEY)));
    } catch (e) {
      console.warn("tipptrainer: could not read saved data", e);
      return defaults();
    }
  }

  function save(data) {
    if (data.sessions.length > MAX_SESSIONS) data.sessions = data.sessions.slice(-MAX_SESSIONS);
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
    } catch (e) {
      console.warn("tipptrainer: could not save data", e);
    }
  }

  TT.storage = { load, save, defaults, normalize };
})(window.TT = window.TT || {});
