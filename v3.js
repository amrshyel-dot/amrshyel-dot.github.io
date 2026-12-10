/* ===== Added v3: real SM-2 schedule, production drills, writing correction, Arabic-speaker error module ===== */

/* All v3 state hangs off window so that the start-up call in the older block (which runs before this
   block is reached) can call into these functions safely, thanks to function-declaration hoisting. */
function __deV3() { return window.__deV3 || (window.__deV3 = {}); }

/* ---------- schedule store: one card per word, SM-2 style, on this device ---------- */
function __deSrs3Card() {
  return { d: __deTodayStr(), i: 1, s: 0, l: 0, r: 0, e: 2.5, t: 0, q: "" };
}
function __deSrs3Migrate() {
  var cards = {}, old = null, i, id, c;
  try { old = JSON.parse(__deLsRaw("de.srs.v1") || "null"); } catch (e) { old = null; }
  if (old && old.cards && typeof old.cards === "object") {
    for (id in old.cards) {
      c = old.cards[id] || {};
      cards[id] = {
        d: typeof c.d === "string" && c.d ? c.d : __deTodayStr(),
        i: typeof c.i === "number" && c.i > 0 ? c.i : 1,
        s: typeof c.s === "number" && c.s > 0 ? c.s : 0,
        l: typeof c.l === "number" ? c.l : 0,
        r: typeof c.r === "number" ? c.r : 0,
        e: 2.5,
        t: typeof c.t === "number" ? c.t : 0,
        q: ""
      };
    }
  }
  var known = __deLsArr("de.known.v1"), missed = __deLsArr("de.missed.v1");
  for (i = 0; i < missed.length; i++) {
    id = missed[i];
    if (!cards[id]) { cards[id] = __deSrs3Card(); cards[id].l = 1; }
  }
  for (i = 0; i < known.length; i++) {
    id = known[i];
    if (!cards[id]) { cards[id] = __deSrs3Card(); cards[id].d = __deDay(1); }
  }
  return { v: 2, cards: cards, migrated: __deTodayStr() };
}
function __deSrs3Load() {
  var st = null;
  try { st = JSON.parse(__deLsRaw("de.srs.v2") || "null"); } catch (e) { st = null; }
  if (st && st.cards && typeof st.cards === "object") {
    for (var id in st.cards) {
      var c = st.cards[id];
      if (!c || typeof c !== "object") { delete st.cards[id]; continue; }
      if (typeof c.e !== "number" || !c.e) c.e = 2.5;
      if (typeof c.i !== "number" || !c.i) c.i = 1;
      if (typeof c.s !== "number") c.s = 0;
      if (typeof c.d !== "string" || !c.d) c.d = __deTodayStr();
      if (typeof c.l !== "number") c.l = 0;
      if (typeof c.r !== "number") c.r = 0;
      if (typeof c.t !== "number") c.t = 0;
    }
    return st;
  }
  return __deSrs3Migrate();
}
function __deSrsGet() {
  var S = __deV3();
  if (!S.srs) {
    S.srs = __deSrs3Load();
    __deLsSet("de.srs.v2", S.srs);
  }
  if (!S.adopted) { S.adopted = true; __deSrsAdoptLists(S.srs); }
  return S.srs;
}
function __deSrsSave(st) {
  var S = __deV3();
  S.srs = st;
  __deLsSet("de.srs.v2", st);
  var subs = (typeof __deSrsSubs !== "undefined" && __deSrsSubs) || [];
  for (var i = 0; i < subs.length; i++) { try { subs[i](st); } catch (e) {} }
}
/* anything the app already counts as known or missed becomes a card, so nothing is dropped */
function __deSrsAdoptLists(st) {
  var changed = false, i, id, c;
  var missed = __deLsArr("de.missed.v1"), known = __deLsArr("de.known.v1");
  for (i = 0; i < missed.length; i++) {
    id = missed[i];
    if (!st.cards[id]) { c = __deSrs3Card(); c.l = 1; st.cards[id] = c; changed = true; }
  }
  for (i = 0; i < known.length; i++) {
    id = known[i];
    if (!st.cards[id]) { c = __deSrs3Card(); c.d = __deDay(1); st.cards[id] = c; changed = true; }
  }
  if (changed) __deLsSet("de.srs.v2", st);
}
function __deSrsCard(step, due, lapses) {
  var c = __deSrs3Card();
  if (typeof due === "string" && due) c.d = due;
  if (typeof step === "number" && step > 0) c.s = step;
  if (typeof lapses === "number" && lapses > 0) c.l = lapses;
  return c;
}
function __deSrsEnsure(id, dueToday) {
  if (typeof id !== "string" || !id) return null;
  var st = __deSrsGet();
  if (st.cards[id]) return st.cards[id];
  var c = __deSrs3Card();
  c.d = dueToday ? __deTodayStr() : __deDay(1);
  if (dueToday) c.l = 1;
  st.cards[id] = c;
  __deSrsSave(st);
  return c;
}
/* the ladder: wrong -> tomorrow; then 3 days, a week, a month, and after that the interval grows by the ease factor */
function __deSrsGrade(id, ok, quality) {
  if (typeof id !== "string" || !id) return null;
  var st = __deSrsGet();
  var c = st.cards[id] || __deSrs3Card();
  var q = quality || (ok ? "good" : "again");
  if (q !== "again" && !ok) q = "again";
  if (q === "again") {
    c.s = 0;
    c.i = 1;
    c.d = __deDay(1);
    c.l = (c.l || 0) + 1;
    c.e = Math.max(1.3, (c.e || 2.5) - 0.2);
  } else {
    c.s = (c.s || 0) + 1;
    if (q === "hard") {
      c.i = Math.max(2, Math.round((c.i || 1) * 1.2));
      c.e = Math.max(1.3, (c.e || 2.5) - 0.15);
    } else {
      if (q === "easy") c.s = c.s + 1;
      if (c.s <= 1) c.i = 3;
      else if (c.s === 2) c.i = 7;
      else if (c.s === 3) c.i = 30;
      else c.i = Math.round(Math.max(c.i || 30, 30) * (c.e || 2.5));
      if (q === "easy") c.i = Math.round(c.i * 1.15);
      c.e = Math.min(3, (c.e || 2.5) + (q === "easy" ? 0.15 : 0));
    }
    c.i = Math.min(365, Math.max(1, c.i));
    c.d = __deDay(c.i);
  }
  c.r = (c.r || 0) + 1;
  c.t = Date.now();
  c.q = q;
  st.cards[id] = c;
  __deSrsSave(st);
  return c;
}
function __deSrsSkip(id) {
  var st = __deSrsGet();
  if (!st.cards[id]) return;
  st.cards[id].d = __deDay(1);
  st.cards[id].t = Date.now();
  __deSrsSave(st);
}
function __deSrsItem(id) { return Ei.get(id) || null; }
function __deSrsDue(filter) {
  var st = __deSrsGet(), today = __deTodayStr(), out = [], id, c, it;
  for (id in st.cards) {
    c = st.cards[id];
    if (!c || !c.d || c.d > today) continue;
    it = Ei.get(id);
    if (!it) continue;
    if (it.levelId === "alphabet" || it.levelId === "numbers") continue;
    if (filter && filter !== "all" && it.levelId !== filter) continue;
    out.push({ id: id, c: c, it: it });
  }
  out.sort(function (a, b) {
    if (a.c.d < b.c.d) return -1;
    if (a.c.d > b.c.d) return 1;
    return (b.c.l || 0) - (a.c.l || 0) || (a.c.t || 0) - (b.c.t || 0);
  });
  return out;
}
function __deSrsDueCount(filter) { return __deSrsDue(filter).length; }
function __deSrsNextIn() {
  var st = __deSrsGet(), today = __deTodayStr(), best = null, id, c, it;
  for (id in st.cards) {
    c = st.cards[id];
    if (!c || !c.d || c.d <= today) continue;
    it = Ei.get(id);
    if (!it || it.levelId === "alphabet" || it.levelId === "numbers") continue;
    if (!best || c.d < best) best = c.d;
  }
  if (!best) return -1;
  var parts = best.split("-");
  var t = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  var now = new Date();
  var t0 = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.max(0, Math.round((t.getTime() - t0.getTime()) / 86400000));
}
function __deSrsWeak(limit) {
  var st = __deSrsGet(), rows = [], id, c, it;
  for (id in st.cards) {
    c = st.cards[id];
    if (!c || !(c.l > 0)) continue;
    it = Ei.get(id);
    if (!it) continue;
    if (it.levelId === "alphabet" || it.levelId === "numbers") continue;
    rows.push({ id: id, l: c.l, t: c.t || 0 });
  }
  rows.sort(function (a, b) { return b.l - a.l || b.t - a.t; });
  var out = [];
  for (var i = 0; i < rows.length; i++) out.push(rows[i].id);
  var missed = __deLsArr("de.missed.v1");
  for (i = 0; i < missed.length; i++) {
    if (out.indexOf(missed[i]) === -1 && Ei.has(missed[i])) out.push(missed[i]);
  }
  return out.slice(0, limit || 24);
}
function __deSrsStats() {
  var st = __deSrsGet(), today = __deTodayStr(), out = { total: 0, due: 0, learning: 0, mature: 0, soon: 0 };
  for (var id in st.cards) {
    var c = st.cards[id], it = Ei.get(id);
    if (!it || it.levelId === "alphabet" || it.levelId === "numbers") continue;
    out.total += 1;
    if (c.d <= today) out.due += 1;
    else if (c.i < 21) out.learning += 1;
    else out.mature += 1;
    if (c.d > today && c.d <= __deDay(7)) out.soon += 1;
  }
  return out;
}

/* ---------- what kind of production task a card gets ---------- */
function __deHasSpeech() {
  return typeof window !== "undefined" && !!(window.SpeechRecognition || window.webkitSpeechRecognition);
}
function __deTaskFor(index, item) {
  if (!item) return "write";
  if (__deHasSpeech() && index % 4 === 3) return "say";
  if (index % 4 === 1) return "dictate";
  return "write";
}
var __deTaskLabels = { write: "اكتبها", dictate: "إملاء", say: "قولها بصوتك", pick: "اختيارات" };
var __deTaskHints = {
  write: "المعنى بالعربي، وانت تكتب الألماني.",
  dictate: "هتسمع الكلمة، وانت تكتب اللي سمعته.",
  say: "اقرا الكلمة بصوتك، والتطبيق يسمعك.",
  pick: "مساعدة: اختار من أربعة."
};

/* ---------- one production card: write it, hear it and type it, or say it ---------- */
function __deProdPick(item) {
  var opts = [item.de], pool = Nr, i, w;
  for (i = 0; i < pool.length && opts.length < 4; i++) {
    w = pool[(i * 7 + item.id.length * 3) % pool.length];
    if (!w || w.kind !== item.kind || w.levelId !== item.levelId) continue;
    if (opts.indexOf(w.de) === -1) opts.push(w.de);
  }
  for (i = 0; i < pool.length && opts.length < 4; i++) {
    w = pool[i];
    if (!w || w.kind !== item.kind) continue;
    if (opts.indexOf(w.de) === -1) opts.push(w.de);
  }
  /* stable shuffle so the answer is not always first */
  var seed = 0, s = item.id;
  for (i = 0; i < s.length; i++) seed = (seed * 31 + s.charCodeAt(i)) % 9973;
  for (i = opts.length - 1; i > 0; i--) {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    var j = seed % (i + 1), tmp = opts[i];
    opts[i] = opts[j];
    opts[j] = tmp;
  }
  return opts;
}

