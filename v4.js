/* ===== Added v4: المعلم الذكي (Gemini tutor) ===== */
function __deV4() { return window.__deV4 || (window.__deV4 = {}); }

var __deAiK = { key: "de.ai.key", model: "de.ai.model", chat: "de.ai.chat", level: "de.ai.level", drills: "de.ai.drills", speak: "de.ai.speak" };
var __deAiHost = "https://generativelanguage.googleapis.com/v1beta";

function __deAiGet(k, d) { try { var v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } }
function __deAiPut(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }
function __deAiDrop(k) { try { localStorage.removeItem(k); } catch (e) {} }
function __deAiKey() { return String(__deAiGet(__deAiK.key, "") || "").trim(); }
function __deAiLevel() { var l = __deAiGet(__deAiK.level, "A2"); return /^(A1|A2|B1|B2)$/.test(l) ? l : "A2"; }
function __deAiModelStored() { return String(__deAiGet(__deAiK.model, "") || ""); }
function __deAiSpeakOn() { return __deAiGet(__deAiK.speak, "1") !== "0"; }
function __deAiReadChat() { try { var a = JSON.parse(__deAiGet(__deAiK.chat, "[]")); return Object.prototype.toString.call(a) === "[object Array]" ? a : []; } catch (e) { return []; } }
function __deAiWriteChat(list) { try { __deAiPut(__deAiK.chat, JSON.stringify(list.slice(-30))); } catch (e) {} }
function __deAiReadDrills() { try { var d = JSON.parse(__deAiGet(__deAiK.drills, "null")); return d && d.items && d.items.length ? d : null; } catch (e) { return null; } }
function __deAiWriteDrills(d) { try { if (d) __deAiPut(__deAiK.drills, JSON.stringify(d)); else __deAiDrop(__deAiK.drills); } catch (e) {} }

/* ---------- errors, in plain Egyptian Arabic ---------- */
function __deAiFail(status, detail) {
  var m;
  if (status === 400) m = "جوجل رفض الطلب (400). غالبًا المفتاح فيه حاجة، أو الموديل مش متاح للمفتاح ده.";
  else if (status === 401 || status === 403) m = "المفتاح مرفوض أو مش مفعّل للـ Gemini API (" + status + ").";
  else if (status === 429) m = "عدّيت حد الاستخدام المجاني دلوقتي (429). استنى دقيقة وجرّب تاني.";
  else if (status === 404) m = "الموديل مش موجود على المفتاح ده (404). دوس «دوّر على موديل تاني».";
  else if (status >= 500) m = "سيرفر جوجل مش متاح دلوقتي (" + status + "). جرّب بعد شوية.";
  else m = "مشكلة من جوجل (" + status + ").";
  return { kind: "http", status: status, text: m, detail: String(detail || "").slice(0, 300) };
}
function __deAiErrText(e) {
  if (!e) return "حصلت مشكلة مش معروفة.";
  if (e.text) return e.text;
  return "حصلت مشكلة: " + String(e.message || e).slice(0, 160);
}
function __deAiFetch(url, opts) {
  return fetch(url, opts).then(function (r) {
    return r.text().then(function (t) {
      var j = null;
      try { j = t ? JSON.parse(t) : null; } catch (e) {}
      if (!r.ok) throw __deAiFail(r.status, (j && j.error && j.error.message) || t);
      return j || {};
    });
  }, function () {
    throw { kind: "net", text: "مفيش اتصال بالإنترنت. المعلم محتاج نت؛ باقي التطبيق شغال أوفلاين عادي." };
  });
}

