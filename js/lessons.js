/* Lessons, word material and text generators. */
(function (TT) {
  "use strict";

  // Common German words. Nouns are capitalized; before the Shift lesson they are used in lower case.
  const WORDS_RAW = `
    der die das und ist nicht ein eine einen einem einer sie ich er es wir ihr mit auf für von den dem des
    zu im in an am auch als aus bei bis nach noch nur oder aber wenn dann dass wie was wer wo wann warum weil
    doch schon sehr mehr viel viele alle alles jede jeder jedes kein keine man mich dich sich uns euch mein
    dein sein seine ihre unser hier dort heute morgen gestern immer nie oft gern gut neu alt groß klein lang
    kurz hoch tief weit nah schnell langsam leise laut hell dunkel warm kalt frisch frei leicht schwer richtig
    falsch klar ganz halb erst letzte nächste andere gleich selbst wieder fast genau etwa ob so da ja nein denn
    also sogar bald jetzt gerade fertig bereit sicher einfach wichtig möglich nötig bequem quer exakt extra fix
    brav toll prima nett lieb schön fein zart dünn dick breit schmal offen leer voll nass trocken süß sauer
    bitter scharf weich hart rund grün rot blau gelb weiß schwarz grau braun bunt müde wach froh still wild
    reich arm klug fleißig faul spät später früh heiß bloß außen innen oben unten links rechts vorne hinten
    über unter neben zwischen hinter zurück vorbei heraus hinein herum daher darum dafür davon dazu damit
    eins zwei drei vier fünf sechs sieben acht neun zehn elf zwölf hundert tausend
    sein haben werden können müssen sollen wollen dürfen gehen kommen sehen sagen machen geben nehmen finden
    denken wissen lassen stehen liegen sitzen laufen fahren fliegen lesen schreiben rechnen lernen spielen
    arbeiten wohnen leben kaufen essen trinken schlafen rufen hören fragen suchen bringen halten tragen ziehen
    drücken tippen üben sprechen zeigen öffnen schließen beginnen helfen danken warten hoffen glauben fühlen
    kennen nennen senden bauen malen kochen backen waschen reisen feiern singen tanzen lachen träumen
    geht kommt sieht sagt macht gibt nimmt lief fiel rief sah kam ging war hat hatte wird kann muss soll will
    darf mag sind seid bin bist habe hast lies liest lese lasse fahre rede redet sage frage lerne leise las
    lass dass falls all alle alles dies diese dieses sei eile eilig fiel lief rief kaufe rede euer sauer
    frei reise reisen leer lauer laufe rufe raus
    Haus Hand Tag Jahr Zeit Mann Frau Kind Leute Welt Land Stadt Dorf Straße Weg Auto Rad Bahn Zug Bus Schiff
    Taxi Arbeit Firma Büro Tisch Stuhl Bett Tür Fenster Wand Dach Garten Baum Blume Gras Wald Feld Berg Tal
    See Meer Fluss Ufer Insel Sonne Mond Stern Himmel Wolke Regen Schnee Wind Luft Feuer Wasser Erde Stein
    Sand Eis Licht Nacht Morgen Abend Woche Monat Stunde Minute Sekunde Uhr Kopf Auge Ohr Nase Mund Zahn Haar
    Arm Bein Fuß Finger Herz Vater Mutter Bruder Schwester Sohn Tochter Freund Freundin Name Wort Satz Text
    Buch Brief Seite Zeile Bild Film Musik Lied Spiel Sport Ball Idee Frage Antwort Problem Lösung Plan Ziel
    Grund Sache Teil Stück Geld Preis Markt Laden Kasse Brot Käse Milch Kaffee Tee Saft Apfel Suppe Pizza
    Kuchen Zucker Salz Essen Küche Tasse Teller Glas Flasche Löffel Messer Gabel Schule Klasse Lehrer Kurs
    Test Note Papier Stift Tafel Computer Tastatur Taste Maus Bildschirm Handy System Typ Datei Ordner Daten
    Netz Post Paket Karte Reise Urlaub Hotel Zimmer Koffer Ferien Park Platz Pause Party Hobby Yoga Baby
    Gymnastik Pyramide Analyse Hexe Axt Box Lexikon Experte Quelle Qualität Quadrat Quiz Vogel Katze Hund
    Pferd Kuh Fisch Bär Löwe Tiger Hase Igel Ente Gans Huhn Ei Kiel Kleid Seil Fels Esel Kreis Rede Ruder
    Lust Kunst Gruß Spaß Maß Fleiß Glück Mädchen Brücke Kerze Tanne Nadel Faden Knopf Dose Kiste Kanne Lampe
    Regal Sofa Kissen Decke Boden Treppe Keller Ecke Kante Linie Punkt Komma Zahl Ende Anfang Mitte Nord Süd
    Ost West Saal Aal Fass Öl Kies Feile Adel Seide Lied Allee Dauer Freude Kauf Laser Hafen Kino Gleis
    Vase Video Klavier Verkehr Wetter Winter Sommer Frühling Herbst Juli Juni Mai Tomate Bohne Nebel Gewitter
  `;

  const WORDS = [...new Set(WORDS_RAW.split(/\s+/).filter(Boolean))];

  // Original practice sentences for free text mode.
  const SENTENCES = [
    "Wer täglich ein paar Minuten übt, tippt bald schneller als gedacht.",
    "Die Finger bleiben in der Grundstellung und finden jede Taste blind.",
    "Am Morgen lag dichter Nebel über dem See, doch gegen Mittag kam die Sonne durch.",
    "Victor jagt zwölf Boxkämpfer quer über den großen Sylter Deich.",
    "Der Zug nach Hamburg fährt heute um 14:35 Uhr von Gleis 7 ab.",
    "Bitte speichere die Datei, bevor du den Computer ausschaltest.",
    "Im Garten wachsen Tomaten, Bohnen, Kürbisse und ein kleiner Apfelbaum.",
    "Ein gutes Werkzeug spart Zeit, aber nur, wenn man es auch richtig benutzt.",
    "Das Treffen wurde auf Donnerstag, den 3. März, verschoben.",
    "Schau nicht auf die Tastatur, sondern auf den Text am Bildschirm.",
    "Fehler sind kein Problem: Langsam und genau ist besser als schnell und ungenau.",
    "Die Katze schläft auf dem warmen Fensterbrett und träumt von Vögeln.",
    "Für den Kuchen braucht man 250 g Mehl, 3 Eier und etwas Zucker.",
    "Nach dem Regen roch die ganze Straße nach nassem Asphalt.",
    "Kannst du mir bis Freitag eine kurze Rückmeldung geben?",
    "Über den Bergen zog langsam ein Gewitter auf.",
    "Wer viel liest, schreibt meistens auch besser.",
    "Die Brücke ist 120 Meter lang und wurde im Jahr 1998 gebaut.",
    "Heute bleibt es trocken, morgen soll es jedoch stürmisch werden.",
    "Jeder Anfang ist schwer, aber mit Geduld wird es jeden Tag leichter.",
    "Der Bus hatte zehn Minuten Verspätung, also ging ich zu Fuß.",
    "Das Projekt ist fast fertig; es fehlen nur noch ein paar Tests.",
    "Im Winter ist der kleine Hafen still und fast menschenleer.",
    "Ein Kilo Äpfel kostet auf dem Markt heute 2,49 Euro.",
    "Sie öffnete das Fenster, und frische Luft strömte ins Zimmer.",
    "Mit der Zeit merken sich die Finger den Weg zu jeder Taste.",
    "Gute Pausen sind genauso wichtig wie konzentriertes Üben.",
    "Der Hund bellte zweimal, dann war es wieder ruhig im Haus.",
    "Wir treffen uns um halb acht vor dem alten Kino.",
    "Wenn die Hände locker bleiben, ermüden sie auch nach einer Stunde kaum.",
    "Die Bibliothek hat montags bis freitags von 9 bis 18 Uhr geöffnet.",
    "Zum Frühstück gab es frisches Brot, Honig und einen starken Kaffee.",
    "Ist das wirklich alles? Dann lass uns jetzt anfangen!",
    "Der Drucker im zweiten Stock braucht schon wieder neues Papier.",
    "Nachts leuchteten über dem Tal unzählige Sterne.",
  ];

  const LESSONS = [
    { id: 1, title: "Grundstellung", keys: "asdfjklö", kind: "letters" },
    { id: 2, title: "E und I", keys: "ei", kind: "letters" },
    { id: 3, title: "R und U", keys: "ru", kind: "letters" },
    { id: 4, title: "G und H", keys: "gh", kind: "letters" },
    { id: 5, title: "T und N", keys: "tn", kind: "letters" },
    { id: 6, title: "W und O", keys: "wo", kind: "letters" },
    { id: 7, title: "C und M", keys: "cm", kind: "letters" },
    { id: 8, title: "Z und B", keys: "zb", kind: "letters" },
    { id: 9, title: "V und P", keys: "vp", kind: "letters" },
    { id: 10, title: "Komma und Punkt", keys: ",.", kind: "letters" },
    { id: 11, title: "Q und X", keys: "qx", kind: "letters" },
    { id: 12, title: "Y und ß", keys: "yß", kind: "letters" },
    { id: 13, title: "Ä und Ü", keys: "äü", kind: "letters" },
    { id: 14, title: "Großbuchstaben", keys: "", kind: "shift", display: ["⇧"] },
    { id: 15, title: "Satzzeichen", keys: "-?!:;", kind: "punct" },
    { id: 16, title: "Ziffern", keys: "1234567890", kind: "digits" },
    { id: 17, title: "Sonderzeichen", keys: "\"§$%&/()=+*#'<>_", kind: "special" },
  ];

  // ---------- helpers ----------

  const randInt = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const isLetter = (c) => /\p{L}/u.test(c);
  const cap = (w) => w.charAt(0).toUpperCase() + w.slice(1);

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  /** All characters introduced up to and including the given lesson. */
  function charsUpTo(lessonId) {
    const set = new Set();
    for (const l of LESSONS) if (l.id <= lessonId) for (const c of l.keys) set.add(c);
    return set;
  }

  /** Words that only use the given (lower case) letters. */
  function wordPool(letters, caps) {
    const out = new Set();
    for (const w of WORDS) {
      const lw = w.toLowerCase();
      if ([...lw].every((c) => letters.has(c))) out.add(caps ? w : lw);
    }
    return [...out];
  }

  /** Random letter group that leans on the focus characters. */
  function drill(focus, letters) {
    if (Math.random() < 0.2) {
      const c = pick(focus);
      return c + c + c;
    }
    let s = "";
    const len = randInt(3, 5);
    for (let i = 0; i < len; i++) s += Math.random() < 0.55 ? pick(focus) : pick(letters);
    return s;
  }

  /** Avoids the same token twice in a row. */
  function noRepeat(fn) {
    let last = null;
    return () => {
      let t = fn();
      for (let i = 0; i < 5 && t === last; i++) t = fn();
      last = t;
      return t;
    };
  }

  // ---------- generators ----------

  function letterLessonGen(lesson) {
    const chars = charsUpTo(lesson.id);
    const letters = [...chars].filter(isLetter);
    const letterSet = new Set(letters);
    const focus = [...lesson.keys].filter(isLetter);
    const drillFocus = focus.length ? focus : letters;
    const pool = wordPool(letterSet, false);
    const focusPool = focus.length ? pool.filter((w) => focus.some((c) => w.includes(c))) : [];
    const punct = [...chars].filter((c) => c === "," || c === ".");
    const newPunct = [...lesson.keys].filter((c) => c === "," || c === ".");
    const drillShare = pool.length < 20 ? 0.6 : pool.length < 60 ? 0.35 : 0.15;

    return noRepeat(() => {
      const r = Math.random();
      let t;
      if (!pool.length || r < drillShare) t = drill(drillFocus, letters);
      else if (focusPool.length && r < drillShare + (1 - drillShare) * 0.6) t = pick(focusPool);
      else t = pick(pool);
      if (punct.length) {
        const p = newPunct.length ? 0.3 : 0.08;
        if (Math.random() < p) t += pick(newPunct.length ? newPunct : punct);
      }
      return t;
    });
  }

  /** Sentence-like word stream with capitalization and punctuation. */
  function proseGen(pool, opts) {
    const o = Object.assign({ nounBias: 0.25, marks: false, extra: null, extraRate: 0 }, opts);
    const nouns = pool.filter((w) => w.charAt(0) !== w.charAt(0).toLowerCase());
    let start = true;
    let count = 0;
    return noRepeat(() => {
      if (o.extra && Math.random() < o.extraRate) return o.extra();
      let w = nouns.length && Math.random() < o.nounBias ? pick(nouns) : pick(pool);
      if (start) w = cap(w);
      start = false;
      count++;
      if (count > 3 && Math.random() < 0.2) {
        w += o.marks ? pick([".", ".", "?", "!"]) : ".";
        start = true;
        count = 0;
      } else if (Math.random() < 0.08) {
        w += o.marks ? pick([",", ",", ":", ";"]) : ",";
      }
      return w;
    });
  }

  function numberToken() {
    const r = Math.random();
    const two = (n) => String(n).padStart(2, "0");
    if (r < 0.3) return String(randInt(1, 99));
    if (r < 0.5) return String(randInt(1950, 2030));
    if (r < 0.65) return `${randInt(0, 23)}:${two(randInt(0, 59))}`;
    if (r < 0.8) return `${randInt(1, 99)},${two(randInt(0, 99))}`;
    if (r < 0.9) return `${randInt(1, 28)}.${randInt(1, 12)}.`;
    return String(randInt(100, 99999));
  }

  function specialToken(pool) {
    const w = () => pick(pool).toLowerCase();
    const n = () => randInt(1, 99);
    const templates = [
      () => `(${w()})`,
      () => `"${w()}"`,
      () => `'${w()}'`,
      () => `${n()} %`,
      () => `${n()} $`,
      () => `§ ${n()}`,
      () => `${w()}/${w()}`,
      () => `${cap(w())} & ${cap(w())}`,
      () => `${n()} = ${n()}`,
      () => `${n()} + ${n()}`,
      () => `${n()} * ${n()}`,
      () => `#${n()}`,
      () => `<${w()}>`,
      () => `${w()}_${w()}`,
      () => `${n()} > ${n()}`,
      () => `${n()} < ${n()}`,
    ];
    return pick(templates)();
  }

  function allLetterPool() {
    return wordPool(new Set([...charsUpTo(13)].filter(isLetter)), true);
  }

  function lessonGen(lesson) {
    if (lesson.kind === "letters") return letterLessonGen(lesson);
    const pool = allLetterPool();
    const nouns = pool.filter((w) => w.charAt(0) !== w.charAt(0).toLowerCase());
    switch (lesson.kind) {
      case "shift":
        return proseGen(pool, { nounBias: 0.5 });
      case "punct":
        return proseGen(pool, {
          marks: true,
          extra: () => `${pick(nouns)}-${pick(nouns)}`,
          extraRate: 0.12,
        });
      case "digits":
        return proseGen(pool, { marks: true, extra: numberToken, extraRate: 0.35 });
      case "special":
        return proseGen(pool, { marks: true, extra: () => specialToken(pool), extraRate: 0.35 });
    }
    throw new Error("Unknown lesson kind: " + lesson.kind);
  }

  /** Practice for the characters with the highest error rate. */
  function weakGen(chars) {
    const pool = allLetterPool();
    const letters = [...charsUpTo(13)].filter(isLetter);
    const hits = pool.filter((w) => chars.some((c) => w.includes(c) || w.toLowerCase().includes(c)));
    const prose = proseGen(pool, { marks: true });
    return noRepeat(() => {
      const r = Math.random();
      if (hits.length && r < 0.55) return pick(hits);
      if (r < 0.8) return drill(chars, letters);
      return prose();
    });
  }

  function textGen() {
    let queue = [];
    return () => {
      if (!queue.length) queue = shuffle(SENTENCES).join(" ").split(" ");
      return queue.shift();
    };
  }

  /**
   * Returns a function that yields the next token (word) on each call.
   * spec: {type: "lesson", lesson} | {type: "weak", chars} | {type: "text"}
   */
  function createGenerator(spec) {
    if (spec.type === "lesson") return lessonGen(spec.lesson);
    if (spec.type === "weak") return weakGen(spec.chars);
    if (spec.type === "text") return textGen();
    throw new Error("Unknown generator type: " + spec.type);
  }

  TT.lessons = { LESSONS, createGenerator };
})(window.TT = window.TT || {});