function __deProd(props) {
  var R = __deReact;
  var item = props.item;
  var mode = props.mode || "write";
  var speakCtx = Pn();
  var vp = R.useState(""), value = vp[0], setValue = vp[1];
  var rp = R.useState(null), res = rp[0], setRes = rp[1];
  var hp = R.useState(false), hint = hp[0], setHint = hp[1];
  var mp = R.useState(mode), modeNow = mp[0], setMode = mp[1];
  var lp = R.useState(false), listening = lp[0], setListening = lp[1];
  var ep = R.useState(""), err = ep[0], setErr = ep[1];
  var cp = R.useState(null), chosen = cp[0], setChosen = cp[1];
  var ref = R.useRef(null);
  var recRef = R.useRef(null);
  var resRef = R.useRef(null);
  var spokeRef = R.useRef("");

  R.useEffect(function () {
    setValue("");
    setRes(null);
    setHint(false);
    setErr("");
    setChosen(null);
    setMode(mode);
    spokeRef.current = "";
  }, [item && item.id, mode]);

  R.useEffect(function () {
    if (res && resRef.current) { try { resRef.current.scrollIntoView({ block: "center" }); } catch (e) {} }
  }, [res]);

  /* dictation speaks the word once when the card appears */
  R.useEffect(function () {
    if (modeNow !== "dictate" || !item) return;
    if (spokeRef.current === item.id) return;
    spokeRef.current = item.id;
    try { speakCtx.speak(item.de, _t); } catch (e) {}
  }, [modeNow, item && item.id]);

  R.useEffect(function () {
    return function () { try { if (recRef.current) recRef.current.abort(); } catch (e) {} };
  }, []);

  var done = function (ok, quality, typed) {
    setRes({ ok: ok, typed: typed || "", revealed: false });
    if (props.onGrade) props.onGrade(ok, quality, typed || "");
  };

  var checkWrite = function () {
    if (!String(value).trim()) return;
    if (!__deTapOk()) return;
    var ok = __deWriteOk(value, item.de);
    done(ok, ok ? (hint ? "hard" : "good") : "again", String(value));
  };
  var reveal = function () {
    if (!__deTapOk()) return;
    done(false, "again", String(value));
    setRes({ ok: false, typed: String(value), revealed: true });
  };

  var startMic = function () {
    var SR = __deHasSpeech() ? (window.SpeechRecognition || window.webkitSpeechRecognition) : null;
    if (!SR) { setErr("unsupported"); return; }
    if (listening) { try { if (recRef.current) recRef.current.stop(); } catch (e) {} setListening(false); return; }
    setErr("");
    setRes(null);
    var rec;
    try { rec = new SR(); } catch (e) { setErr("unsupported"); return; }
    var target = item.de;
    try { rec.lang = "de-DE"; rec.interimResults = true; rec.maxAlternatives = 5; rec.continuous = false; } catch (e) {}
    rec.onresult = function (ev) {
      var best = null;
      try {
        for (var i = ev.resultIndex || 0; i < ev.results.length; i++) {
          var r = ev.results[i];
          for (var j = 0; j < r.length; j++) {
            var text = r[j] && r[j].transcript ? r[j].transcript : "";
            if (!text) continue;
            var sc = __deSpeechScore(target, text);
            if (!best || sc.ratio > best.ratio) best = { text: text, ratio: sc.ratio, ok: sc.ok };
          }
        }
      } catch (e) {}
      if (best) {
        setRes({ ok: best.ok, typed: best.text, heard: best.text, ratio: best.ratio, revealed: false });
        if (props.onGrade) props.onGrade(best.ok, best.ok ? "good" : "again", best.text);
      }
    };
    rec.onerror = function (ev) {
      var code = ev && ev.error ? ev.error : "start-failed";
      if (code !== "aborted") setErr(code);
      setListening(false);
    };
    rec.onend = function () { setListening(false); };
    recRef.current = rec;
    try { rec.start(); setListening(true); } catch (e) { setErr("start-failed"); setListening(false); }
  };

  var pickOne = function (opt) {
    if (res) return;
    if (!__deTapOk()) return;
    var ok = opt === item.de;
    setChosen(opt);
    done(ok, ok ? "hard" : "again", opt);
  };

  var prompt;
  if (modeNow === "dictate") {
    prompt = R.createElement(
      "div",
      { className: "de-write-prompt" },
      R.createElement("div", { className: "de-write-q" }, "اسمع واكتب اللي سمعته"),
      R.createElement("div", { className: "de-v3-audio" },
        R.createElement("button", { type: "button", className: "de-primary-btn", onClick: function () { try { speakCtx.speak(item.de, _t); } catch (e) {} } }, "اسمع تاني"),
        R.createElement("button", { type: "button", className: "de-ghost-btn", onClick: function () { try { speakCtx.speak(item.de, Yt); } catch (e) {} } }, "أبطأ")
      ),
      R.createElement("div", { className: "de-write-tr", dir: "rtl" }, "مش لازم تشوف الكلمة قبل ما تكتبها. لو مش سامع، دوس «أبطأ».")
    );
  } else if (modeNow === "say") {
    prompt = R.createElement(
      "div",
      { className: "de-write-prompt" },
      R.createElement("div", { className: "de-write-q" }, "قولها بالألماني"),
      R.createElement("div", { className: "de-write-ar", dir: "rtl" }, item.ar),
      R.createElement("div", { className: "de-write-tr", dir: "rtl" }, item.tr),
      R.createElement("div", { className: "de-pron-say" }, R.createElement(ne, { text: item.de, label: item.de }))
    );
  } else if (modeNow === "pick") {
    prompt = R.createElement(
      "div",
      { className: "de-write-prompt" },
      R.createElement("div", { className: "de-write-q" }, "اختار الألماني الصح"),
      R.createElement("div", { className: "de-write-ar", dir: "rtl" }, item.ar)
    );
  } else {
    prompt = R.createElement(
      "div",
      { className: "de-write-prompt" },
      R.createElement("div", { className: "de-write-q" }, "اكتبها بالألماني"),
      R.createElement("div", { className: "de-write-ar", dir: "rtl" }, item.ar),
      item.tr
        ? hint
          ? R.createElement("div", { className: "de-write-tr", dir: "rtl" }, item.tr)
          : R.createElement("button", { type: "button", className: "de-write-hint", onClick: function () { setHint(true); } }, "تلميح النطق")
        : null
    );
  }

  var body;
  if (modeNow === "say") {
    body = R.createElement(
      R.Fragment,
      null,
      __deHasSpeech()
        ? R.createElement(
            "div",
            { className: "de-pron-row" },
            R.createElement(
              "button",
              { type: "button", className: listening ? "de-pron-mic is-live" : "de-pron-mic", onClick: startMic, "aria-pressed": listening },
              R.createElement("span", { className: "de-pron-mic-dot", "aria-hidden": "true" }),
              listening ? "بسمعك… اقف لما تخلص" : "دوس واتكلم"
            )
          )
        : R.createElement(N, null, "المتصفح ده مش بيدعم المايك، فبدل الصوت اكتب الكلمة."),
      err ? R.createElement(xh, { title: "مشكلة في المايك", tone: "warning" }, __deMicErrors[err] || "حصلت مشكلة في التسجيل. جرّب تدوس على الزرار تاني.") : null
    );
  } else if (modeNow === "pick") {
    body = R.createElement(
      "div",
      { className: "de-v3-opts" },
      __deProdPick(item).map(function (opt, i) {
        var cls = "de-v3-opt";
        if (res) {
          if (opt === item.de) cls += " is-right";
          else if (opt === chosen) cls += " is-wrong";
        }
        return R.createElement("button", { key: i, type: "button", className: cls, lang: "de", dir: "ltr", onClick: function () { pickOne(opt); } }, opt);
      })
    );
  } else {
    body = R.createElement(
      "form",
      { className: "de-write-form", onSubmit: function (ev) { ev.preventDefault(); res ? (props.onNext && props.onNext()) : checkWrite(); } },
      R.createElement("input", {
        ref: ref,
        className: "de-write-input",
        type: "text",
        dir: "ltr",
        lang: "de",
        value: value,
        readOnly: !!res,
        autoComplete: "off",
        autoCorrect: "off",
        autoCapitalize: "none",
        spellCheck: false,
        enterKeyHint: "done",
        placeholder: "Deutsch \u2026",
        onChange: function (ev) { if (res) return; setValue(ev.target.value); },
        "aria-label": "اكتب الكلمة بالألماني"
      })
    );
  }

  var diff = res && !res.ok && modeNow !== "say" && modeNow !== "pick" ? __deDiff(res.typed, item.de) : null;
  var articleNote = "";
  if (res && !res.ok && (modeNow === "write" || modeNow === "dictate") && __deWriteOk(__deStripArticle(res.typed), __deStripArticle(item.de))) {
    articleNote = "الكلمة نفسها صح، بس أداة التعريف: " + String(item.de).trim().split(/\s+/)[0] + ".";
  }

  var feedback = null;
  if (res) {
    feedback = R.createElement(
      "div",
      { ref: resRef, className: res.ok ? "de-dict-result is-right" : "de-dict-result is-wrong", "aria-live": "polite" },
      R.createElement("div", { className: "de-dict-verdict" },
        res.ok
          ? modeNow === "pick" ? "صح، بس دي مساعدة. السؤال بيرجع تاني قريب." : "صح ✓"
          : res.revealed ? "الإجابة كانت:" : modeNow === "say" ? (res.ratio >= 0.6 ? "قريب… جرّب تبطّأ شوية." : "مش واضح. اسمعها الأول وجرّب تاني.") : "مش مظبوطة"
      ),
      modeNow === "say"
        ? R.createElement(R.Fragment, null,
            R.createElement("div", { className: "de-context" }, "سمعت:"),
            R.createElement("div", { className: "de-pron-heard", lang: "de", dir: "ltr" }, res.heard || res.typed || "—"),
            R.createElement("div", { className: "de-context" }, "الصح:"),
            R.createElement("div", { className: "de-de", lang: "de", dir: "ltr" }, item.de)
          )
        : modeNow === "pick"
          ? R.createElement(R.Fragment, null,
              R.createElement("div", { className: "de-de", lang: "de", dir: "ltr" }, item.de),
              R.createElement("div", { className: "de-tr", dir: "rtl" }, item.tr)
            )
          : R.createElement(R.Fragment, null,
              res.typed ? R.createElement("div", { className: "de-context" }, "انت كتبت:") : null,
              res.typed && diff ? __deDiffLine(diff.mine) : null,
              R.createElement("div", { className: "de-context" }, "الصح:"),
              diff ? __deDiffLine(diff.right) : R.createElement("div", { className: "de-de", lang: "de", dir: "ltr" }, item.de),
              item.tr ? R.createElement("div", { className: "de-tr", dir: "rtl" }, item.tr) : null,
              articleNote ? R.createElement("div", { className: "de-context" }, articleNote) : null
            )
    );
  }

  var actions;
  if (modeNow === "say") {
    actions = R.createElement(
      "div",
      { className: "de-write-actions" },
      res && res.ok
        ? R.createElement("button", { type: "button", className: "de-primary-btn", onClick: function () { if (props.onNext) props.onNext(); } }, "التالي")
        : R.createElement("button", { type: "button", className: "de-ghost-btn", onClick: function () { if (props.onNext) props.onNext(); } }, "تخطي من غير تقييم"),
      res && !res.ok ? R.createElement("button", { type: "button", className: "de-ghost-btn", onClick: function () { if (props.onNext) props.onNext(); } }, "وريني الإجابة وعدّي") : null
    );
  } else if (modeNow === "pick") {
    actions = R.createElement(
      "div",
      { className: "de-write-actions" },
      R.createElement("button", { type: "button", className: "de-primary-btn", onClick: function () { if (props.onNext) props.onNext(); } }, "التالي"),
      res && res.ok ? R.createElement("button", { type: "button", className: "de-ghost-btn", onClick: function () { setMode("write"); setRes(null); setValue(""); } }, "أكتبها بنفسي") : null
    );
  } else {
    actions = R.createElement(
      "div",
      { className: "de-write-actions" },
      R.createElement("button", { type: "button", className: "de-primary-btn", onClick: res ? function () { if (props.onNext) props.onNext(); } : checkWrite }, res ? "التالي" : "صحّح"),
      res
        ? null
        : R.createElement("button", { type: "button", className: "de-ghost-btn", onClick: reveal }, "وريني الإجابة"),
      res
        ? null
        : R.createElement("button", { type: "button", className: "de-ghost-btn", onClick: function () { setMode("pick"); setRes(null); } }, "اختيارات بدل الكتابة")
    );
  }

  return R.createElement(
    R.Fragment,
    null,
    R.createElement("div", { className: "de-v3-task" }, __deTaskLabels[modeNow] || "تمرين"),
    prompt,
    body,
    feedback,
    actions
  );
}

/* ---------- the review: only what is due, and you have to produce it ---------- */
function __deProdBuild() {
  var due = __deSrsDue("all");
  var ids = [];
  for (var i = 0; i < due.length; i++) ids.push(due[i].id);
  return { date: __deTodayStr(), ids: ids, pos: 0, right: 0, wrong: 0, misses: {}, done: false };
}
function __deProdLoad() {
  var o = __deLsObj("de.prod.v1");
  if (o && o.date === __deTodayStr() && Array.isArray(o.ids) && o.ids.length && !o.done && (o.pos || 0) < o.ids.length) {
    return { date: o.date, ids: o.ids, pos: o.pos || 0, right: o.right || 0, wrong: o.wrong || 0, misses: o.misses && typeof o.misses === "object" ? o.misses : {}, done: false };
  }
  return __deProdBuild();
}