/* ---------- model discovery: never hardcode one model name ---------- */
function __deAiScore(name) {
  var m = /^gemini-(\d+(?:\.\d+)?)/.exec(name);
  var s = m ? parseFloat(m[1]) : 0;
  if (/-flash/.test(name)) s += 0.6;
  if (/-lite/.test(name)) s += 0.1;
  if (/-pro/.test(name)) s -= 0.3;
  if (/preview|exp|experimental/.test(name)) s -= 0.4;
  if (/-tts|image|live|transcribe|embedding|audio/.test(name)) s -= 5;
  return s;
}
var __deAiModelCache = { key: "", list: null };
function __deAiModels(key) {
  if (__deAiModelCache.key === key && __deAiModelCache.list && __deAiModelCache.list.length) return Promise.resolve(__deAiModelCache.list.slice());
  return __deAiFetch(__deAiHost + "/models?pageSize=200", { headers: { "x-goog-api-key": key } }).then(function (d) {
    var ms = (d && d.models) || [], rows = [], i, name, methods, list = [];
    for (i = 0; i < ms.length; i++) {
      name = String(ms[i].name || "").replace(/^models\//, "");
      methods = ms[i].supportedGenerationMethods || [];
      if (!name || name.indexOf("gemini") !== 0) continue;
      if (methods.indexOf("generateContent") === -1) continue;
      rows.push({ n: name, s: __deAiScore(name) });
    }
    rows.sort(function (a, b) { return b.s - a.s; });
    var avail = {}, seen = {}, fallback = ["gemini-3.5-flash", "gemini-3.5-flash-lite", "gemini-3-flash-preview", "gemini-2.5-flash", "gemini-flash-latest", "gemini-flash-lite-latest"], j;
    for (i = 0; i < rows.length; i++) avail[rows[i].n] = 1;
    for (i = 0; i < rows.length && list.length < 4; i++) { list.push(rows[i].n); seen[rows[i].n] = 1; }
    for (j = 0; j < fallback.length && list.length < 8; j++) { if (avail[fallback[j]] && !seen[fallback[j]]) { list.push(fallback[j]); seen[fallback[j]] = 1; } }
    for (i = 0; i < rows.length && list.length < 8; i++) { if (!seen[rows[i].n]) { list.push(rows[i].n); seen[rows[i].n] = 1; } }
    if (!list.length) throw { kind: "nomodel", text: "المفتاح شغال بس مفيش موديل Gemini متاح عليه. جرّب تعمل مفتاح جديد من AI Studio." };
    var stored = __deAiModelStored(), at = list.indexOf(stored);
    if (at > 0) { list.splice(at, 1); list.unshift(stored); }
    __deAiModelCache = { key: key, list: list };
    return list.slice();
  });
}
/* a model can be busy or out of quota: fall back to the next one instead of failing the turn */
function __deAiRun(key, models, sys, contents, asJson) {
  var i = 0;
  var next = function (lastErr) {
    if (i >= models.length) return Promise.reject(lastErr || { kind: "empty", text: "مفيش موديل رد. جرّب تاني بعد شوية." });
    var m = models[i++];
    return __deAiGen(key, m, sys, contents, asJson).then(function (out) {
      if (__deAiModelStored() !== m) __deAiPut(__deAiK.model, m);
      return out;
    }, function (e) {
      if (e && (e.status === 404 || e.status === 429 || e.status === 500 || e.status === 503)) return next(e);
      throw e;
    });
  };
  return next(null);
}

function __deAiGen(key, model, sys, contents, asJson) {
  var body = {
    systemInstruction: { parts: [{ text: sys }] },
    contents: contents,
    generationConfig: { temperature: 0.7, maxOutputTokens: 1600, topP: 0.95 }
  };
  if (asJson) body.generationConfig.responseMimeType = "application/json";
  return __deAiFetch(__deAiHost + "/models/" + encodeURIComponent(model) + ":generateContent", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify(body)
  }).then(function (d) {
    var c = (d && d.candidates && d.candidates[0]) || null;
    var parts = (c && c.content && c.content.parts) || [], out = "", i;
    for (i = 0; i < parts.length; i++) if (parts[i] && typeof parts[i].text === "string") out += parts[i].text;
    if (!out) throw { kind: "empty", text: "جوجل رجّع رد فاضي" + (c && c.finishReason ? " (" + c.finishReason + ")" : "") + ". جرّب تاني." };
    return out;
  });
}

function __deAiJson(text) {
  var t = String(text || "").trim();
  t = t.replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
  try { return JSON.parse(t); } catch (e) {}
  var i = t.indexOf("{"), j = t.lastIndexOf("}");
  if (i >= 0 && j > i) { try { return JSON.parse(t.slice(i, j + 1)); } catch (e2) {} }
  return null;
}