function __deReview() {
  var R = __deReact;
  var app = Ie();
  __deUseSrs();
  var sp = R.useState(function () { return __deProdLoad(); });
  var sess = sp[0], setSess = sp[1];

  R.useEffect(function () { __deLsSet("de.prod.v1", sess); }, [sess]);

  var ids = sess.ids || [];
  var pos = Math.min(sess.pos || 0, ids.length);
  var curId = pos < ids.length ? ids[pos] : null;
  var item = curId ? Ei.get(curId) : null;
  var stats = __deSrsStats();
  var total = ids.length;

  /* a card whose word vanished from the content must not block the queue */
  R.useEffect(function () {
    if (curId && !Ei.get(curId)) setSess(function (p) { return Object.assign({}, p, { pos: (p.pos || 0) + 1 }); });
  }, [curId]);

  var grade = function (ok, quality) {
    if (!curId) return;
    var next = { right: sess.right || 0, wrong: sess.wrong || 0, misses: Object.assign({}, sess.misses || {}) };
    __deSrsGrade(curId, ok, quality);
    if (ok) {
      /* a guess from four options is not "known": it only counts when he produced the German */
      if (quality !== "hard") app.markKnown(curId);
      __deWeekBump("right", 1);
      next.right += 1;
    } else {
      app.markMissed(curId);
      __deWeekBump("wrong", 1);
      next.wrong += 1;
      if (!next.misses[curId]) next.misses[curId] = 1;
    }
    setSess(function (p) { return Object.assign({}, p, next); });
  };
  var nextCard = function () {
    setSess(function (p) {
      var list = p.ids.slice(), misses = p.misses || {};
      /* anything he missed comes back once at the end of the session */
      if (misses[p.ids[p.pos]] === 1 && list.indexOf(p.ids[p.pos]) === list.length - 1) {
        misses[p.ids[p.pos]] = 2;
        list.push(p.ids[p.pos]);
      }
      var np = (p.pos || 0) + 1;
      return Object.assign({}, p, { ids: list, pos: np, misses: misses, done: np >= list.length });
    });
  };
  var restart = function () { setSess(__deProdBuild()); };

  var head = R.createElement(
    I,
    { label: "مراجعة النهاردة", heading: true },
    R.createElement(
      "div",
      { className: "de-sess-head" },
      R.createElement(__deRing, { progress: total ? pos / total : 0, size: 52 }),
      R.createElement(
        "div",
        { className: "de-sess-meta" },
        R.createElement("div", { className: "de-sess-step" }, total ? Math.min(pos + 1, total) + " من " + total : "مفيش حاجة مستنية"),
        R.createElement("div", { className: "de-sess-kind" }, item ? __deTaskLabels[__deTaskFor(pos, item)] || "تمرين" : "خلاص")
      )
    ),
    R.createElement(N, null, "المراجعة دي إنتاج مش تعرّف: تكتب الكلمة من معناها، أو تسمعها وتكتبها، أو تقولها بصوتك. الاختيارات موجودة بس كمساعدة.")
  );

  if (!total || !curId || !item) {
    var nextIn = __deSrsNextIn();
    return R.createElement(
      R.Fragment,
      null,
      head,
      R.createElement(
        I,
        { label: sess.done && (sess.right || sess.wrong) ? "خلصت مراجعة النهاردة" : "مفيش حاجة مستنية النهاردة", heading: true },
        R.createElement(V, null,
          sess.done
            ? "تمام. صح " + (sess.right || 0) + " · غلط " + (sess.wrong || 0) + "."
            : "مفيش كلمة مستنية النهاردة، والجدول بيحسب لوحده. الكلمة اللي تغلط فيها ترجع بكرة، واللي تعرفها بتبعد: ٣ أيام، أسبوع، شهر."
        ),
        R.createElement(N, null, nextIn < 0 ? "مفيش كلمة جاية في الجدول دلوقتي." : "أقرب كلمة مستنية هتيجي " + __deDaysText(nextIn) + "."),
        R.createElement(N, null, stats.total ? "الجدول فيه " + __deWordCount(stats.total) + ": " + stats.due + " مستنية النهاردة، " + stats.learning + " في الطريق، و" + stats.mature + " ثبتت." : ""),
        R.createElement("div", { className: "de-quick" },
          R.createElement(on, { to: "/today", className: "de-quick-link" }, "جلسة النهاردة"),
          R.createElement(on, { to: "/korrektur", className: "de-quick-link" }, "صحّح كتابتك"),
          R.createElement(on, { to: "/weak", className: "de-quick-link" }, "الكلمات الضعيفة")
        ),
        sess.done ? R.createElement("div", { className: "de-code-actions" },
          R.createElement("button", { type: "button", className: "de-ghost-btn", onClick: restart }, "ابدأ من الأول")
        ) : null
      )
    );
  }

  return R.createElement(
    R.Fragment,
    null,
    head,
    R.createElement(
      I,
      { label: __deTaskLabels[__deTaskFor(pos, item)] || "تمرين", heading: true },
      R.createElement(N, null, item.levelName + " · " + item.unitTitle + (item.kind === "sentence" ? " · جملة" : "")),
      R.createElement(__deProd, {
        key: curId + "-" + pos,
        item: item,
        mode: __deTaskFor(pos, item),
        onGrade: grade,
        onNext: nextCard
      })
    ),
    sess.right + sess.wrong > 0 ? R.createElement(ns, { value: sess.right, total: sess.right + sess.wrong, label: "صح " + sess.right + " · غلط " + sess.wrong }) : null
  );
}

/* ---------- the daily session, now with production review steps ---------- */
function __deBuildSession3() {
  var w = __deWeekSummary();
  var acc = w.acc;
  var due = __deSrsDue("all");
  var reviewN, newN;
  if (acc === null) { reviewN = 10; newN = 5; }
  else if (acc < 0.6) { reviewN = 12; newN = 3; }
  else if (acc < 0.85) { reviewN = 10; newN = 5; }
  else { reviewN = 8; newN = 7; }
  var steps = [], seen = {}, i, id;
  var rev = due.slice(0, reviewN);
  for (i = 0; i < rev.length; i++) {
    steps.push({ k: "rev", id: rev[i].id, task: __deTaskFor(i, rev[i].it) });
    seen[rev[i].id] = 1;
  }
  var fresh = __deNewWords(newN, seen);
  for (i = 0; i < fresh.length; i++) { steps.push({ k: "new", id: fresh[i] }); seen[fresh[i]] = 1; }
  var words = [];
  for (id in seen) { var it = Ei.get(id); if (it && it.kind === "word") words.push(id); }
  if (__deHasSpeech()) for (i = 0; i < words.length && i < 2; i++) steps.push({ k: "say", id: words[i] });
  for (i = 0; i < words.length && i < 2; i++) steps.push({ k: "write", id: words[i] });
  return { date: __deTodayStr(), steps: steps, pos: 0, done: false, right: 0, wrong: 0, reviewed: rev.length, fresh: fresh.length };
}

function __deToday() {
  var R = __deReact;
  var app = Ie();
  var sp = R.useState(function () { return __deTodayState() || __deBuildSession3(); });
  var sess = sp[0], setSess = sp[1];

  R.useEffect(function () { __deLsSet("de.today.v1", sess); }, [sess]);

  var steps = sess.steps || [];
  var pos = Math.min(sess.pos || 0, steps.length);
  var step = pos < steps.length ? steps[pos] : null;
  var item = step ? Ei.get(step.id) : null;

  var patch = function (p) { setSess(function (prev) { return Object.assign({}, prev, p); }); };
  var bump = function (ok) {
    if (ok === true) patch({ right: (sess.right || 0) + 1 });
    else if (ok === false) patch({ wrong: (sess.wrong || 0) + 1 });
  };
  var moveNext = function () {
    var next = { pos: pos + 1 };
    if (pos + 1 >= steps.length) {
      next.done = true;
      try {
        __deWeekBump("session", 1);
        var raw = __deLsObj("de.review.v1");
        var days = Array.isArray(raw.days) ? raw.days.slice() : [];
        var t = __deTodayStr();
        if (days.indexOf(t) === -1) days = days.concat([t]).slice(-400);
        __deLsSet("de.review.v1", { seen: raw.seen && typeof raw.seen === "object" ? raw.seen : {}, days: days });
      } catch (e) {}
    }
    patch(next);
  };
  var grade = function (ok, quality) {
    if (!__deTapOk()) return;
    if (item) {
      __deSrsGrade(item.id, ok, quality);
      if (ok) { if (quality !== "hard") app.markKnown(item.id); __deWeekBump("right", 1); }
      else { app.markMissed(item.id); __deWeekBump("wrong", 1); }
    }
    bump(ok);
  };
  var newStep = function (known) {
    if (!__deTapOk()) return;
    if (item) {
      __deSrsGrade(item.id, known, known ? "good" : "again");
      if (known) { app.markKnown(item.id); __deWeekBump("right", 1); }
      else { app.markMissed(item.id); __deWeekBump("wrong", 1); }
    }
    bump(known);
    moveNext();
  };

  if (!steps.length) {
    return R.createElement(
      R.Fragment,
      null,
      R.createElement(I, { label: "جلسة النهاردة", heading: true },
        R.createElement(V, null, "مفيش حاجة جاهزة النهاردة: مفيش كلمات مستنية ومفيش كلمات جديدة في المسار."),
        R.createElement(N, null, "جرّب المراجعة أو صحّح كتابتك."),
        R.createElement("div", { className: "de-quick" },
          R.createElement(on, { to: "/review", className: "de-quick-link" }, "المراجعة"),
          R.createElement(on, { to: "/korrektur", className: "de-quick-link" }, "صحّح كتابتك")
        )
      )
    );
  }

  var kindLabel = !step ? "خلصت" : step.k === "rev" ? __deTaskLabels[step.task || __deTaskFor(pos, item)] || "مراجعة" : step.k === "new" ? "كلمة جديدة" : step.k === "say" ? "نطق" : "كتابة";

  var head = R.createElement(
    I,
    { label: "جلسة النهاردة", heading: true },
    R.createElement(
      "div",
      { className: "de-sess-head" },
      R.createElement(__deRing, { progress: pos / steps.length, size: 58 }),
      R.createElement(
        "div",
        { className: "de-sess-meta" },
        R.createElement("div", { className: "de-sess-step" }, Math.min(pos + 1, steps.length) + " من " + steps.length),
        R.createElement("div", { className: "de-sess-kind" }, kindLabel)
      )
    ),
    pos === 0 ? R.createElement(N, null, "الجلسة دي اتبنت من شغلك: مراجعة بإنتاج للكلمات المستنية، وبعدها كلمات جديدة ونطق وكتابة.") : null
  );

  if (sess.done || !step) {
    var nextIn = __deSrsNextIn();
    return R.createElement(
      R.Fragment,
      null,
      head,
      R.createElement(I, { label: "خلصت جلسة النهاردة", heading: true },
        R.createElement(V, null, "تمام. صح " + (sess.right || 0) + " · غلط " + (sess.wrong || 0) + "."),
        R.createElement(N, null, nextIn < 0 ? "مفيش كلمة جاية في الجدول دلوقتي." : "أقرب كلمة مستنية هتيجي " + __deDaysText(nextIn) + "."),
        R.createElement("div", { className: "de-quick" },
          R.createElement(on, { to: "/", className: "de-quick-link" }, "ارجع للرئيسية"),
          R.createElement(on, { to: "/weak", className: "de-quick-link" }, "الكلمات الضعيفة"),
          R.createElement(on, { to: "/arabisch", className: "de-quick-link" }, "أخطاء العربي في الألماني")
        ),
        R.createElement("div", { className: "de-code-actions" },
          R.createElement("button", { type: "button", className: "de-ghost-btn", onClick: function () { setSess(__deBuildSession3()); } }, "جلسة زيادة")
        )
      )
    );
  }

  if (!item) {
    return R.createElement(R.Fragment, null, head,
      R.createElement(I, { label: "خطوة مش موجودة", heading: true },
        R.createElement(N, null, "الكلمة دي مش موجودة في المحتوى."),
        R.createElement("div", { className: "de-code-actions" },
          R.createElement("button", { type: "button", className: "de-primary-btn", onClick: moveNext }, "تخطي")
        )
      )
    );
  }

  var body;
  if (step.k === "rev") {
    body = R.createElement(__deProd, {
      key: step.id + "-r-" + pos,
      item: item,
      mode: step.task || __deTaskFor(pos, item),
      onGrade: grade,
      onNext: moveNext
    });
  } else if (step.k === "new") {
    body = R.createElement(
      R.Fragment,
      null,
      R.createElement(N, null, item.levelName + " · " + item.unitTitle),
      R.createElement("div", { className: "de-card" },
        R.createElement("div", { className: "de-card-de", lang: "de", dir: "ltr" }, item.de),
        R.createElement("div", { className: "de-card-tr", dir: "rtl" }, item.tr),
        R.createElement("div", { className: "de-card-ar" }, item.ar),
        R.createElement("div", { className: "de-pron-say" },
          R.createElement(ne, { text: item.de, label: item.de }),
          R.createElement(Jp, { starred: app.stars.indexOf(item.id) !== -1, onToggle: function () { app.toggleStar(item.id); }, name: item.de })
        )
      ),
      R.createElement("div", { className: "de-review-actions" },
        R.createElement("button", { type: "button", className: "de-review-btn is-know", onClick: function () { newStep(true); } }, "حفظتها"),
        R.createElement("button", { type: "button", className: "de-review-btn is-again", onClick: function () { newStep(false); } }, "لسه مش حفظتها")
      )
    );
  } else if (step.k === "say") {
    body = R.createElement(__deSayStep, { key: step.id + "-say-" + pos, item: item, onNext: function () { bump(null); moveNext(); } });
  } else {
    body = R.createElement(__deWriteCard, {
      key: step.id + "-w-" + pos,
      item: item,
      autoFocus: true,
      onSubmit: function (ok) {
        __deSrsGrade(item.id, ok, ok ? "good" : "again");
        if (ok) { app.markKnown(item.id); __deWeekBump("right", 1); }
        else { app.markMissed(item.id); __deWeekBump("wrong", 1); }
        bump(ok);
      },
      onNext: moveNext
    });
  }

  return R.createElement(R.Fragment, null, head, R.createElement(I, { label: kindLabel, heading: true }, body));
}

/* ================= writing correction: rule based, and it says which rule fired ================= */

var __deTwoWay = { in: 1, an: 1, auf: 1, über: 1, unter: 1, vor: 1, hinter: 1, neben: 1, zwischen: 1 };
var __deMoveVerbs = ("gehe gehst geht gehen ging gingen fahre fährst fährt fahren fuhr fliege fliegst fliegt fliegen laufe läufst läuft laufen komme kommst kommt kommen kam kamst kamen " +
  "stelle stellst stellt stellen legte lege legst legt legen setze setzt setzen hänge hängt hängen bringe bringst bringt bringen werfe wirft werfen springe springt springen steige steigt steigen ziehe ziehst zieht ziehen packe packt packen schicke schickt schicken reise reist reisen einkaufe kaufe ein").split(" ");
var __deStayVerbs = ("bin bist ist sind seid war waren bleibe bleibst bleibt bleiben blieb wohne wohnst wohnt wohnen wohnte arbeite arbeitest arbeitet arbeiten arbeitete " +
  "lerne lernst lernt lernen lernte sitze sitzt sitzen saß stehe stehst steht stehen stand liege liegt liegen lag schlafe schläfst schläft schlafen wartete warte wartet warten " +
  "spiele spielst spielt spielen lese liest lesen esse isst essen trinke trinkst trinkt trinken treffe triffst trifft treffen studiere studierst studiert studieren parke parkt parken koche kochst kocht kochen sehe siehst sieht sehen höre hörst hört hören feiere feiern").split(" ");
var __deMoveSet = {}, __deStaySet = {};
(function () { for (var i = 0; i < __deMoveVerbs.length; i++) __deMoveSet[__deMoveVerbs[i]] = 1; for (i = 0; i < __deStayVerbs.length; i++) __deStaySet[__deStayVerbs[i]] = 1; })();

var __deAuxSeinToHab = { bin: "habe", bist: "hast", ist: "hat", sind: "haben", seid: "habt", war: "hatte", waren: "hatten" };
var __deAuxHabToSein = { habe: "bin", hast: "bist", hat: "ist", haben: "sind", habt: "seid", hatte: "war", hatten: "waren" };
var __deSeinParticiple = ("gegangen gekommen gefahren geflogen gereist gelaufen geschwommen aufgestanden eingeschlafen gestorben geworden geblieben gewesen passiert gefallen " +
  "gestiegen gewachsen angekommen abgefahren mitgekommen umgezogen zurückgekommen eingestiegen ausgestiegen gerannt gesprungen aufgewacht eingestiegen gefahren gefallen gerutscht").split(" ");
var __deHabParticiple = ("gemacht gegessen getrunken gelesen geschrieben gekauft gesehen gelernt gearbeitet gespielt gesagt gehabt genommen gegeben gefunden gehört gesprochen gebraucht " +
  "besucht verstanden gekocht gefragt geantwortet geöffnet gesucht verkauft bezahlt gedacht gewaschen gebracht geholfen getroffen verloren gewonnen erklärt erzählt wiederholt geduscht " +
  "gefrühstückt geschlafen gelacht geweint getanzt gesungen gehofft gewartet funktioniert studiert telefoniert repariert probiert gedruckt geputzt geklingelt gemietet bestellt bezahlt").split(" ");
var __deSeinSet = {}, __deHabSet = {};
(function () { for (var i = 0; i < __deSeinParticiple.length; i++) __deSeinSet[__deSeinParticiple[i]] = 1; for (i = 0; i < __deHabParticiple.length; i++) __deHabSet[__deHabParticiple[i]] = 1; })();

var __deSubordinators = { "dass": 1, "weil": 1, "wenn": 1, "ob": 1, "als": 1, "obwohl": 1, "während": 1, "bevor": 1, "nachdem": 1, "damit": 1, "seitdem": 1, "sobald": 1 };
var __deFinite = ("bin bist ist sind seid habe hast hat haben habt hatte hatten kann kannst können muss musst müssen will willst wollen wird wirst werden werde soll sollen darf dürfen " +
  "mag mögen möchte möchtest gehe gehst geht gehen komme kommst kommt kommen wohne wohnst wohnt wohnen arbeite arbeitest arbeitet arbeiten lerne lernst lernt lernen " +
  "spiele spielst spielt spielen mache machst macht machen sage sagst sagt sagen koche kochst kocht kochen stehe stehst steht stehen fahre fährst fährt fahren " +
  "esse isst trinke trinkst trinkt trinken lese liest liest schreibe schreibst schreibt schreiben sehe siehst sieht sehen nehme nimmst nimmt nehmen gebe gibst gibt geben " +
  "finde findest findet finden brauche brauchst braucht brauchen bleibe bleibst bleibt bleiben heiße heißt heißt kaufe kaufst kauft kaufen suche suchst sucht suchen " +
  "denke denkst denkt denken treffe triffst trifft treffen verstehe verstehst versteht verstehen weiß weißt weiß weiss weisst geht kommt").split(" ");
var __deFiniteSet = {};
(function () { for (var i = 0; i < __deFinite.length; i++) __deFiniteSet[__deFinite[i]] = 1; })();

var __deSepPrefix = "auf an aus ein mit zu ab vor nach fest los zurück weg weiter zusammen statt teil fern her hin bei".split(" ");
var __deSepStem = ("stehe stehst steht stehen rufe rufst ruft rufen kaufe kaufst kauft kaufen komme kommst kommt kommen mache machst macht machen fange fängst fängt fangen " +
  "hole holst holt holen lade lädst lädt laden nehme nimmst nimmt nehmen ziehe ziehst zieht ziehen sehe siehst sieht sehen gehe gehst geht gehen schreibe schreibst schreibt schreiben " +
  "bringe bringst bringt bringen wache wachst wacht wachen schlafe schläfst schläft schlafen packe packst packt packen räume räumst räumt räumen").split(" ");
var __deSepWrongForm = {};
(function () {
  for (var i = 0; i < __deSepPrefix.length; i++) {
    for (var j = 0; j < __deSepStem.length; j++) __deSepWrongForm[__deSepPrefix[i] + __deSepStem[j]] = __deSepPrefix[i] + "|" + __deSepStem[j];
  }
})();
var __deSepPrefixSet = {};
(function () { for (var i = 0; i < __deSepPrefix.length; i++) __deSepPrefixSet[__deSepPrefix[i]] = 1; })();

/* safe umlaut spellings: the ae/oe/ue/ss form is not itself a German word */
var __deUmlautMap = {
  "fur": "für", "uber": "über", "konnen": "können", "konnte": "könnte", "mussen": "müssen", "musste": "müsste",
  "naturlich": "natürlich", "moglich": "möglich", "zuruck": "zurück", "spat": "spät", "gross": "groß", "grosse": "große",
  "grosser": "großer", "grossen": "großen", "heisst": "heißt", "heissen": "heißen", "weiss": "weiß", "weisse": "weiße",
  "strasse": "Straße", "strassen": "Straßen", "worter": "Wörter", "manner": "Männer", "hauser": "Häuser", "bucher": "Bücher",
  "schuler": "Schüler", "schulerin": "Schülerin", "arzte": "Ärzte", "arztin": "Ärztin", "flughafen": "", "langer": "länger",
  "kurzer": "kürzer", "schoner": "schöner", "schonste": "schönste", "glucklich": "glücklich", "personlich": "persönlich",
  "universitat": "Universität", "qualitat": "Qualität", "realitat": "Realität", "moglichkeit": "Möglichkeit",
  "schliesslich": "schließlich", "fruhstuck": "Frühstück", "fruh": "früh", "zurueck": "zurück", "uberall": "überall",
  "ubung": "Übung", "ubungen": "Übungen", "mundlich": "mündlich", "schriftlich": "", "wahlen": "wählen", "zahl": "Zahl",
  "nahe": "nähe", "fahre": "", "jahr": "", "mochte": "möchte", "mochten": "möchten", "konnten": "könnten", "hatten": "hätten",
  "ware": "wäre", "waren": "", "hatte": "", "grosse": "große"
};

function __deLex() {
  var S = __deV3();
  if (S.lex) return S.lex;
  var L = { gender: {}, nouns: {}, umlaut: {} };
  var hard = {
    schule: "die", haus: "das", kino: "das", arbeit: "die", stadt: "die", bahnhof: "der", krankenhaus: "das", supermarkt: "der",
    kuche: "die", küche: "die", zimmer: "das", park: "der", strasse: "die", straße: "die", markt: "der", buro: "das", büro: "das",
    restaurant: "das", bank: "die", arzt: "der", zug: "der", bus: "der", flughafen: "der", universitat: "die", universität: "die",
    bibliothek: "die", schwimmbad: "das", garten: "der", tisch: "der", stuhl: "der", bett: "das", tur: "die", tür: "die",
    fenster: "das", kasse: "die", apotheke: "die", post: "die", bäckerei: "die", backerei: "die", buchhandlung: "die",
    unterricht: "der", kurs: "der", prüfung: "die", prufung: "die", sprache: "die", land: "das", leute: "die", eltern: "die",
    freund: "der", familie: "die", wasser: "das", brot: "das", milch: "die", kaffee: "der", tee: "der", obst: "das", gemüse: "das",
    gemuse: "das", fleisch: "das", zeit: "die", geld: "das", tag: "der", woche: "die", monat: "der", jahr: "das", stunde: "die",
    minute: "die", morgen: "der", abend: "der", nacht: "die", uhr: "die", straßenbahn: "die", fahrrad: "das", auto: "das"
  };
  for (var k in hard) L.gender[k] = hard[k];
  for (var i = 0; i < Nr.length; i++) {
    var de = String(Nr[i].de || "").trim();
    var m = /^(der|die|das)\s+(.+)$/i.exec(de);
    if (!m) continue;
    var art = m[1].toLowerCase();
    var noun = m[2].replace(/\(.*?\)/g, "").replace(/[,;].*$/, "").trim();
    var head = noun.split(/[\s\/]+/)[0].toLowerCase();
    if (!head) continue;
    if (!L.gender[head]) L.gender[head] = art;
    L.nouns[head] = 1;
    var plain = head.replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss");
    if (plain !== head) L.umlaut[plain] = head;
  }
  S.lex = L;
  return L;
}

function __deTokensIn(text, offset) {
  var out = [], re = /[A-Za-zÄÖÜäöüß]+/g, m;
  while ((m = re.exec(text))) out.push({ w: m[0], lc: m[0].toLowerCase(), s: offset + m.index, e: offset + m.index + m[0].length });
  return out;
}
function __deSentencesOf(text) {
  var out = [], start = 0;
  for (var i = 0; i < text.length; i++) {
    if (text[i] === "." || text[i] === "!" || text[i] === "?") {
      out.push({ t: text.slice(start, i), s: start });
      start = i + 1;
    }
  }
  if (start < text.length) out.push({ t: text.slice(start), s: start });
  return out;
}
function __deKeepCase(word, model) {
  if (!model) return word;
  if (model[0] === model[0].toUpperCase()) return word.charAt(0).toUpperCase() + word.slice(1);
  return word;
}
function __deArticleFor(gender, kase) {
  if (kase === "acc") return gender === "der" ? "den" : gender === "die" ? "die" : "das";
  return gender === "der" ? "dem" : gender === "die" ? "der" : "dem";
}