/* ---------- what the model is told ---------- */
function __deAiWeakWords(limit) {
  var ids = __deSrsWeak(limit || 16), out = [], i, it;
  for (i = 0; i < ids.length; i++) {
    it = Ei.get(ids[i]);
    if (!it || !it.de || it.levelId === "alphabet" || it.levelId === "numbers") continue;
    out.push(it.de + (it.ar ? " = " + it.ar : ""));
    if (out.length >= 12) break;
  }
  return out;
}
function __deAiKnownWords(limit) {
  var ids = [], out = [], i, it, arr;
  try { arr = JSON.parse(__deAiGet("de.known.v1", "[]")); } catch (e) { arr = []; }
  if (Object.prototype.toString.call(arr) !== "[object Array]") arr = [];
  for (i = 0; i < arr.length && out.length < (limit || 10); i++) {
    it = Ei.get(arr[i]);
    if (!it || !it.de || it.levelId === "alphabet" || it.levelId === "numbers") continue;
    out.push(it.de);
  }
  return out;
}
function __deAiSys(level) {
  var v = __deAiWeakWords(16), lines = [];
  lines.push("انت مدرس لغة ألمانية لطالب مصري لغته الأم عربي مصري. مستواه " + level + ".");
  lines.push("اتكلم ألماني طبيعي قصير على مستواه: جملة أو جملتين، وفي الآخر سؤال واحد بسيط يخليه يكمل الحوار.");
  lines.push("صحّح أخطاءه، وكل غلطة لازم يكون فيها اسم القاعدة بالمصري وسبب قصير.");
  lines.push("قواعد مهمة: متخترعش غلطة مش موجودة. لو جمله سليمة خلي corrections فاضية []. لو مش متأكد من حاجة سيبها.");
  lines.push("ممنوع أي كلام برة الـJSON. الرد كله JSON بالشكل ده بالظبط:");
  lines.push('{"reply_de":"الرد بالألماني","reply_ar":"ترجمة قصيرة بالمصري","corrections":[{"wrong":"الجزء الغلط زي ما كتبه","right":"التصحيح","rule_ar":"اسم القاعدة","why_ar":"سبب مختصر"}]}');
  lines.push("أسماء القواعد اللي تستخدمها: haben/sein، الحالة (Nominativ/Akkusativ/Dativ)، مكان الفعل، الفعل المنفصل، حرف كبير، الحروف المنقوطة، أداة التعريف (der/die/das)، ترتيب الكلمات، حرف جر.");
  if (v.length) lines.push("كلمات الطالب اللي بيتعلمها وبيغلط فيها (ركّز عليها واستخدمها في الكلام): " + v.join("؛ "));
  var kn = __deAiKnownWords(10);
  if (kn.length) lines.push("كلمات هو عارفها خلاص (تقدر تبني عليها): " + kn.join("؛ "));
  lines.push("خلي كلامك من الكلمات اللي فوق قد ما تقدر، عشان يفهمك ويستخدمها هو كمان.");
  return lines.join("\n");
}
function __deAiDrillSys(level) {
  var v = __deAiWeakWords(20), lines = [];
  lines.push("انت مدرس لغة ألمانية لطالب مصري مستواه " + level + ".");
  lines.push("اعمل 5 تمارين قصيرة على الكلمات دي بالترتيب: " + (v.length ? v.join("؛ ") : "كلمات أساسية على مستواه"));
  lines.push("كل تمرين: جملة ألمانية طبيعية قصيرة فيها فراغ ____ للكلمة، والإجابة هي الكلمة بس زي ما تتحط في الفراغ.");
  lines.push("الجملة لازم توضح معنى الكلمة، ومستوى " + level + "، ومفيش جمل غريبة أو طويلة.");
  lines.push("ممنوع أي كلام برة الـJSON. الرد كله JSON بالشكل ده بالظبط:");
  lines.push('{"items":[{"ar":"معنى الكلمة بالعربي","answer":"الكلمة الألمانية","sentence":"الجملة فيها ____","full":"الجملة كاملة","why_ar":"سطر قصير يوضح القاعدة لو فيه"}]}');
  return lines.join("\n");
}
function __deAiHistory(msgs, maxTurns) {
  var out = [], i, m;
  for (i = Math.max(0, msgs.length - (maxTurns || 8)); i < msgs.length; i++) {
    m = msgs[i];
    if (!m || !m.de) continue;
    out.push({ role: m.r === "u" ? "user" : "model", parts: [{ text: String(m.de) }] });
  }
  return out;
}

/* ---------- one message ---------- */
function __deAiBubble(props) {
  var R = __deReact;
  var m = props.m, speakCtx = Pn();
  var mine = m.r === "u";
  var corr = m.corr || [];
  return R.createElement(
    "div",
    { className: "de-ai-msg" + (mine ? " is-me" : "") },
    R.createElement("div", { className: "de-ai-who" }, mine ? "انت" : "المعلم"),
    R.createElement("div", { className: "de-ai-de", dir: "ltr", lang: "de" }, m.de),
    !mine && m.ar ? R.createElement("div", { className: "de-ai-ar" }, m.ar) : null,
    !mine
      ? R.createElement("div", { className: "de-ai-actions" },
          R.createElement("button", { type: "button", className: "de-ghost-btn de-ai-mini", onClick: function () { try { speakCtx.speak(m.de, _t); } catch (e) {} } }, "اسمع"),
          R.createElement("button", { type: "button", className: "de-ghost-btn de-ai-mini", onClick: function () { try { speakCtx.speak(m.de, Yt); } catch (e) {} } }, "أبطأ")
        )
      : null,
    corr.length
      ? R.createElement("div", { className: "de-ai-corr" },
          R.createElement("div", { className: "de-ai-corr-h" }, __deWordCount(corr.length) + " محتاجة تصليح"),
          corr.map(function (c, i) {
            return R.createElement("div", { key: i, className: "de-corr-issue" },
              R.createElement("div", { className: "de-corr-rule" }, (c.src === "rule" ? "قاعدة: " : "") + (c.rule || "تصحيح")),
              c.wrong ? R.createElement("div", { className: "de-ai-wrong", dir: "ltr", lang: "de" }, c.wrong) : null,
              c.right ? R.createElement("div", { className: "de-corr-fix", dir: "ltr", lang: "de" }, c.right) : null,
              c.why ? R.createElement("div", { className: "de-corr-what" }, c.why) : null
            );
          })
        )
      : null
  );
}