function __deCheck(text) {
  var issues = [];
  var raw = String(text || "");
  if (!raw.trim()) return { issues: [], corrected: "", empty: true };
  var L = __deLex();
  var sentences = __deSentencesOf(raw);

  for (var si = 0; si < sentences.length; si++) {
    var sen = sentences[si];
    var toks = __deTokensIn(sen.t, sen.s);
    var i, j;

    /* ---- 1. haben vs sein with movement and state verbs ---- */
    for (i = 0; i < toks.length; i++) {
      var w = toks[i].lc;
      if (__deAuxHabToSein[w]) {
        for (j = i + 1; j < toks.length && j <= i + 4; j++) {
          if (__deSeinSet[toks[j].lc]) {
            issues.push({
              rule: "haben/sein",
              name: "أفعال الحركة بتاخد sein",
              what: "«" + toks[j].w + "» فعل حركة، فالمساعد بيكون sein مش haben: " + __deKeepCase(__deAuxHabToSein[w], toks[i].w) + ".",
              span: { s: toks[i].s, e: toks[i].e },
              rep: __deKeepCase(__deAuxHabToSein[w], toks[i].w),
              sample: ""
            });
            break;
          }
        }
      } else if (__deAuxSeinToHab[w]) {
        for (j = i + 1; j < toks.length && j <= i + 4; j++) {
          if (__deHabSet[toks[j].lc]) {
            issues.push({
              rule: "haben/sein",
              name: "الفعل ده بياخد haben",
              what: "«" + toks[j].w + "» مش فعل حركة، فالمساعد haben: " + __deKeepCase(__deAuxSeinToHab[w], toks[i].w) + ".",
              span: { s: toks[i].s, e: toks[i].e },
              rep: __deKeepCase(__deAuxSeinToHab[w], toks[i].w)
            });
            break;
          }
        }
      }
    }

    /* ---- 2. accusative vs dative after the two-way prepositions ---- */
    var hasMove = false, hasStay = false;
    for (i = 0; i < toks.length; i++) {
      if (__deMoveSet[toks[i].lc]) hasMove = true;
      if (__deStaySet[toks[i].lc]) hasStay = true;
    }
    var expected = hasMove && !hasStay ? "acc" : hasStay && !hasMove ? "dat" : null;
    if (expected) {
      for (i = 0; i < toks.length - 1; i++) {
        var prep = toks[i].lc;
        var next = toks[i + 1].lc;
        var contraction = { im: "in", ins: "in", am: "an", ans: "an" };
        var basePrep = __deTwoWay[prep] ? prep : contraction[prep] || null;
        if (!basePrep) continue;
        var artTok = __deTwoWay[prep] ? i + 1 : i;
        var art = __deTwoWay[prep] ? next : null;
        if (__deTwoWay[prep] && !art) continue;
        var nounTok = __deTwoWay[prep] ? toks[i + 2] : toks[i + 1];
        if (!nounTok) continue;
        var noun = nounTok.lc;

        if (contraction[prep]) {
          var isDat = prep === "im" || prep === "am";
          var isAcc = prep === "ins" || prep === "ans";
          if (expected === "acc" && isDat) {
            issues.push({
              rule: "الحالة بعد حرف الجر",
              name: "حركة = Akkusativ",
              what: "الفعل هنا حركة، والحرف بعد الحركة بياخد Akkusativ: " + (prep === "im" ? "ins" : "ans") + " مش " + prep + ".",
              span: { s: toks[i].s, e: toks[i].e },
              rep: prep === "im" ? "ins" : "ans"
            });
          } else if (expected === "dat" && isAcc) {
            issues.push({
              rule: "الحالة بعد حرف الجر",
              name: "مكان = Dativ",
              what: "لما بتتكلم عن مكان ثابت الحرف بياخد Dativ: " + (prep === "ins" ? "im" : "am") + ".",
              span: { s: toks[i].s, e: toks[i].e },
              rep: prep === "ins" ? "im" : "am"
            });
          }
          continue;
        }

        if (!/^(der|die|das|den|dem|ein|eine|einen|einem|einer|mein|meine|meinen|meinem|meiner|dein|deine|deinen|deinem|deiner|sein|seine|seinen|seinem|seiner|ihr|ihre|ihren|ihrem|ihrer|kein|keine|keinen|keinem|keiner|dieser|diese|dieses|diesem|diesen)$/.test(art)) continue;

        var gender = L.gender[noun] || null;
        if (!gender) {
          /* the observed article often gives the gender away */
          if (art === "der") gender = "die";
          else if (art === "dem") gender = null;
          else if (art === "die") gender = "die";
          else if (art === "den") gender = "der";
          else if (art === "das") gender = "das";
        }
        var wantArt = gender ? __deArticleFor(gender, expected) : null;
        if (!wantArt) {
          var needCase = expected === "acc" ? "Akkusativ" : "Dativ";
          if ((expected === "acc" && (art === "der" || art === "dem")) || (expected === "dat" && (art === "die" || art === "den" || art === "das"))) {
            issues.push({
              rule: "الحالة بعد حرف الجر",
              name: "حالة غلط بعد «" + basePrep + "»",
              what: "بعد «" + basePrep + "» هنا المفروض " + needCase + "، وانت كتبت " + art + ". (مش متأكد من جنس الاسم عشان أديك الشكل الصح.)",
              span: { s: toks[artTok].s, e: toks[artTok].e },
              rep: null
            });
          }
          continue;
        }
        if (art !== wantArt) {
          issues.push({
            rule: "الحالة بعد حرف الجر",
            name: expected === "acc" ? "حركة = Akkusativ" : "مكان = Dativ",
            what: "«" + nounTok.w + "» " + (gender === "der" ? "مذكر" : gender === "die" ? "مؤنث" : "محايد") + "، وبعد «" + basePrep + "» في حالة " + (expected === "acc" ? "الحركة" : "المكان") + " الأداة بتكون " + wantArt + " مش " + art + ".",
            span: { s: toks[artTok].s, e: toks[artTok].e },
            rep: wantArt
          });
        }
      }
    }

    /* ---- 3. the verb goes to the end after dass / weil / wenn / ob ---- */
    for (i = 0; i < toks.length; i++) {
      if (!__deSubordinators[toks[i].lc]) continue;
      var rest = toks.slice(i + 1);
      if (rest.length < 2) continue;
      var vIdx = -1;
      for (j = 0; j < rest.length; j++) {
        if (__deFiniteSet[rest[j].lc]) { vIdx = j; break; }
      }
      if (vIdx === -1) continue;
      if (vIdx === rest.length - 1) continue; /* already last: nothing to flag */
      var verbTok = rest[vIdx];
      var tail = rest.slice(vIdx + 1);
      /* only flag when there is a real word after the verb, not just punctuation */
      if (!tail.length) continue;
      var fixed = rest.slice(0, vIdx).map(function (t) { return t.w; }).concat(tail.map(function (t) { return t.w; })).concat([verbTok.w]).join(" ");
      issues.push({
        rule: "مكان الفعل",
        name: "بعد «" + toks[i].w + "» الفعل بيروح الآخر",
        what: "«" + toks[i].w + "» بتحوّل الجملة لترتيب تاني: الفعل المصرّف بيقف في آخر الجملة. الترتيب الصح: " + toks[i].w + " " + fixed + ".",
        span: { s: rest[0].s, e: tail[tail.length - 1].e },
        rep: fixed
      });
      break;
    }

    /* ---- 4. separable verbs ---- */
    for (i = 0; i < toks.length; i++) {
      var joined = __deSepWrongForm[toks[i].lc];
      if (joined) {
        var parts = joined.split("|");
        var clauseEnd = toks[toks.length - 1].e;
        issues.push({
          rule: "الفعل المنفصل",
          name: "الفعل المنفصل بيتقسم",
          what: "«" + toks[i].w + "» فعل منفصل: الجزء المصرّف في مكانه، وحرف الفصل («" + parts[0] + "») بيروح آخر الجملة.",
          span: { s: toks[i].s, e: toks[i].e },
          rep: parts[1],
          append: { at: clauseEnd, text: " " + parts[0] }
        });
        continue;
      }
      if (__deSepPrefixSet[toks[i + 1] && toks[i + 1].lc] && __deFiniteSet[toks[i].lc] && toks[i + 2]) {
        var prefix = toks[i + 1];
        issues.push({
          rule: "الفعل المنفصل",
          name: "حرف الفصل بيروح آخر الجملة",
          what: "حرف الفصل «" + prefix.w + "» مكانه آخر الجملة، مش بعد الفعل.",
          span: { s: toks[i].s, e: prefix.e },
          rep: toks[i].w,
          append: { at: toks[toks.length - 1].e, text: " " + prefix.w }
        });
      }
    }

    /* ---- 5. German nouns take a capital letter ---- */
    var determiners = { der: 1, die: 1, das: 1, den: 1, dem: 1, des: 1, ein: 1, eine: 1, einen: 1, einem: 1, einer: 1, mein: 1, meine: 1, meinen: 1, meinem: 1, meiner: 1, dein: 1, deine: 1, deinen: 1, deinem: 1, sein: 1, seine: 1, seinen: 1, seinem: 1, ihr: 1, ihre: 1, ihren: 1, ihrem: 1, unser: 1, unsere: 1, keinen: 1, keine: 1, kein: 1, keinem: 1, dieser: 1, diese: 1, dieses: 1, diesem: 1, diesen: 1 };
    var noCap = { essen: 1, trinken: 1, arbeiten: 1, lernen: 1, spielen: 1, fahren: 1, laufen: 1, schwimmen: 1, kochen: 1, schlafen: 1, wohnen: 1, suchen: 1, lesen: 1, schreiben: 1, sprechen: 1, gehen: 1, kommen: 1, machen: 1, kaufen: 1, sagen: 1, finden: 1, denken: 1, leben: 1, sein: 1, haben: 1, werden: 1, bleiben: 1, gut: 1, neu: 1, alt: 1, jung: 1, klein: 1, groß: 1, schnell: 1, langsam: 1, warm: 1, kalt: 1, schön: 1, teuer: 1, billig: 1, richtig: 1, falsch: 1, frei: 1, offen: 1 };
    for (i = 1; i < toks.length; i++) {
      if (!determiners[toks[i - 1].lc]) continue;
      if (toks[i].w[0] !== toks[i].w[0].toLowerCase()) continue;
      if (!L.nouns[toks[i].lc] || noCap[toks[i].lc]) continue;
      issues.push({
        rule: "حرف كبير",
        name: "الأسماء الألمانية بحرف كبير",
        what: "«" + toks[i].w + "» اسم، وكل الأسماء في الألماني بتبدأ بحرف كبير.",
        span: { s: toks[i].s, e: toks[i].e },
        rep: toks[i].w.charAt(0).toUpperCase() + toks[i].w.slice(1)
      });
    }

    /* ---- 6. ä ö ü ß written as ae oe ue ss ---- */
    for (i = 0; i < toks.length; i++) {
      var lc = toks[i].lc;
      if (!/ae|oe|ue|ss/.test(lc)) continue;
      var fix = __deUmlautMap[lc] || L.umlaut[lc];
      if (!fix || fix === lc) continue;
      if (L.nouns[fix.toLowerCase()] === undefined && !__deUmlautMap[lc]) continue;
      issues.push({
        rule: "الحروف المنقوطة",
        name: "ä / ö / ü / ß مش ae / oe / ue / ss",
        what: "«" + toks[i].w + "» بتتكتب «" + fix + "».",
        span: { s: toks[i].s, e: toks[i].e },
        rep: __deKeepCase(fix, toks[i].w)
      });
    }
  }

  /* drop duplicates on the same span, and build the corrected sentence */
  var seen = {}, clean = [];
  for (var q = 0; q < issues.length; q++) {
    var key = issues[q].span.s + ":" + issues[q].span.e + ":" + issues[q].rule;
    if (seen[key]) continue;
    seen[key] = 1;
    clean.push(issues[q]);
  }
  clean.sort(function (a, b) { return a.span.s - b.span.s; });
  var corrected = raw, appended = [];
  for (q = clean.length - 1; q >= 0; q--) {
    if (clean[q].rep) corrected = corrected.slice(0, clean[q].span.s) + clean[q].rep + corrected.slice(clean[q].span.e);
    if (clean[q].append) appended.push(clean[q].append);
  }
  for (q = 0; q < appended.length; q++) corrected = corrected.slice(0, appended[q].at) + appended[q].text + corrected.slice(appended[q].at);
  return { issues: clean, corrected: corrected, empty: false };
}

/* ================= the correction screen ================= */
var __deCorrSamples = [
  "Ich habe nach Hause gegangen",
  "Ich gehe in der Schule",
  "Ich glaube dass er ist krank",
  "Ich aufstehe um sieben Uhr",
  "Ich lerne in die Schule",
  "Wir haben gestern nach Berlin gefahren",
  "Ich gehe in die schule"
];

function __deKorrektur() {
  var R = __deReact;
  var tp = R.useState(""), text = tp[0], setText = tp[1];
  var rp = R.useState(null), res = rp[0], setRes = rp[1];

  var run = function (value) {
    var v = typeof value === "string" ? value : text;
    if (!String(v).trim()) return;
    setRes(__deCheck(v));
  };

  var issueCard = function (iss, i) {
    return R.createElement(
      "div",
      { className: "de-corr-issue", key: i },
      R.createElement("div", { className: "de-corr-rule" }, iss.name),
      R.createElement("div", { className: "de-corr-what" }, iss.what),
      iss.rep ? R.createElement("div", { className: "de-corr-fix", lang: "de", dir: "ltr" }, iss.rep) : null
    );
  };

  return R.createElement(
    R.Fragment,
    null,
    R.createElement(
      I,
      { label: "صحّح كتابتك", heading: true },
      R.createElement(V, null, "اكتب جملة ألمانية زي ما هي في دماغك، والتطبيق يقولك الغلطة بالاسم: المساعد، الحالة، مكان الفعل، الفعل المنفصل، الحرف الكبير، والحروف المنقوطة."),
      R.createElement(N, null, "ده مصحح بقواعد مكتوبة، مش مترجم ولا ذكاء اصطناعي. بيعلم على اللي قواعده بتعرفه بس، ولو ملقاش حاجة بيقولك إنه ملقاش، مش بيقول «فيه غلطة» وهو مش عارفها."),
      R.createElement("textarea", {
        className: "de-code-box de-corr-box",
        dir: "ltr",
        lang: "de",
        rows: 3,
        placeholder: "Ich habe nach Hause gegangen",
        value: text,
        onChange: function (ev) { setText(ev.target.value); }
      }),
      R.createElement("div", { className: "de-code-actions" },
        R.createElement("button", { type: "button", className: "de-primary-btn", onClick: function () { run(); } }, "صحّح"),
        R.createElement("button", { type: "button", className: "de-ghost-btn", onClick: function () { setText(""); setRes(null); } }, "امسح")
      )
    ),
    res
      ? R.createElement(
          I,
          { label: res.issues.length ? "النتيجة" : "مفيش قاعدة اتفعلت", heading: true },
          res.issues.length
            ? R.createElement(R.Fragment, null,
                R.createElement(N, null, __deWordCount(res.issues.length) + " محتاجة تصليح."),
                res.issues.map(issueCard),
                res.corrected && res.corrected !== text
                  ? R.createElement("div", { className: "de-corr-corrected" },
                      R.createElement("div", { className: "de-context" }, "الجملة بعد التصليح:"),
                      R.createElement("div", { className: "de-corr-fixed", lang: "de", dir: "ltr" }, res.corrected),
                      R.createElement("div", { className: "de-pron-say" }, R.createElement(ne, { text: res.corrected, label: "الجملة" }))
                    )
                  : null
              )
            : R.createElement(R.Fragment, null,
                R.createElement(V, null, "مفيش قاعدة من قواعد المصحح اتفعلت على الجملة دي."),
                R.createElement(N, null, "ده مش معناه إن الجملة سليمة ١٠٠٪. المصحح بيعرف: المساعد (haben/sein)، الحالة بعد حروف الجر، مكان الفعل بعد dass/weil/wenn، الفعل المنفصل، الأسماء بحرف كبير، والحروف المنقوطة. أي غلطة برة الستة دول مش هيشوفها."),
                R.createElement("div", { className: "de-pron-say" }, R.createElement(ne, { text: text, label: "الجملة" }))
              )
        )
      : null,
    R.createElement(
      I,
      { label: "جرّب جملة من دول", heading: true },
      R.createElement(N, null, "دوس على جملة فيها غلطة مقصودة وشوف المصحح بيعمل إيه."),
      R.createElement("div", { className: "de-corr-samples" },
        __deCorrSamples.map(function (s, i) {
          return R.createElement("button", {
            key: i, type: "button", className: "de-corr-sample", lang: "de", dir: "ltr",
            onClick: function () { setText(s); run(s); }
          }, s);
        })
      )
    ),
    R.createElement(
      I,
      { label: "عايز القاعدة نفسها؟", heading: true },
      R.createElement("div", { className: "de-quick" },
        R.createElement(on, { to: "/arabisch", className: "de-quick-link" }, "أخطاء العربي في الألماني")
      )
    )
  );
}

/* ================= أخطاء العربي في الألماني ================= */
function __deAeModules() {
  var S = __deV3();
  if (S.ae) return S.ae;
  S.ae = [
    {
      id: "artikel",
      title: "الأدوات والجنس: der / die / das",
      sub: "أصعب حاجة في الألماني لمين لغته عربي، لأن العربي مافيهوش جنس للأداة.",
      why: "في العربي «البيت» و«المدرسة» مالهمش جنس نحوي بيفرق في الكلام. في الألماني كل اسم ليه جنس، والأداة بتتغير معاه، وبتتغير تاني مع الحالة. يعني غلطة الجنس بتجر وراها غلطة في الأداة في كل جملة.",
      rules: [
        { h: "قاعدة -ung / -heit / -keit / -schaft", b: "كل الكلمات اللي بتخلص باللواحق دي مؤنث (die).", ex: "die Wohnung · die Freiheit · die Möglichkeit · die Freundschaft", exTr: "دي ڤونونج · دي فرايهايت · دي مورشكيت · دي فرويندشافت" },
        { h: "قاعدة -tion / -tät / -ie / -ik", b: "مؤنث كمان.", ex: "die Information · die Universität · die Familie · die Musik", exTr: "دي إنفورماتسيون · دي أونيڤرزيتيت · دي فاميلي · دي موزيك" },
        { h: "قاعدة -chen / -lein / -ment / -um", b: "محايد (das). حتى لو الكلمة أصلها مؤنث: das Mädchen.", ex: "das Mädchen · das Fräulein · das Dokument · das Museum", exTr: "داس ميدشن · داس فرويلاين · داس دوكومنت · داس موزيوم" },
        { h: "قاعدة -er / -ling / -or", b: "غالبًا مذكر (der)، خصوصًا اللي معناها شخص أو آلة.", ex: "der Lehrer · der Frühling · der Motor", exTr: "دير ليرر · دير فروهلينج · دير موتور" },
        { h: "الأيام والشهور والفصول", b: "كلها مذكر (der).", ex: "der Montag · der Januar · der Sommer", exTr: "دير مونتاج · دير يانوار · دير زومر" },
        { h: "اللي مفيش له قاعدة", b: "بيتحفظ بالكلمة نفسها. ماتحفظش «Schule» لوحدها، احفظ «die Schule».", ex: "die Schule · das Haus · der Bahnhof", exTr: "دي شوله · داس هاوس · دير بانهوف" }
      ],
      drills: [
        { kind: "pick", q: "die Wohnung — ليه مؤنث؟", options: ["لأنها بتخلص بـ -ung", "لأنها بتخلص بـ -er", "مفيش سبب، دي شاذة"], answerIdx: 0, why: "لواحق زي -ung و-heit و-keit بتخلي الكلمة مؤنث دايمًا." },
        { kind: "pick", q: "إيه الأداة الصح: ___ Mädchen", options: ["der", "die", "das"], answerIdx: 2, why: "-chen بتخلي الكلمة محايدة، حتى لو المعنى بنت." },
        { kind: "pick", q: "إيه الأداة الصح: ___ Universität", options: ["der", "die", "das"], answerIdx: 1, why: "-tät مؤنث." },
        { kind: "pick", q: "إيه الأداة الصح: ___ Bahnhof", options: ["der", "die", "das"], answerIdx: 0, why: "Bahnhof مذكر، زي Hof. الكلمات المركبة بتاخد جنس آخر جزء." },
        { kind: "pick", q: "إيه الأداة الصح: ___ Frühling", options: ["der", "die", "das"], answerIdx: 0, why: "-ling غالبًا مذكر." },
        { kind: "pick", q: "إيه الأداة الصح: ___ Dokument", options: ["der", "die", "das"], answerIdx: 2, why: "-ment محايد." },
        { kind: "pick", q: "إيه الأداة الصح: ___ Freundschaft", options: ["der", "die", "das"], answerIdx: 1, why: "-schaft مؤنث." },
        { kind: "type", q: "اكتب الكلمة كاملة بأداتها: «المدرسة»", hint: "مؤنث", answer: "die Schule", why: "die Schule. احفظ الأداة مع الكلمة من أول يوم." },
        { kind: "type", q: "اكتب الكلمة كاملة بأداتها: «البيت»", hint: "محايد", answer: "das Haus", why: "das Haus." },
        { kind: "type", q: "اكتب الكلمة كاملة بأداتها: «المحطة»", hint: "مذكر", answer: "der Bahnhof", why: "der Bahnhof." },
        { kind: "pick", q: "في الكلمات المركبة زي Kindergarten، جنس الكلمة بييجي من:", options: ["أول جزء", "آخر جزء", "مفيش قاعدة"], answerIdx: 1, why: "آخر جزء هو اللي بيحدد الجنس: der Garten ← der Kindergarten." },
        { kind: "type", q: "اكتب كلمة «الشقة» بأداتها", hint: "بتخلص بـ -ung", answer: "die Wohnung", why: "die Wohnung، وكل -ung مؤنث." }
      ]
    },
    {
      id: "faelle",
      title: "الحالات: Nominativ / Akkusativ / Dativ",
      sub: "العربي بيفرق بين الفاعل والمفعول بالحركات أو بترتيب الكلام، الألماني بيفرق بالأداة.",
      why: "«أحمد شاف محمد» في العربي الترتيب بيحدد مين شاف مين. في الألماني الترتيب مرن، والأداة هي اللي بتقول مين الفاعل ومين المفعول: Der Mann sieht den Hund مش زي Der Hund sieht den Mann. لو الأداة غلط، المعنى بيقلب.",
      rules: [
        { h: "الأداة المعرفة في التلات حالات", b: "مذكر: der ← den ← dem. مؤنث: die ← die ← der. محايد: das ← das ← dem. جمع: die ← die ← den (+ n في آخر الاسم).", ex: "der Mann · den Mann · dem Mann", exTr: "دير مان · دين مان · ديم مان" },
        { h: "Akkusativ: المفعول المباشر", b: "اللي بيقع عليه الفعل، وبعد الحروف: durch, für, gegen, ohne, um, bis, entlang.", ex: "Ich sehe den Mann. Das ist für dich.", exTr: "إش زيه دين مان · داس إست فور ديش" },
        { h: "Dativ: اللي بياخد dative", b: "بعد الحروف: mit, nach, bei, aus, von, zu, seit, gegenüber. وبعد أفعال: helfen, danken, gefallen, gehören, passen, schmecken, antworten, gratulieren, folgen.", ex: "Ich helfe dem Mann. Ich fahre mit dem Bus.", exTr: "إش هيلفه ديم مان · إش فارِه مِت ديم بوس" },
        { h: "حروف بتاخد الحالتين", b: "in, an, auf, über, unter, vor, hinter, neben, zwischen: حركة ← Akkusativ، مكان ثابت ← Dativ.", ex: "Ich gehe in die Schule. Ich bin in der Schule.", exTr: "إش جيه إن دي شوله · إش بين إن دير شوله" },
        { h: "الأفعال اللي بتاخد dative غريبة على العربي", b: "helfen (أساعد) وdanken (أشكر) وgefallen (يعجب) مفعولها dative مش accusative.", ex: "Das Buch gefällt mir.", exTr: "داس بوش جيفيلت مير" }
      ],
      drills: [
        { kind: "pick", q: "Ich sehe ___ Mann.", options: ["der", "den", "dem"], answerIdx: 1, why: "المفعول المباشر = Akkusativ، والمذكر بيبقى den." },
        { kind: "pick", q: "Ich helfe ___ Frau.", options: ["die", "der", "den"], answerIdx: 1, why: "helfen بياخد Dativ، والمؤنث في Dativ بيبقى der." },
        { kind: "pick", q: "Ich fahre mit ___ Bus.", options: ["der", "den", "dem"], answerIdx: 2, why: "mit حرف Dativ دايمًا، والمذكر بيبقى dem." },
        { kind: "pick", q: "Ich gehe in ___ Schule.", options: ["die", "der", "dem"], answerIdx: 0, why: "gehen حركة، فـ in بياخد Akkusativ: die Schule." },
        { kind: "pick", q: "Ich bin in ___ Schule.", options: ["die", "der", "dem"], answerIdx: 1, why: "sein مكان ثابت، فـ in بياخد Dativ، والمؤنث بيبقى der." },
        { kind: "pick", q: "Das Buch gefällt ___.", options: ["mich", "mir"], answerIdx: 1, why: "gefallen بياخد Dativ: mir." },
        { kind: "pick", q: "Ich danke ___ für die Hilfe.", options: ["dich", "dir"], answerIdx: 1, why: "danken بياخد Dativ: dir." },
        { kind: "pick", q: "Das Geschenk ist für ___ (أنا).", options: ["mich", "mir"], answerIdx: 0, why: "für حرف Akkusativ: mich." },
        { kind: "type", q: "كمّل: Ich sehe ___ Hund. (الكلب، مذكر)", hint: "Akkusativ مذكر", answer: "den", why: "den Hund." },
        { kind: "type", q: "كمّل: Ich fahre mit ___ Zug. (القطار، مذكر)", hint: "mit = Dativ", answer: "dem", why: "mit dem Zug." },
        { kind: "type", q: "كمّل: Ich gehe in ___ Stadt. (المدينة، مؤنث)", hint: "حركة = Akkusativ", answer: "die", why: "in die Stadt." },
        { kind: "type", q: "كمّل: Ich wohne in ___ Stadt. (المدينة، مؤنث)", hint: "مكان = Dativ", answer: "der", why: "in der Stadt." }
      ]
    },
    {
      id: "position",
      title: "مكان الفعل في الجملة",
      sub: "العربي بيبدأ بالفعل لو حب، الألماني بيحكم على الفعل مكانه.",
      why: "في العربي «بكرة هروح المدرسة» عادي. في الألماني الفعل المصرّف بيقف تاني عنصر في الجملة الرئيسية دايمًا، ولو بعد weil أو dass بيروح آخر الجملة. دي أكتر غلطة بتفضح العربي.",
      rules: [
        { h: "الفعل التاني", b: "في الجملة الرئيسية الفعل المصرّف هو العنصر التاني، مش الأول.", ex: "Ich gehe heute in die Schule.", exTr: "إش جيه هويته إن دي شوله" },
        { h: "لو بدأت بزمن أو مكان", b: "الفعل بيفضل التاني، والفاعل بييجي بعده.", ex: "Heute gehe ich in die Schule.", exTr: "هويته جيه إش إن دي شوله" },
        { h: "بعد dass / weil / wenn / ob / obwohl", b: "الفعل المصرّف بيروح آخر الجملة.", ex: "Ich glaube, dass er krank ist.", exTr: "إش جلاوبه داس إير كرانك إست" },
        { h: "الأفعال المساعدة والموّدال", b: "المصرّف في المكان التاني، والمصدر آخر الجملة.", ex: "Ich muss heute arbeiten.", exTr: "إش موس هويته أربايتن" },
        { h: "الفعل المنفصل", b: "الجزء المصرّف تاني، وحرف الفصل آخر الجملة.", ex: "Ich stehe um sieben Uhr auf.", exTr: "إش شتيه أوم زيبن أور أوف" },
        { h: "ترتيب الزمن والمكان", b: "الزمن قبل الطريقة قبل المكان (TMP).", ex: "Ich fahre morgen mit dem Bus nach Berlin.", exTr: "إش فارِه مورجن مِت ديم بوس ناخ بيرلين" }
      ],
      drills: [
        { kind: "pick", q: "إيه الترتيب الصح؟", options: ["Heute ich gehe in die Schule.", "Heute gehe ich in die Schule.", "Heute gehe in die Schule ich."], answerIdx: 1, why: "بدأت بـ Heute، فالفعل بيقف تاني والفاعل بعده." },
        { kind: "pick", q: "إيه الترتيب الصح بعد weil؟", options: ["weil ich krank bin", "weil ich bin krank", "weil bin ich krank"], answerIdx: 0, why: "بعد weil الفعل المصرّف آخر الجملة." },
        { kind: "pick", q: "إيه الترتيب الصح؟", options: ["Ich glaube, dass er ist krank.", "Ich glaube, dass er krank ist.", "Ich glaube, dass ist er krank."], answerIdx: 1, why: "بعد dass الفعل آخر الجملة." },
        { kind: "pick", q: "إيه الترتيب الصح للفعل المنفصل؟", options: ["Ich aufstehe um sieben Uhr.", "Ich stehe um sieben Uhr auf.", "Ich stehe auf um sieben Uhr."], answerIdx: 1, why: "الجزء المصرّف تاني، وحرف الفصل (auf) آخر الجملة." },
        { kind: "pick", q: "إيه الترتيب الصح مع الفعل الموّدال؟", options: ["Ich muss heute arbeiten.", "Ich muss arbeiten heute.", "Ich heute muss arbeiten."], answerIdx: 0, why: "المصرّف تاني، والمصدر آخر الجملة." },
        { kind: "pick", q: "ترتيب الزمن والمكان:", options: ["Ich fahre nach Berlin morgen mit dem Bus.", "Ich fahre morgen mit dem Bus nach Berlin.", "Ich fahre mit dem Bus morgen nach Berlin."], answerIdx: 1, why: "الزمن ← الطريقة ← المكان." },
        { kind: "pick", q: "«بكرة الصبح بروح الشغل» بالألماني:", options: ["Morgen früh ich fahre zur Arbeit.", "Morgen früh fahre ich zur Arbeit.", "Morgen früh fahren ich zur Arbeit."], answerIdx: 1, why: "الفعل تاني بعد الزمن، والفاعل بعده." },
        { kind: "type", q: "رتّب: (weil) ich / keine Zeit / habe → اكتب الجملة كاملة", hint: "الفعل في الآخر", answer: "weil ich keine Zeit habe", why: "weil ich keine Zeit habe." },
        { kind: "type", q: "رتّب: (dass) er / heute / kommt → اكتب الجملة كاملة", hint: "الفعل في الآخر", answer: "dass er heute kommt", why: "dass er heute kommt." },
        { kind: "type", q: "اكتب: «أنا بصحى الساعة سبعة» (فعل منفصل)", hint: "aufstehen", answer: "Ich stehe um sieben Uhr auf", why: "Ich stehe um sieben Uhr auf. الجزء المصرّف stehe، وحرف الفصل auf في الآخر." },
        { kind: "pick", q: "الفعل المنفصل anrufen في جملة: «أنا بتصل بأمي»", options: ["Ich rufe meine Mutter an.", "Ich anrufe meine Mutter.", "Ich rufe an meine Mutter."], answerIdx: 0, why: "rufe ... an: حرف الفصل آخر الجملة." },
        { kind: "pick", q: "بعد obwohl، الترتيب الصح:", options: ["obwohl ich müde bin", "obwohl ich bin müde", "obwohl bin ich müde"], answerIdx: 0, why: "كل أدوات الشرط والسبب بتبعت الفعل للآخر." }
      ]
    },
    {
      id: "pb",
      title: "p و b: الحرف اللي العربي مش بيفرّق فيه",
      sub: "العربي فيه «ب» بس. الألماني فيه b وp، والفرق بينهم بيفرق في المعنى.",
      why: "«بابا» و«ب» في العربي مش محتاجين نفس. في الألماني packen (يحزم) وbacken (يخبز) كلمتين مختلفين تمامًا، والفرق حرف واحد. لو نطقت p زي b، الألماني ممكن يسمع كلمة تانية.",
      rules: [
        { h: "p: صوت مهموس مع نفس", b: "زي ما تكون بتطفي شمعة: الشفايف بتقفل وبعدها هوا. حط إيدك قدام بقك وحسّ بالهوا.", ex: "Pizza · Post · Platz · Preis · Problem", exTr: "پيتسا · پوست · پلاتس · پرايس · پروبليم" },
        { h: "b: صوت مجهور من غير نفس", b: "الشفايف بتقفل والحبال الصوتية بتتحرك، ومفيش هوا.", ex: "Buch · Bahnhof · Brot · Blume · Banane", exTr: "بوخ · بانهوف · بروت · بلومه · بانانه" },
        { h: "الفرق بيغيّر المعنى", b: "packen/backen، Paar/Bar، Pass/Bass، Pudding/Bude. لو خبّطت فيهم، الجملة تبقى كوميديا.", ex: "Ich packe die Tasche. Ich backe einen Kuchen.", exTr: "إش باكه دي تاشه · إش باكه آينن كوخن" },
        { h: "p في آخر الكلمة", b: "بعد حرف ساكن أو في الآخر بتبقى مهموسة أكتر: gelb تنطق «جيلپ».", ex: "gelb · halb · Kalb", exTr: "جيلپ · هالپ · كالپ" },
        { h: "b في وسط الكلمة بين حركتين", b: "بتنطق b واضحة: haben, Liebe, oben.", ex: "haben · Liebe · oben", exTr: "هابن · ليبه · أوبن" }
      ],
      drills: [
        { kind: "pick", q: "«أنا بحزم الشنطة»: إيه الفعل الصح؟", options: ["Ich backe die Tasche.", "Ich packe die Tasche."], answerIdx: 1, why: "packen = يحزم، backen = يخبز." },
        { kind: "pick", q: "«أنا بخبز كيكة»:", options: ["Ich backe einen Kuchen.", "Ich packe einen Kuchen."], answerIdx: 0, why: "backen = يخبز." },
        { kind: "dictate", say: "Post", q: "اسمع واكتب الكلمة", answer: "Post", why: "Post بـ p، وهي «البريد»." },
        { kind: "dictate", say: "Brot", q: "اسمع واكتب الكلمة", answer: "Brot", why: "Brot بـ b، وهي «العيش»." },
        { kind: "dictate", say: "Platz", q: "اسمع واكتب الكلمة", answer: "Platz", why: "Platz بـ p." },
        { kind: "dictate", say: "Blume", q: "اسمع واكتب الكلمة", answer: "Blume", why: "Blume بـ b." },
        { kind: "pick", q: "«gelb» آخر حرف بيتنطق:", options: ["b واضحة زي في Baby", "قريبة من p", "مش بيتنطق خالص"], answerIdx: 1, why: "b في آخر الكلمة بعد ساكن بتبقى مهموسة، قريبة من p." },
        { kind: "pick", q: "«Paar» معناها:", options: ["زوج/اتنين", "بار (مكان)", "الاثنين نفس الحاجة"], answerIdx: 0, why: "das Paar = زوج/اتنين، وdie Bar = بار. الفرق حرف." },
        { kind: "dictate", say: "Preis", q: "اسمع واكتب الكلمة", answer: "Preis", why: "Preis = السعر، بـ p." },
        { kind: "dictate", say: "Problem", q: "اسمع واكتب الكلمة", answer: "Problem", why: "Problem = مشكلة، بـ p." },
        { kind: "pick", q: "إيه أسهل طريقة تحس بالفرق؟", options: ["حط إيدك قدام بقك: p فيها هوا، b لأ", "اسمع الكلمة مرتين", "احفظ الكلمات صم"], answerIdx: 0, why: "الاختبار البدني أسرع من الحفظ: p فيها دفعة هوا." },
        { kind: "dictate", say: "Bahnhof", q: "اسمع واكتب الكلمة", answer: "Bahnhof", why: "Bahnhof = محطة القطر، بـ b." }
      ]
    },
    {
      id: "laute",
      title: "أصوات مش موجودة في العربي",
      sub: "ü و ö و ch و z و w و r: العربي مالوش زيهم، وده بيخلي النطق يفضح.",
      why: "العربي فيه ٢٨ صوت، والألماني فيه أصوات تانية. لو نطقتها بالصوت العربي الأقرب، الألماني بيفهمك بصعوبة أو يفهم كلمة تانية. الحل مش «حاول تجتهد»، الحل إنك تعرف مكان لسانك وشفتك.",
      rules: [
        { h: "ü", b: "شفتك زي ما بتقول «و» (مدورة)، ولسانك زي ما بتقول «ي». مش «يو» ولا «أو».", ex: "müde · für · Tür · Bücher", exTr: "موده · فور · تور · بوخر" },
        { h: "ö", b: "شفتك مدورة زي «و»، ولسانك زي «إيه».", ex: "schön · können · hören · Köln", exTr: "شون · كونن · هورن · كولن" },
        { h: "ch بعد i أو e", b: "صوت رفيع زي «ش» بس من غير ما الشفايف تتقدم: ich.", ex: "ich · nicht · mich · Milch", exTr: "إش · نيشت · مِش · ميلش" },
        { h: "ch بعد a/o/u", b: "صوت غليظ من الزور: ach, Buch, Nacht.", ex: "ach · Buch · Nacht · noch", exTr: "آخ · بوخ · ناخت · نوخ" },
        { h: "z = تس", b: "z الألمانية مش «ز»: بتتنطق «تس».", ex: "Zeit · Zug · zehn · Zimmer", exTr: "تسايت · تسوج · تسين · تسيمر" },
        { h: "w = ڤ، v = ف", b: "w بتتنطق ڤ (زي ف بالعربي بس مجهورة)، وv غالبًا ف.", ex: "was · Wasser · Vater · viel", exTr: "ڤاس · ڤاسر · فاتر · فيل" },
        { h: "r", b: "مش ر العربية المكررة: صوت من الزور، وقرب آخر الكلمة بيبقى خفيف جدًا.", ex: "rot · Brot · Vater", exTr: "روت · بروت · فاتا" },
        { h: "sp / st في أول الكلمة", b: "بتتنطق شپ / شت.", ex: "Sport · Stadt · sprechen", exTr: "شپورت · شتات · شپريشن" }
      ],
      drills: [
        { kind: "pick", q: "z في «Zeit» بتتنطق:", options: ["ز", "تس", "س"], answerIdx: 1, why: "z = تس: «تسايت»." },
        { kind: "pick", q: "w في «Wasser» بتتنطق:", options: ["ڤ", "و", "ف"], answerIdx: 0, why: "w = ڤ." },
        { kind: "pick", q: "v في «Vater» بتتنطق:", options: ["ڤ", "ف", "و"], answerIdx: 1, why: "v غالبًا ف: «فاتر»." },
        { kind: "pick", q: "ch في «ich» أقرب لـ:", options: ["خ", "ش خفيفة من غير تدوير الشفايف", "ك"], answerIdx: 1, why: "بعد i/e الصوت رفيع، مش خ." },
        { kind: "pick", q: "ch في «Buch» أقرب لـ:", options: ["خ", "ش", "ك"], answerIdx: 0, why: "بعد a/o/u الصوت غليظ من الزور." },
        { kind: "pick", q: "sp في أول «Sport» بتتنطق:", options: ["سپ", "شپ"], answerIdx: 1, why: "sp في أول الكلمة = شپ." },
        { kind: "pick", q: "ü في «müde»:", options: ["شفايف مدورة + لسان «ي»", "«يو»", "«أو»"], answerIdx: 0, why: "ده الفرق: الشفايف من «و» واللسان من «ي»." },
        { kind: "dictate", say: "Zeit", q: "اسمع واكتب الكلمة", answer: "Zeit", why: "Zeit = وقت، بـ z اللي هي «تس»." },
        { kind: "dictate", say: "Bücher", q: "اسمع واكتب الكلمة", answer: "Bücher", why: "Bücher = كتب. فيها ü وch." },
        { kind: "dictate", say: "schön", q: "اسمع واكتب الكلمة", answer: "schön", why: "schön = جميل. فيها ö." },
        { kind: "dictate", say: "Stadt", q: "اسمع واكتب الكلمة", answer: "Stadt", why: "Stadt = مدينة، st في الأول = شت." },
        { kind: "dictate", say: "Vater", q: "اسمع واكتب الكلمة", answer: "Vater", why: "Vater = أب، v = ف، و-er في الآخر خفيفة." }
      ]
    }
  ];
  return S.ae;
}