/* ---------- one drill ---------- */
function __deDrillCard(props) {
  var R = __deReact;
  var it = props.item, speakCtx = Pn();
  var s0 = R.useState(""), val = s0[0], setVal = s0[1];
  var r0 = R.useState(null), res = r0[0], setRes = r0[1];
  var check = function () {
    if (res || !String(val).trim()) return;
    var ok = __deWriteOk(val, it.answer);
    setRes({ ok: ok, typed: String(val) });
    if (props.onGraded) props.onGraded(ok);
  };
  var parts = String(it.sentence || "").split(/_{2,}/);
  return R.createElement(
    "div",
    { className: "de-ai-drill" },
    R.createElement("div", { className: "de-ai-drill-n" }, "تمرين " + (props.index + 1)),
    it.ar ? R.createElement("div", { className: "de-ai-drill-ar" }, "المعنى: " + it.ar) : null,
    R.createElement("div", { className: "de-ai-drill-s", dir: "ltr", lang: "de" },
      parts.length > 1
        ? R.createElement(R.Fragment, null, parts[0], R.createElement("span", { className: "de-ai-gap" }, res ? it.answer : "____"), parts.slice(1).join(""))
        : R.createElement("span", null, it.sentence || "")
    ),
    res
      ? R.createElement("div", { className: res.ok ? "de-ai-ok" : "de-ai-no" }, res.ok ? "صح ✓" : "غلط · الصح: " + it.answer)
      : R.createElement("div", { className: "de-ai-drill-row" },
          R.createElement("input", {
            className: "de-ai-input", dir: "ltr", lang: "de", value: val, placeholder: "اكتب الكلمة",
            onChange: function (ev) { setVal(ev.target.value); },
            onKeyDown: function (ev) { if (ev.key === "Enter") check(); }
          }),
          R.createElement("button", { type: "button", className: "de-primary-btn de-ai-mini", onClick: check }, "صحّح")
        ),
    res && it.full ? R.createElement("div", { className: "de-ai-full" },
      R.createElement("span", { dir: "ltr", lang: "de" }, it.full),
      R.createElement("button", { type: "button", className: "de-ghost-btn de-ai-mini", onClick: function () { try { speakCtx.speak(it.full, _t); } catch (e) {} } }, "اسمع")
    ) : null,
    res && it.why ? R.createElement("div", { className: "de-corr-what" }, it.why) : null
  );
}