function __deAeDrill(props) {
  var R = __deReact;
  var drill = props.drill;
  var speakCtx = Pn();
  var vp = R.useState(""), value = vp[0], setValue = vp[1];
  var rp = R.useState(null), res = rp[0], setRes = rp[1];
  var ip = R.useState(null), picked = ip[0], setPicked = ip[1];

  R.useEffect(function () { setValue(""); setRes(null); setPicked(null); }, [props.index]);

  var submit = function () {
    if (!__deTapOk()) return;
    if (drill.kind === "pick") {
      if (picked === null) return;
      var ok = picked === drill.answerIdx;
      setRes({ ok: ok });
      if (props.onAnswer) props.onAnswer(ok);
      return;
    }
    if (!String(value).trim()) return;
    var good = __deWriteOk(value, drill.answer);
    setRes({ ok: good, typed: String(value) });
    if (props.onAnswer) props.onAnswer(good);
  };

  return R.createElement(
    R.Fragment,
    null,
    R.createElement("div", { className: "de-ae-q" }, drill.q),
    drill.say
      ? R.createElement("div", { className: "de-v3-audio" },
          R.createElement("button", { type: "button", className: "de-primary-btn", onClick: function () { try { speakCtx.speak(drill.say, _t); } catch (e) {} } }, "اسمع"),
          R.createElement("button", { type: "button", className: "de-ghost-btn", onClick: function () { try { speakCtx.speak(drill.say, Yt); } catch (e) {} } }, "أبطأ")
        )
      : null,
    drill.kind === "pick"
      ? R.createElement("div", { className: "de-v3-opts" },
          drill.options.map(function (opt, i) {
            var cls = "de-v3-opt";
            if (picked === i) cls += " is-picked";
            if (res) {
              if (i === drill.answerIdx) cls += " is-right";
              else if (picked === i) cls += " is-wrong";
            }
            return R.createElement("button", { key: i, type: "button", className: cls, onClick: function () { if (!res) setPicked(i); } }, opt);
          })
        )
      : R.createElement("form", { className: "de-write-form", onSubmit: function (ev) { ev.preventDefault(); res ? (props.onNext && props.onNext()) : submit(); } },
          R.createElement("input", {
            className: "de-write-input", type: "text", dir: "ltr", lang: "de", value: value, readOnly: !!res,
            autoComplete: "off", autoCorrect: "off", autoCapitalize: "none", spellCheck: false,
            placeholder: "Deutsch …", onChange: function (ev) { if (!res) setValue(ev.target.value); },
            "aria-label": "إجابتك"
          })
        ),
    res
      ? R.createElement("div", { className: res.ok ? "de-dict-result is-right" : "de-dict-result is-wrong", "aria-live": "polite" },
          R.createElement("div", { className: "de-dict-verdict" }, res.ok ? "صح ✓" : "لأ"),
          res.ok ? null : R.createElement("div", { className: "de-context" }, "الصح: " + (drill.kind === "pick" ? drill.options[drill.answerIdx] : drill.answer)),
          R.createElement("div", { className: "de-context" }, drill.why),
          drill.answer && drill.kind !== "pick" ? R.createElement("div", { className: "de-pron-say" }, R.createElement(ne, { text: drill.answer, label: drill.answer })) : null
        )
      : drill.hint ? R.createElement(N, null, "تلميح: " + drill.hint) : null,
    R.createElement("div", { className: "de-write-actions" },
      R.createElement("button", { type: "button", className: "de-primary-btn", onClick: res ? function () { if (props.onNext) props.onNext(); } : submit }, res ? "التالي" : "تحقق"),
      res ? null : R.createElement("button", { type: "button", className: "de-ghost-btn", onClick: function () { if (props.onSkip) props.onSkip(); } }, "عدّي")
    )
  );
}

function __deArabicErrors() {
  var R = __deReact;
  var mods = __deAeModules();
  var mp = R.useState(""), modId = mp[0], setModId = mp[1];
  var dp = R.useState(0), di = dp[0], setDi = dp[1];
  var cp = R.useState({ right: 0, wrong: 0 }), count = cp[0], setCount = cp[1];

  if (!modId) {
    return R.createElement(
      R.Fragment,
      null,
      R.createElement(I, { label: "أخطاء العربي في الألماني", heading: true },
        R.createElement(V, null, "خمس وحدات في الحاجات اللي بتفضح العربي في الألماني: الأدوات والجنس، الحالات، مكان الفعل، p و b، والأصوات اللي مش في العربي."),
        R.createElement(N, null, "كل وحدة فيها القاعدة، أمثلة بسمعها بصوت ألماني، وتدريبات. الترتيب ده مش اختياري: من غير الأدوات والحالات، كل جملة هتطلع غلط.")
      ),
      R.createElement(I, { label: "اختار وحدة", heading: true },
        mods.map(function (m, i) {
          return R.createElement("button", {
            key: m.id, type: "button", className: "de-ae-mod",
            onClick: function () { setModId(m.id); setDi(0); setCount({ right: 0, wrong: 0 }); }
          },
            R.createElement("span", { className: "de-ae-mod-num" }, String(i + 1)),
            R.createElement("span", { className: "de-ae-mod-body" },
              R.createElement("span", { className: "de-ae-mod-title" }, m.title),
              R.createElement("span", { className: "de-ae-mod-sub" }, m.sub)
            ),
            __deChev()
          );
        })
      ),
      R.createElement(I, { label: "عايز تصحح جملة كاملة؟", heading: true },
        R.createElement("div", { className: "de-quick" },
          R.createElement(on, { to: "/korrektur", className: "de-quick-link" }, "صحّح كتابتك")
        )
      )
    );
  }

  var mod = null;
  for (var i = 0; i < mods.length; i++) if (mods[i].id === modId) mod = mods[i];
  if (!mod) { setModId(""); return null; }
  var drill = mod.drills[di];

  return R.createElement(
    R.Fragment,
    null,
    R.createElement(I, { label: mod.title, heading: true },
      R.createElement(V, null, mod.sub),
      R.createElement(N, null, mod.why),
      R.createElement("div", { className: "de-code-actions" },
        R.createElement("button", { type: "button", className: "de-ghost-btn", onClick: function () { setModId(""); } }, "كل الوحدات")
      )
    ),
    R.createElement(I, { label: "القواعد", heading: true },
      mod.rules.map(function (r, k) {
        return R.createElement("div", { className: "de-ae-rule", key: k },
          R.createElement("div", { className: "de-ae-rule-h" }, r.h),
          R.createElement("div", { className: "de-ae-rule-b" }, r.b),
          R.createElement("div", { className: "de-ae-ex", lang: "de", dir: "ltr" }, r.ex),
          r.exTr ? R.createElement("div", { className: "de-ae-ex-tr" }, r.exTr) : null,
          R.createElement("div", { className: "de-pron-say" }, R.createElement(ne, { text: r.ex.replace(/·/g, ","), label: r.ex }))
        );
      })
    ),
    R.createElement(I, { label: "جرّب نفسك", heading: true },
      R.createElement(N, null, "تدريب " + Math.min(di + 1, mod.drills.length) + " من " + mod.drills.length),
      drill
        ? R.createElement(__deAeDrill, {
            key: mod.id + "-" + di,
            index: di,
            drill: drill,
            onAnswer: function (ok) { setCount(ok ? { right: count.right + 1, wrong: count.wrong } : { right: count.right, wrong: count.wrong + 1 }); __deWeekBump(ok ? "right" : "wrong", 1); },
            onNext: function () { if (di + 1 < mod.drills.length) setDi(di + 1); else setDi(0); },
            onSkip: function () { if (di + 1 < mod.drills.length) setDi(di + 1); else setDi(0); }
          })
        : null,
      count.right + count.wrong > 0 ? R.createElement(ns, { value: count.right, total: count.right + count.wrong, label: "صح " + count.right + " · غلط " + count.wrong }) : null
    )
  );
}

/* ================= home: the new sections in one place ================= */
function __deV3Links() {
  var R = __deReact;
  __deUseSrs();
  var stats = __deSrsStats();
  var link = function (to, title, sub) {
    return R.createElement(on, { to: to, className: "de-v3-link" },
      R.createElement("span", { className: "de-v3-link-body" },
        R.createElement("span", { className: "de-v3-link-title" }, title),
        R.createElement("span", { className: "de-v3-link-sub" }, sub)
      ),
      __deChev()
    );
  };
  return R.createElement(
    I,
    { label: "اللي بنى نفسه من شغلك", heading: true },
    link("/review", "مراجعة النهاردة", stats.due ? __deWordCount(stats.due) + " مستنية · إنتاج مش اختيارات" : "مفيش مستني دلوقتي · الجدول شغال"),
    link("/korrektur", "صحّح كتابتك", "اكتب جملة، والتطبيق يقولك الغلطة بالاسم"),
    link("/arabisch", "أخطاء العربي في الألماني", "أدوات، حالات، مكان الفعل، p و b، وأصوات")
  );
}
function __deHome() {
  var R = __deReact;
  return R.createElement(R.Fragment, null, R.createElement(__deTop, null), R.createElement(__deV3Links, null), R.createElement(nb, null));
}

/* ---------- styles for v3 (same tokens, so dark mode follows) ---------- */
function __deAppStyle3() {
  try {
    if (document.getElementById("de-app-extra-3")) return;
    var style = document.createElement("style");
    style.id = "de-app-extra-3";
    style.textContent = [
      ".de-v3-task{display:inline-block;font-size:12px;font-weight:700;color:var(--ds-teal);border:1px solid var(--ds-teal);border-radius:999px;padding:3px 10px;margin-bottom:8px}",
      ".de-v3-audio{display:flex;gap:8px;margin-top:10px;justify-content:center;flex-wrap:wrap}",
      ".de-v3-audio>*{min-height:44px;padding:0 14px}",
      ".de-v3-opts{display:flex;flex-direction:column;gap:8px;margin-top:12px}",
      ".de-v3-opt{min-height:50px;padding:10px 14px;border-radius:12px;border:1px solid var(--ds-hairline);background:var(--ds-raised);color:var(--ds-ink);font-family:inherit;font-size:17px;font-weight:600;text-align:left;direction:ltr;cursor:pointer}",
      ".de-v3-opt.is-picked{border-color:var(--ds-teal)}",
      ".de-v3-opt.is-right{border-color:var(--ds-teal);background:rgba(46,125,115,.14)}",
      ".de-v3-opt.is-wrong{border-color:var(--ds-red);background:rgba(165,56,42,.14);color:var(--ds-red)}",
      ".de-v3-link{display:flex;align-items:center;gap:12px;padding:13px 14px;border-radius:14px;border:1px solid var(--ds-hairline);background:var(--ds-raised);color:inherit;text-decoration:none;margin-bottom:8px;min-height:64px}",
      ".de-v3-link-body{display:flex;flex-direction:column;gap:3px;flex:1;min-width:0}",
      ".de-v3-link-title{font-weight:700;font-size:16px;color:var(--ds-ink)}",
      ".de-v3-link-sub{font-size:13px;color:var(--ds-ink-2);line-height:1.45}",
      ".de-corr-box{width:100%;box-sizing:border-box;margin-top:10px;padding:12px 14px;border-radius:12px;border:1px solid var(--ds-hairline);background:var(--ds-raised);color:var(--ds-ink);font-family:inherit;font-size:17px;line-height:1.6;text-align:left;direction:ltr;resize:vertical}",
      ".de-corr-issue{border:1px solid var(--ds-hairline);border-left:3px solid var(--ds-red);border-radius:10px;padding:10px 12px;margin-top:10px;background:var(--ds-raised)}",
      ".de-corr-rule{font-size:13px;font-weight:700;color:var(--ds-red);margin-bottom:4px}",
      ".de-corr-what{font-size:15px;color:var(--ds-ink);line-height:1.6}",
      ".de-corr-fix{display:inline-block;margin-top:8px;font-size:16px;font-weight:700;color:var(--ds-teal);border:1px dashed var(--ds-teal);border-radius:8px;padding:3px 8px;direction:ltr}",
      ".de-corr-corrected{margin-top:14px;border-top:1px solid var(--ds-hairline);padding-top:12px}",
      ".de-corr-fixed{font-size:19px;font-weight:700;line-height:1.6;color:var(--ds-ink);direction:ltr;text-align:left;word-break:break-word}",
      ".de-corr-samples{display:flex;flex-direction:column;gap:8px}",
      ".de-corr-sample{min-height:44px;padding:10px 12px;border-radius:10px;border:1px solid var(--ds-hairline);background:var(--ds-raised);color:var(--ds-ink);font-family:inherit;font-size:15px;text-align:left;direction:ltr;cursor:pointer}",
      ".de-ae-mod{display:flex;align-items:center;gap:12px;width:100%;box-sizing:border-box;padding:13px 14px;margin-bottom:8px;border-radius:14px;border:1px solid var(--ds-hairline);background:var(--ds-raised);color:inherit;font-family:inherit;text-align:right;cursor:pointer;min-height:64px}",
      ".de-ae-mod-num{flex:0 0 28px;height:28px;border-radius:999px;background:var(--ds-teal);color:#fff;font-size:14px;font-weight:700;display:flex;align-items:center;justify-content:center}",
      ".de-ae-mod-body{display:flex;flex-direction:column;gap:3px;flex:1;min-width:0}",
      ".de-ae-mod-title{font-weight:700;font-size:16px;color:var(--ds-ink)}",
      ".de-ae-mod-sub{font-size:13px;color:var(--ds-ink-2);line-height:1.45}",
      ".de-ae-rule{border:1px solid var(--ds-hairline);border-radius:12px;padding:12px 14px;margin-bottom:10px;background:var(--ds-raised)}",
      ".de-ae-rule-h{font-size:15px;font-weight:700;color:var(--ds-teal);margin-bottom:5px}",
      ".de-ae-rule-b{font-size:15px;color:var(--ds-ink);line-height:1.65}",
      ".de-ae-ex{margin-top:8px;font-size:16px;font-weight:600;color:var(--ds-ink);direction:ltr;text-align:left;line-height:1.6}",
      ".de-ae-ex-tr{margin-top:3px;font-size:13px;color:var(--ds-ink-2);line-height:1.6}",
      ".de-ae-q{font-size:17px;font-weight:700;color:var(--ds-ink);line-height:1.6;margin-bottom:6px}",
      'html[data-de-theme="dark"] .de-v3-opt,html[data-de-theme="dark"] .de-v3-link,html[data-de-theme="dark"] .de-corr-box,html[data-de-theme="dark"] .de-corr-issue,html[data-de-theme="dark"] .de-corr-sample,html[data-de-theme="dark"] .de-ae-mod,html[data-de-theme="dark"] .de-ae-rule{background:var(--ds-raised);border-color:var(--ds-hairline)}',
      'html[data-de-theme="dark"] .de-v3-opt.is-right{background:rgba(90,190,175,.18)}',
      'html[data-de-theme="dark"] .de-v3-opt.is-wrong{background:rgba(255,122,104,.18)}'
    ].join("");
    (document.head || document.documentElement).appendChild(style);
  } catch (e) {}
}
__deAppStyle3();