/* ---------- the tutor screen ---------- */
function __deTutor() {
  var R = __deReact;
  var k0 = R.useState(__deAiKey()), key = k0[0], setKey = k0[1];
  var m0 = R.useState(__deAiModelStored()), model = m0[0], setModel = m0[1];
  var l0 = R.useState(__deAiLevel()), level = l0[0], setLevel = l0[1];
  var t0 = R.useState("chat"), tab = t0[0], setTab = t0[1];
  var g0 = R.useState(__deAiReadChat()), msgs = g0[0], setMsgs = g0[1];
  var d0 = R.useState(__deAiReadDrills()), drills = d0[0], setDrills = d0[1];
  var b0 = R.useState(""), busy = b0[0], setBusy = b0[1];
  var e0 = R.useState(""), err = e0[0], setErr = e0[1];
  var i0 = R.useState(""), input = i0[0], setInput = i0[1];
  var kd0 = R.useState(""), keyDraft = kd0[0], setKeyDraft = kd0[1];
  var sp0 = R.useState(__deAiSpeakOn()), spOn = sp0[0], setSpOn = sp0[1];
  var li0 = R.useState(false), listening = li0[0], setListening = li0[1];
  var st0 = R.useState(false), showSet = st0[0], setShowSet = st0[1];
  var pn0 = R.useState(__deAiGet("de.ai.privacy", "0") !== "1"), showNote = pn0[0], setShowNote = pn0[1];
  var closeNote = function () { setShowNote(false); __deAiPut("de.ai.privacy", "1"); };
  var recRef = R.useRef(null);
  var listRef = R.useRef(null);

  R.useEffect(function () {
    return function () { try { if (recRef.current) recRef.current.abort(); } catch (e) {} };
  }, []);
  R.useEffect(function () {
    try { if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight; } catch (e) {}
  }, [msgs.length, tab]);

  var setLvl = function (l) { setLevel(l); __deAiPut(__deAiK.level, l); };
  var setSp = function (v) { setSpOn(v); __deAiPut(__deAiK.speak, v ? "1" : "0"); };

  var saveKey = function () {
    var v = String(keyDraft).trim();
    if (!v || busy) return;
    setBusy("key"); setErr("");
    __deAiModels(v).then(function (list) {
      __deAiPut(__deAiK.key, v); __deAiPut(__deAiK.model, list[0]);
      setKey(v); setModel(list[0]); setKeyDraft(""); setShowSet(false);
    }).catch(function (e) { setErr(__deAiErrText(e)); }).then(function () { setBusy(""); });
  };
  var repick = function () {
    if (!key || busy) return;
    setBusy("model"); setErr("");
    __deAiModelCache = { key: "", list: null };
    __deAiModels(key).then(function (list) { __deAiPut(__deAiK.model, list[0]); setModel(list[0]); })
      .catch(function (e) { setErr(__deAiErrText(e)); }).then(function () { setBusy(""); });
  };
  var forgetKey = function () {
    __deAiDrop(__deAiK.key); __deAiDrop(__deAiK.model);
    setKey(""); setModel(""); setErr(""); setShowSet(true);
  };
  var clearChat = function () {
    setMsgs([]); __deAiWriteChat([]); setErr("");
  };

  var runChat = function (models, list) {
    return __deAiRun(key, models, __deAiSys(level), __deAiHistory(list, 8), true).then(function (out) {
      var used = __deAiModelStored();
      if (used && used !== model) setModel(used);
      var j = __deAiJson(out);
      if (!j || !j.reply_de) throw { kind: "parse", text: "رد المعلم مش مفهوم. جرّب تاني." };
      var corr = [], mc = j.corrections || [], i, c;
      for (i = 0; i < mc.length; i++) {
        c = mc[i];
        if (!c || !c.right) continue;
        corr.push({ wrong: String(c.wrong || ""), right: String(c.right || ""), rule: String(c.rule_ar || ""), why: String(c.why_ar || ""), src: "ai" });
      }
      var last = list[list.length - 1], loc = last && last.r === "u" ? __deCheck(last.de) : { issues: [] };
      for (i = 0; i < loc.issues.length; i++) {
        var is = loc.issues[i];
        corr.push({
          wrong: String(last.de).slice(is.span.s, is.span.e),
          right: is.rep || "",
          rule: is.name || is.rule,
          why: is.what || "",
          src: "rule"
        });
      }
      var done = list.concat([{ r: "t", de: String(j.reply_de), ar: String(j.reply_ar || ""), corr: corr, ts: Date.now() }]);
      setMsgs(done); __deAiWriteChat(done);
      if (spOn) { try { Pn().speak(String(j.reply_de), _t); } catch (e) {} }
    });
  };

  var send = function () {
    var text = String(input).trim();
    if (!text || busy) return;
    if (!key) { setErr("محتاج تحط مفتاح Gemini الأول."); setShowSet(true); return; }
    var next = msgs.concat([{ r: "u", de: text, ar: "", corr: [], ts: Date.now() }]);
    setMsgs(next); setInput(""); setBusy("chat"); setErr("");
    var p = __deAiModels(key).then(function (models) { return runChat(models, next); });
    p.catch(function (e) {
      setErr(__deAiErrText(e));
      setMsgs(msgs); setInput(text);
      if (e && e.status === 404 && model) { __deAiDrop(__deAiK.model); setModel(""); }
    }).then(function () { setBusy(""); });
  };

  var genDrills = function () {
    if (busy) return;
    if (!key) { setErr("محتاج مفتاح Gemini الأول."); setShowSet(true); return; }
    setBusy("drill"); setErr("");
    var runD = function (models) {
      return __deAiRun(key, models, __deAiDrillSys(level), [{ role: "user", parts: [{ text: "اعمل التمارين دلوقتي." }] }], true).then(function (out) {
        var used = __deAiModelStored();
        if (used && used !== model) setModel(used);
        var j = __deAiJson(out), items = (j && j.items) || [], clean = [], i, it;
        for (i = 0; i < items.length; i++) {
          it = items[i];
          if (!it || !it.answer) continue;
          clean.push({
            ar: String(it.ar || ""), answer: String(it.answer || "").trim(),
            sentence: String(it.sentence || ""), full: String(it.full || ""), why: String(it.why_ar || "")
          });
        }
        if (!clean.length) throw { kind: "parse", text: "التمارين مجتش بشكل مفهوم. جرّب تاني." };
        var d = { at: Date.now(), items: clean };
        setDrills(d); __deAiWriteDrills(d);
      });
    };
    var p = __deAiModels(key).then(function (models) { return runD(models); });
    p.catch(function (e) { setErr(__deAiErrText(e)); }).then(function () { setBusy(""); });
  };

  var gradeDrill = function (item, ok) {
    var id = null, i;
    for (i = 0; i < Nr.length; i++) {
      if (Nr[i] && Nr[i].de && __deWriteOk(item.answer, Nr[i].de) && __deWriteOk(Nr[i].de, item.answer)) { id = Nr[i].id; break; }
    }
    if (id) { try { __deSrsGrade(id, ok, ok ? "good" : "again"); } catch (e) {} }
  };

  var startMic = function () {
    var SR = __deHasSpeech() ? (window.SpeechRecognition || window.webkitSpeechRecognition) : null;
    if (!SR) { setErr("المتصفح ده مش بيدعم الكلام. اكتب عادي."); return; }
    if (listening) { try { if (recRef.current) recRef.current.stop(); } catch (e) {} setListening(false); return; }
    var rec;
    try { rec = new SR(); } catch (e) { setErr("مش قادر أشغّل المايك."); return; }
    try { rec.lang = "de-DE"; rec.interimResults = false; rec.maxAlternatives = 1; rec.continuous = false; } catch (e) {}
    rec.onresult = function (ev) {
      var t = "";
      try { t = ev.results[0][0].transcript || ""; } catch (e) {}
      if (t) setInput(function (prev) { return (prev ? prev + " " : "") + t; });
    };
    rec.onerror = function (ev) {
      var code = ev && ev.error ? ev.error : "start-failed";
      if (code === "not-allowed" || code === "service-not-allowed") setErr("لازم تسمح للمتصفح بالمايك.");
      else if (code !== "aborted" && code !== "no-speech") setErr("المايك ماسمعش كويس (" + code + ").");
      setListening(false);
    };
    rec.onend = function () { setListening(false); };
    recRef.current = rec;
    try { rec.start(); setListening(true); setErr(""); } catch (e) { setErr("مش قادر أشغّل المايك."); setListening(false); }
  };

  var errBox = err
    ? R.createElement(V, null, err)
    : null;

  /* ----- no key yet: setup ----- */
  if (!key || showSet) {
    return R.createElement(
      R.Fragment,
      null,
      R.createElement(__deTop, null),
      R.createElement(
        I,
        { label: "المعلم الذكي", heading: true },
        R.createElement(V, null, "المعلم ده بيستخدم Gemini من جوجل بمفتاح انت بتجيبه بنفسك. المفتاح بيتخزن على التليفون ده بس، ومبيتبعتش لحد غير جوجل."),
        R.createElement(N, null, "١) افتح AI Studio من الزرار اللي تحت وسجّل بحساب جوجل."),
        R.createElement(N, null, "٢) دوس Create API key."),
        R.createElement(N, null, "٣) انسخ المفتاح وحطه في الخانة اللي تحت هنا."),
        R.createElement("a", { className: "de-ai-open", href: "https://aistudio.google.com/apikey", target: "_blank", rel: "noreferrer" }, "افتح AI Studio واعمل مفتاح"),
        R.createElement("input", {
          className: "de-ai-input de-ai-key", dir: "ltr", type: "password", value: keyDraft,
          placeholder: "AIza...", autoComplete: "off",
          onChange: function (ev) { setKeyDraft(ev.target.value); },
          onKeyDown: function (ev) { if (ev.key === "Enter") saveKey(); }
        }),
        R.createElement("div", { className: "de-ai-drill-row" },
          R.createElement("button", { type: "button", className: "de-primary-btn", onClick: saveKey, disabled: busy === "key" }, busy === "key" ? "بجرّب المفتاح..." : "احفظ وجرّب"),
          key ? R.createElement("button", { type: "button", className: "de-ghost-btn", onClick: function () { setShowSet(false); } }, "رجوع") : null
        ),
        errBox,
        R.createElement(N, null, "لو المفتاح مش مقبول، هقولك على طول ومش هخزنه. تقدر تمسحه من التليفون في أي وقت من «إعدادات المعلم».")
      )
    );
  }

  /* ----- the tutor ----- */
  var levelChips = ["A1", "A2", "B1", "B2"].map(function (l) {
    return R.createElement("button", {
      key: l, type: "button",
      className: "de-ai-chip" + (l === level ? " is-on" : ""),
      onClick: function () { setLvl(l); }
    }, l);
  });

  var noteCard = showNote
    ? R.createElement("div", { className: "de-ai-note" },
        R.createElement("div", { className: "de-ai-note-h" }, "قبل ما تبدأ: كلامك بيروح لجوجل"),
        R.createElement("div", { className: "de-ai-note-b" }, "اللي بتكتبه هنا، ومعاه كلماتك اللي بتتعلمها، بيتبعت لجوجل عشان تجهز الرد، ومش بيتخزن في أي مكان تاني."),
        R.createElement("div", { className: "de-ai-note-b" }, "في النسخة المجانية من Gemini، جوجل ممكن تستخدم اللي بيتبعت والردود عشان تحسّن منتجاتها، وممكن تراجعها."),
        R.createElement("div", { className: "de-ai-note-b" }, "عشان كده خلي التمارين خيالية: مفيش أسماء حقيقية ولا باسوردات ولا عناوين ولا مستندات خاصة."),
        R.createElement("button", { type: "button", className: "de-ghost-btn de-ai-mini de-ai-note-ok", onClick: closeNote }, "تمام، فهمت")
      )
    : null;

  var chatBody = R.createElement(
    R.Fragment,
    null,
    noteCard,
    R.createElement("div", { className: "de-ai-list", ref: listRef },
      msgs.length
        ? msgs.map(function (m, i) { return R.createElement(__deAiBubble, { key: i, m: m }); })
        : R.createElement(N, null, "ابدأ انت: قول «Hallo» أو «Ich heiße Amr» والمعلم هيكمل معاك. اكتب أو دوس المايك واتكلم.")
    ),
    R.createElement("div", { className: "de-ai-compose" },
      R.createElement("textarea", {
        className: "de-corr-box de-ai-ta", dir: "ltr", lang: "de", rows: 2,
        placeholder: "اكتب بالألماني...", value: input,
        onChange: function (ev) { setInput(ev.target.value); },
        onKeyDown: function (ev) { if (ev.key === "Enter" && !ev.shiftKey) { ev.preventDefault(); send(); } }
      }),
      R.createElement("div", { className: "de-ai-compose-row" },
        __deHasSpeech()
          ? R.createElement("button", { type: "button", className: "de-ghost-btn de-ai-mini" + (listening ? " is-live" : ""), onClick: startMic }, listening ? "بسمعك... دوس توقف" : "اتكلم")
          : null,
        R.createElement("button", { type: "button", className: "de-primary-btn", onClick: send, disabled: busy === "chat" }, busy === "chat" ? "المعلم بيكتب..." : "ابعت")
      )
    ),
    errBox
  );

  var drillBody = R.createElement(
    R.Fragment,
    null,
    R.createElement(N, null, "تمارين على الكلمات اللي بتغلط فيها. المعلم بيبنيها من جدول مراجعتك، ونتيجة كل تمرين بتتسجل في الجدول."),
    R.createElement("div", { className: "de-ai-drill-row" },
      R.createElement("button", { type: "button", className: "de-primary-btn", onClick: genDrills, disabled: busy === "drill" }, busy === "drill" ? "بجهز التمارين..." : (drills ? "تمارين جديدة" : "اعمل ٥ تمارين")),
      drills ? R.createElement("button", { type: "button", className: "de-ghost-btn", onClick: function () { setDrills(null); __deAiWriteDrills(null); } }, "امسح") : null
    ),
    drills
      ? R.createElement("div", null, drills.items.map(function (it, i) {
          return R.createElement(__deDrillCard, { key: drills.at + "-" + i, item: it, index: i, onGraded: function (ok) { gradeDrill(it, ok); } });
        }))
      : null,
    errBox
  );

  return R.createElement(
    R.Fragment,
    null,
    R.createElement(__deTop, null),
    R.createElement(
      I,
      { label: "المعلم الذكي", heading: true },
      R.createElement("div", { className: "de-ai-tabs" },
        R.createElement("button", { type: "button", className: "de-ai-tab" + (tab === "chat" ? " is-on" : ""), onClick: function () { setTab("chat"); } }, "محادثة"),
        R.createElement("button", { type: "button", className: "de-ai-tab" + (tab === "drill" ? " is-on" : ""), onClick: function () { setTab("drill"); } }, "تمارين على كلماتك")
      ),
      R.createElement("div", { className: "de-ai-level" }, R.createElement("span", { className: "de-ai-level-l" }, "مستواك:"), levelChips),
      tab === "chat" ? chatBody : drillBody,
      R.createElement("div", { className: "de-ai-foot" },
        R.createElement(N, null, "المعلم بيستخدم Gemini · ", R.createElement("span", { dir: "ltr" }, model || "لسه مفيش موديل"), " · ممكن يغلط. المصحح بالقواعد في «صحّح كتابتك» أدق في القواعد الستة."),
        R.createElement("div", { className: "de-ai-drill-row" },
          R.createElement("button", { type: "button", className: "de-ghost-btn de-ai-mini", onClick: function () { setSp(!spOn); } }, spOn ? "الصوت شغال" : "الصوت مقفول"),
          R.createElement("button", { type: "button", className: "de-ghost-btn de-ai-mini", onClick: repick, disabled: busy === "model" }, busy === "model" ? "بدوّر..." : "دوّر على موديل تاني"),
          R.createElement("button", { type: "button", className: "de-ghost-btn de-ai-mini", onClick: clearChat }, "امسح المحادثة"),
          R.createElement("button", { type: "button", className: "de-ghost-btn de-ai-mini", onClick: function () { setShowNote(true); } }, "ملاحظة الخصوصية"),
          R.createElement("button", { type: "button", className: "de-ghost-btn de-ai-mini", onClick: function () { setShowSet(true); } }, "إعدادات المعلم"),
          R.createElement("button", { type: "button", className: "de-ghost-btn de-ai-mini", onClick: forgetKey }, "امسح المفتاح من التليفون")
        )
      )
    )
  );
}

/* ---------- home link ---------- */
function __deV4Links() {
  var R = __deReact;
  var has = !!__deAiKey();
  return R.createElement(
    I,
    { label: "معلم ذكي", heading: true },
    R.createElement(on, { to: "/tutor", className: "de-v3-link" },
      R.createElement("span", { className: "de-v3-link-body" },
        R.createElement("span", { className: "de-v3-link-title" }, "المعلم الذكي"),
        R.createElement("span", { className: "de-v3-link-sub" }, has
          ? "اتكلم ألماني، وهو بيصحح ويسمّي القاعدة بالمصري"
          : "محتاج مفتاح Gemini من جوجل · مرة واحدة على تليفونك")
      ),
      __deChev()
    )
  );
}

/* ---------- styles ---------- */
function __deAppStyle4() {
  try {
    if (document.getElementById("de-app-extra-4")) return;
    var style = document.createElement("style");
    style.id = "de-app-extra-4";
    style.textContent = [
      ".de-ai-tabs{display:flex;gap:8px;margin:6px 0 10px}",
      ".de-ai-tab{flex:1;min-height:44px;border-radius:12px;border:1px solid var(--ds-hairline);background:var(--ds-raised);color:var(--ds-ink);font-family:inherit;font-size:15px;font-weight:700;cursor:pointer}",
      ".de-ai-tab.is-on{border-color:var(--ds-teal);color:var(--ds-teal)}",
      ".de-ai-level{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:10px}",
      ".de-ai-level-l{font-size:13px;color:var(--ds-ink-2)}",
      ".de-ai-chip{min-height:36px;padding:0 14px;border-radius:999px;border:1px solid var(--ds-hairline);background:var(--ds-raised);color:var(--ds-ink);font-family:inherit;font-size:14px;font-weight:700;cursor:pointer}",
      ".de-ai-chip.is-on{border-color:var(--ds-teal);color:var(--ds-teal)}",
      ".de-ai-list{display:flex;flex-direction:column;gap:10px;max-height:46vh;min-height:150px;overflow-y:auto;padding:4px 2px;margin-bottom:10px}",
      ".de-ai-msg{border:1px solid var(--ds-hairline);border-radius:14px;padding:10px 12px;background:var(--ds-raised)}",
      ".de-ai-msg.is-me{border-color:var(--ds-teal)}",
      ".de-ai-who{font-size:12px;font-weight:700;color:var(--ds-ink-2);margin-bottom:4px}",
      ".de-ai-de{font-size:17px;line-height:1.6;color:var(--ds-ink);text-align:left;word-break:break-word}",
      ".de-ai-ar{font-size:14px;color:var(--ds-ink-2);line-height:1.6;margin-top:6px;text-align:right}",
      ".de-ai-actions{display:flex;gap:8px;margin-top:8px}",
      ".de-ai-mini{min-height:38px;padding:0 12px;font-size:14px}",
      ".de-ai-mini.is-live{border-color:var(--ds-red);color:var(--ds-red)}",
      ".de-ai-corr{margin-top:10px;border-top:1px solid var(--ds-hairline);padding-top:8px}",
      ".de-ai-corr-h{font-size:13px;font-weight:700;color:var(--ds-red);margin-bottom:6px}",
      ".de-ai-wrong{font-size:15px;color:var(--ds-ink-2);text-decoration:line-through;text-align:left;direction:ltr;margin-bottom:4px}",
      ".de-ai-compose{display:flex;flex-direction:column;gap:8px}",
      ".de-ai-ta{min-height:64px}",
      ".de-ai-compose-row{display:flex;gap:8px;justify-content:flex-end}",
      ".de-ai-compose-row>*{min-height:44px;padding:0 16px}",
      ".de-ai-input{flex:1;min-width:0;min-height:44px;padding:8px 12px;border-radius:12px;border:1px solid var(--ds-hairline);background:var(--ds-raised);color:var(--ds-ink);font-family:inherit;font-size:16px;box-sizing:border-box}",
      ".de-ai-key{width:100%;margin-top:10px}",
      ".de-ai-open{display:inline-block;margin-top:10px;font-size:15px;font-weight:700;color:var(--ds-teal)}",
      ".de-ai-drill-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:10px}",
      ".de-ai-drill-row>*{min-height:44px;padding:0 14px}",
      ".de-ai-drill{border:1px solid var(--ds-hairline);border-radius:14px;padding:12px;margin-top:10px;background:var(--ds-raised)}",
      ".de-ai-drill-n{font-size:12px;font-weight:700;color:var(--ds-teal);margin-bottom:6px}",
      ".de-ai-drill-ar{font-size:14px;color:var(--ds-ink-2);margin-bottom:6px}",
      ".de-ai-drill-s{font-size:17px;line-height:1.7;color:var(--ds-ink);text-align:left;direction:ltr;margin-bottom:10px}",
      ".de-ai-gap{color:var(--ds-teal);font-weight:700}",
      ".de-ai-ok{font-size:15px;font-weight:700;color:var(--ds-teal);margin-top:8px}",
      ".de-ai-no{font-size:15px;font-weight:700;color:var(--ds-red);margin-top:8px}",
      ".de-ai-full{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:8px;font-size:16px;font-weight:600;color:var(--ds-ink)}",
      ".de-ai-note{border:1px solid var(--ds-hairline);border-right:3px solid var(--ds-teal);border-radius:12px;padding:10px 12px;margin-bottom:10px;background:var(--ds-raised)}",
      ".de-ai-note-h{font-size:14px;font-weight:700;color:var(--ds-teal);margin-bottom:6px}",
      ".de-ai-note-b{font-size:13px;color:var(--ds-ink-2);line-height:1.6;margin-bottom:4px}",
      ".de-ai-note-ok{margin-top:6px}",
      ".de-ai-foot{margin-top:14px;border-top:1px solid var(--ds-hairline);padding-top:10px}",
      ".de-ai-foot .de-ai-drill-row{margin-top:8px}"
    ].join("\n");
    (document.head || document.documentElement).appendChild(style);
  } catch (e) {}
}

/* add the tutor link to the home screen without touching v3's code */
(function () {
  try {
    var prev = __deV3Links;
    __deV3Links = function () {
      var R = __deReact;
      return R.createElement(R.Fragment, null, prev ? prev() : null, __deV4Links());
    };
  } catch (e) {}
})();
__deAppStyle4();
