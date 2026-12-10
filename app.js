(function () {
  "use strict";
  var LS_KEY = "english-in-the-pocket:fav";
  
  // Le lingue arrivano dai file data_<lingua>.js (blocco META): qui non c'è niente di fisso.
  var DATA = window.LANG_DATA || {};
  var LANGS = {};
  Object.keys(DATA).forEach(function (c) {
    var m = DATA[c].META || {};
    LANGS[c] = { name: m.name || c, label: m.label || c, beta: !!m.beta, flag: m.flag || "", alt: m.alt || "",
                 prefix: m.prefix || "", ph: m.ph || "Cerca", voice: new RegExp(m.voice || "^$", "i"), lang: m.lang || "" };
  });
  var LANG_ORDER = Object.keys(DATA);
  var curLang = LANG_ORDER[0];

  var cats = [], all = [], sectionsMain = [], sectionsPhrasal = [];
  function loadLang(code) {
    var D = DATA[code]; if (!D) return false;
    curLang = code;
    cats = D.CATEGORIES || [];
    var S = D.SEARCH || {};
    STOP = BASE.stop.concat(S.stop || []);
    WEAK = BASE.weak.concat(S.weak || []);
    all = [];
    cats.forEach(function (c) {
      c.items.forEach(function (r, i) {
        all.push({ id: LANGS[code].prefix + c.id + "-" + (i + 1), cat: c.id, title: c.title, en: r[0], it: r[1], ex: r[2] || "", exIt: r[3] || "", note: r[4] || "", kw: r[5] || "", topic: r[6] || "" });
      });
    });
    sectionsMain = buildSections(D.SECTIONS);
    sectionsPhrasal = buildSections(D.SECTIONS_PHRASAL);
    return true;
  }

  function buildSections(list) {
    return (list || []).map(function (s) {
      return {
        id: s.id, icon: s.icon, title: s.title, color: s.color,
        groups: s.groups.map(function (g) {
          return cats.find(function (c) { return c.id === g; });
        }).filter(Boolean)
      };
    });
  }
  var sectionsMain = buildSections(window.SECTIONS);
  var sectionsPhrasal = buildSections(window.SECTIONS_PHRASAL);
  var TOPIC_QUERIES = {
    idiomi: ["modi di dire","modo di", "modi di", "modo di dire", "idiomi", "idioma", "idioms", "idiom"],
    phrasal: ["phrasal", "frasi", "frasal", "frasal verb", "frasal verbs", "phrasal verb", "phrasal verbs", "phras" , "verb", "verbs","verbi frasali", "verbo frasale"]
  };  
  function topicOf() {
    var q = norm(query).trim();
    for (var k in TOPIC_QUERIES) {
      if (TOPIC_QUERIES[k].indexOf(q) >= 0) return k;
    }
    return "";
  }
  function activeSections() {
    if (norm(query).trim() || view === "fav") {
      return sectionsMain.concat(sectionsPhrasal);
    }
    if (view === "phrasal") return sectionsPhrasal;
    return sectionsMain;
  }

  var favs = new Set();
  try { JSON.parse(localStorage.getItem(LS_KEY) || "[]").forEach(function (x) { favs.add(x); }); } catch (e) {}
  var view = "all", query = "", openState = {};
  var singlePhrasal = false;   // true se la ricerca trova 1 solo risultato e sta in Idiomi
  var sb = null, user = null;

  var $ = function (s) { return document.querySelector(s); };
  var listEl = $("#list"), statusEl = $("#status"), qEl = $("#q");

  function saveLocal() { try { localStorage.setItem(LS_KEY, JSON.stringify(Array.from(favs))); } catch (e) {} }
  function norm(s) { return (s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[’]/g, "'"); }

  // Parole da ignorare: quelle della lingua di partenza (base_it.js) + quelle della lingua scelta.
  var BASE = window.BASE_LANG || { stop: [], weak: [] };
  var STOP = [], WEAK = [];

  function stem(w) { return w.length > 4 ? w.slice(0, -1) : w; }
  function terms() {
    var w = norm(query).trim().split(/[\s,.;:!?\/]+/)
      .filter(function (x) { return x && STOP.indexOf(x) < 0; });
    var strong = w.filter(function (x) { return WEAK.indexOf(x) < 0; });
    var use = strong.some(function (x) { return x.length >= 4; }) ? strong : w;
    return use.map(stem);
  }
  function esc(s) { return (s || "").replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function hl(text) {
    var t = terms(); if (!t.length) return esc(text);
    var n = norm(text);
    if (n.length !== text.length) return esc(text);
    var marks = [];
    t.forEach(function (w) {
      var i = n.indexOf(w);
      while (i >= 0) { marks.push([i, i + w.length]); i = n.indexOf(w, i + w.length); }
    });
    if (!marks.length) return esc(text);
    marks.sort(function (a, b) { return a[0] - b[0]; });
    var out = "", pos = 0;
    marks.forEach(function (m) {
      if (m[0] < pos) return;
      out += esc(text.slice(pos, m[0])) + "<mark>" + esc(text.slice(m[0], m[1])) + "</mark>";
      pos = m[1];
    });
    return out + esc(text.slice(pos));
  }

  // Pertinenza: parola nella frase o nella traduzione = 3, nell'esempio = 2, solo nei tag o nel titolo = 1.
  // Le parole di contorno non servono a trovare, ma danno un piccolo bonus se compaiono nella frase.
  function score(it) {
    var a = norm(it.en + " " + it.it), b = norm(it.ex + " " + it.exIt), s = 0, t = terms();
    t.forEach(function (w) { s += a.indexOf(w) >= 0 ? 3 : b.indexOf(w) >= 0 ? 2 : 1; });
    norm(query).trim().split(/[\s,.;:!?\/]+/).forEach(function (x) {
      if (x && WEAK.indexOf(x) >= 0 && t.indexOf(stem(x)) < 0 && a.indexOf(stem(x)) >= 0) s += 1;
    });
    return s;
  }  


  function matches(it) {
    if (view === "fav" && !favs.has(it.id)) return false;
    var q = norm(query).trim();
    if (!q) return true;
    var tp = topicOf();
    if (tp) return it.cat.indexOf(tp) === 0;
    var hay = it.en + " " + it.it + " " + it.ex + " " + it.exIt + " " + it.kw + " " + it.topic;
    if (q.length >= 3) hay += " " + it.title;
    hay = norm(hay);
    var t = terms();
    if (!t.length) return hay.indexOf(q) >= 0;
    return t.every(function (w) { return hay.indexOf(w) >= 0; });
  }
  
  var canSpeak = "speechSynthesis" in window;
  function itemHTML(it) {
    var fav = favs.has(it.id);
    return '<div class="item" data-id="' + it.id + '">' +
      '<div class="en">' + hl(it.en) + '</div>' +
      '<div class="acts">' +
        (canSpeak ? '<button class="ic say" title="Ascolta" aria-label="Ascolta">🔊</button>' : "") +
        '<button class="ic star' + (fav ? " on" : "") + '" title="Preferita" aria-label="Preferita" aria-pressed="' + fav + '">' + (fav ? "★" : "☆") + '</button>' +
      '</div>' +
      '<div class="it">' + hl(it.it) + '</div>' +
      (it.ex ? '<div class="ex"><em>' + hl(it.ex) + '</em><span>' + hl(it.exIt) + '</span></div>' : "") +
      (it.note ? '<div class="note">' + esc(it.note) + '</div>' : "") +
      '</div>';
  }

  function render() {
    syncTabs();
    if (view === "fav" && !user) {
      statusEl.textContent = "";
      document.getElementById("favCount").textContent = "0";

      listEl.innerHTML =
        '<section class="fav-lock" aria-label="Preferiti bloccati">' +
          '<div class="fav-lock-preview" aria-hidden="true">' +
            '<div></div><div></div><div></div>' +
          '</div>' +
          '<div class="fav-lock-message">' +
            '<p>È necessario registrarsi per abilitare la funzione “Preferiti ⭐”.</p>' +
            '<button type="button" class="btn-primary" id="favLogin">' +
              'Accedi o registrati' +
            '</button>' +
          '</div>' +
        '</section>';

      document.getElementById("favLogin").onclick = openLogin;
      return;
    }
    var searching = !!norm(query).trim();
    var html = "", total = 0;
    var sections = activeSections();
    var shown = sections.reduce(function (n, s) {
      return n + s.groups.reduce(function (m, g) { return m + g.items.length; }, 0);
    }, 0);
    var blocks = [];
    sections.forEach(function (s, si) {
      var groups = [], count = 0, best = 0;
      s.groups.forEach(function (g, gi) {
        var rows = all.filter(function (it) { return it.cat === g.id && matches(it); });
        if (!rows.length) return;
        var gBest = 0;
        if (searching) {
          rows.forEach(function (it) { it._s = score(it); if (it._s > gBest) gBest = it._s; });
          rows.sort(function (a, b) { return b._s - a._s; });
        }
        if (gBest > best) best = gBest;
        count += rows.length;
        groups.push({ best: gBest, i: gi, html: '<h3 class="sub">' + esc(g.title) + '</h3>' + rows.map(itemHTML).join("") });
      });
      // Anche i gruppi dentro la sezione: prima i più pertinenti.
      if (searching) groups.sort(function (a, b) { return b.best - a.best || a.i - b.i; });
      var parts = groups.map(function (g) { return g.html; }).join("");
      if (count) blocks.push({ s: s, parts: parts, count: count, best: best, i: si });
    });
    // Durante la ricerca le sezioni più pertinenti vanno in alto.
    if (searching) blocks.sort(function (a, b) { return b.best - a.best || a.i - b.i; });
    blocks.forEach(function (b) {
      var s = b.s;
      total += b.count;
      var open = searching || view === "fav" || openState[s.id];
      html += '<details class="cat" data-cat="' + s.id + '" style="--c:' + s.color + '"' + (open ? " open" : "") + '>' +
        '<summary><span class="tile">' + s.icon + '</span><span class="ttl">' + esc(s.title) + '</span>' +
        '<span class="n">' + b.count + '</span></summary><div class="body">' + b.parts + '</div></details>';
    });
    // Un solo risultato, deve spostare l'utente nella propria tab di appartenenza.
    singlePhrasal = searching && view !== "fav" && total === 1 &&
      sectionsPhrasal.indexOf(blocks[0].s) >= 0;
    syncTabs();
    if (!total) {
      html = '<div class="empty">' + (view === "fav" && !searching
        ? "Nessuna preferita per ora. Tocca ☆ accanto a una frase per salvarla."
        : "Nessun risultato. Prova con un'altra parola.") + '</div>';
    }

    listEl.innerHTML = html;

    var nSec = listEl.querySelectorAll("details.cat").length;
    if (!total) {
      statusEl.textContent = "";
    } else if (view === "fav" && !searching) {
      statusEl.textContent = total + (total === 1 ? " preferita" : " preferite");
    } else {
      statusEl.textContent = total +
        (searching ? (total === 1 ? " risultato" : " risultati") : (total === 1 ? " espressione" : " espressioni")) +
        " in " + nSec + (nSec === 1 ? " sezione" : " sezioni");
    }

    listEl.querySelectorAll("details.cat").forEach(function (card) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "collapse-card";
      btn.textContent = "Riduci ∧";
      btn.setAttribute("aria-label", "Richiudi la scheda");

      btn.addEventListener("click", function () {
        card.open = false;
        openState[card.dataset.cat] = false;

        var summary = card.querySelector("summary");
        summary.focus({ preventScroll: true });

        var header = document.querySelector(".top");
        var offset = header ? header.getBoundingClientRect().height : 0;

        window.scrollTo({
          top: Math.max(
            0,
            window.scrollY + card.getBoundingClientRect().top - offset - 12
          ),
          behavior: "instant"
        });
      });

      card.querySelector(".body").appendChild(btn);
    });
  }

  listEl.addEventListener("toggle", function (e) {
    var d = e.target;
    if (!d.dataset || !d.dataset.cat) return;
    if (norm(query).trim() || view === "fav") return;
    if (d.open) {
      openState = {};
      openState[d.dataset.cat] = true;
      listEl.querySelectorAll("details.cat[open]").forEach(function (o) {
        if (o !== d) o.open = false;
      });
    } else {
      openState[d.dataset.cat] = false;
    }
  }, true);

  listEl.addEventListener("click", function (e) {
    var row = e.target.closest(".item"); if (!row) return;
    var it = all.find(function (x) { return x.id === row.dataset.id; });
    if (e.target.closest(".say")) { speak(it.en.replace(/…/g, "").replace(/\s*\/\s*/g, ". ")); return; }
    if (e.target.closest(".star")) toggleFav(it.id);
  });
  function toggleFav(id) {
    if (!user) {
      setView("fav");
      return;
    }
    var on = !favs.has(id);
    if (on) favs.add(id); else favs.delete(id);
    saveLocal();
    if (sb && user) remoteSet(id, on);
    var y = window.scrollY;
    render();
    window.scrollTo(0, y);
  }

  var voice = null;
  function pickVoice() {
    var vs = speechSynthesis.getVoices().filter(function (v) { return LANGS[curLang].voice.test(v.lang); });
    var rank = function (v) { return /premium|enhanced|natural|neural|siri/i.test(v.name) ? 0 : /google/i.test(v.name) ? 1 : 2; };
    vs.sort(function (a, b) { return rank(a) - rank(b); });
    voice = vs[0] || null;
  }
  if (canSpeak) { pickVoice(); speechSynthesis.addEventListener("voiceschanged", pickVoice); }

  function speak(text) {
    try {
      speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(text);
      if (voice) u.voice = voice;
      u.lang = voice ? voice.lang : LANGS[curLang].lang;
      u.rate = 0.9;
      speechSynthesis.speak(u);
    } catch (e) {}
  }

  qEl.addEventListener("input", function () { query = qEl.value; render(); });
  (function () {
    var wrap = qEl.parentNode;
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "clear";
    btn.setAttribute("aria-label", "Cancella ricerca");
    btn.textContent = "✕";
    btn.hidden = true;
    wrap.appendChild(btn);
    function sync() { btn.hidden = !qEl.value; }
    qEl.addEventListener("input", sync);
    btn.addEventListener("click", function () {
      qEl.value = "";
      query = "";
      sync();
      render();
      qEl.focus();
    });
  })();
  $("#tab-all").addEventListener("click", function () { setView("all"); });
  $("#tab-fav").addEventListener("click", function () { setView("fav"); });
  function syncTabs() {
    var eff = (view !== "fav" && (topicOf() || singlePhrasal)) ? "phrasal" : view;
    ["all", "fav", "phrasal"].forEach(function (k) {
      var b = document.getElementById("tab-" + k);
      if (b) b.classList.toggle("active", eff === k);
    });
  }
  function setView(v) {
    view = v;
    ["all", "fav", "phrasal"].forEach(function (k) {
      var b = document.getElementById("tab-" + k);
      if (b) b.classList.toggle("active", v === k);
    });
    render();
  }
  var tabPhrasal = document.getElementById("tab-phrasal");
  if (tabPhrasal) tabPhrasal.addEventListener("click", function () { setView("phrasal"); });

  // ---- accesso facoltativo (Supabase) ----
  var cfg = window.APP_CONFIG || {};
  var authEl = $("#auth");

  var dlg = $("#loginDlg"), formEl = $("#loginForm"), emailEl = $("#loginEmail"),
      passEl = $("#loginPass"), msgEl = $("#loginMsg"), sendBtn = $("#loginSend"), mode = "in";

  var ALLOW_GUEST = true;   // true = mostra "Continua senza account"
  var guest = false;

  var langNameEl = $("#langName"), langFlagEl = $("#langFlag"), switching = false;

  function applyLangUI() {
    var L = LANGS[curLang];
    langNameEl.textContent = L.name;
    langFlagEl.src = L.flag; langFlagEl.alt = L.alt;
    document.title = L.name + " in the Pocket";
    qEl.placeholder = L.ph;
  }
  function setLang(code) {
    if (!loadLang(code)) return;
    openState = {};
    if (canSpeak) pickVoice();
    applyLangUI();
    render();
  }
  function switchLang(code) {
    if (switching || code === curLang || !DATA[code]) return;
    switching = true;
    setLang(code);
    drawAuth();
    formEl.hidden = true;
    document.body.classList.add("locked");
    dlg.showModal();
    enterApp();
    setTimeout(function () { switching = false; }, 3200);
  }
  document.addEventListener("click", function () {
    var m = document.getElementById("acctMenu"); if (m) m.hidden = true;
  });

  function isLocked() { return document.body.classList.contains("locked"); }

  function playReveal() {
  var b = document.body;
  b.classList.add("reveal");
  setTimeout(function () { b.classList.remove("reveal"); }, 1300);
  }

  function neuralBurst(host) {
    var cv = document.createElement("canvas");
    cv.className = "neural";
    host.appendChild(cv);
    var ctx = cv.getContext("2d");
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var W = host.clientWidth, H = host.clientHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var bg = (getComputedStyle(host).backgroundColor.match(/[\d.]+/g) || [255, 255, 255]).map(Number);
    var lum = 0.299 * bg[0] + 0.587 * bg[1] + 0.114 * bg[2];
    ctx.fillStyle = lum < 128 ? "rgb(205,232,255)" : "rgb(26,34,54)";

    var N = Math.round(Math.max(4500, Math.min(12000, (W * H) / 180)));
    var R0 = Math.min(W, H) * 0.5;
    var kd = Math.max(0.9, Math.min(1.4, Math.min(W, H) / 700));

    var S = [
      { n: 0.62, sx: 0.75, sy: 1.00, ox: -0.06, oy: -0.04, tw0: 0.3,  tw1: 1.3,  twa: 0.9, ph: 0.0, rz: -0.25, th: 0.14 },
      { n: 0.38, sx: 1.35, sy: 0.38, ox:  0.10, oy:  0.14, tw0: -0.4, tw1: -1.1, twa: 0.8, ph: 2.1, rz:  0.12, th: 0.12 }
    ];

    var b = [], i, a, r, ang, k;
    for (i = 0; i < N; i++) {
      do {
        a = Math.random() * 2 - 1; r = Math.random() * 2 - 1;
      } while (a * a + r * r > 1);
      ang = Math.random() * Math.PI * 2;
      b.push({
        a: a, b: r,
        c: Math.random() + Math.random() + Math.random() - 1.5,
        s: i < N * S[0].n ? 0 : 1,
        ph: Math.random() * 6.283,
        ex: Math.cos(ang) * (0.5 + Math.random()), ey: Math.sin(ang) * (0.5 + Math.random())
      });
    }

    var t0 = performance.now(), raf = 0, alive = true;
    var T_DISP = 1.9, D_DISP = 0.8;
    requestAnimationFrame(function () { cv.classList.add("on"); });

    function frame(now) {
      if (!alive) return;
      var t = (now - t0) / 1000;
      var g = Math.min(1, t / 0.9); g = 1 - Math.pow(1 - g, 3);
      var R = R0 * (0.1 + 0.9 * g);
      var disp = Math.max(0, Math.min(1, (t - T_DISP) / D_DISP));
      var spread = disp * disp * Math.min(W, H) * 0.35;

      var j, s, rz;
      for (j = 0; j < S.length; j++) {
        s = S[j];
        s.cx = W / 2 + W * (s.ox + 0.06 * Math.sin(0.6 * t + s.ph)) * g;
        s.cy = H / 2 + H * (s.oy + 0.05 * Math.sin(0.8 * t + s.ph + 1)) * g;
        rz = s.rz + 0.25 * Math.sin(0.5 * t + s.ph);
        s.cr = Math.cos(rz); s.sr = Math.sin(rz);
      }

      ctx.clearRect(0, 0, W, H);
      ctx.globalAlpha = 1 - disp;
      var p, X, Y, th, ct, st, c, x, y, z, f, u, v, px, py, dot, fl;
      for (i = 0; i < N; i++) {
        p = b[i]; s = S[p.s];
        X = p.a * s.sx; Y = p.b * s.sy;
        th = s.tw0 + s.tw1 * p.b + s.twa * Math.sin(0.8 * t + s.ph + p.b * 1.5);
        ct = Math.cos(th); st = Math.sin(th);
        c = p.c * s.th;
        x = X * ct + c * st;
        z = -X * st + c * ct;
        y = Y + 0.12 * Math.sin(2.2 * X + 0.9 * t + s.ph);
        fl = 0.012 * Math.sin(7 * t + p.ph);
        x += fl; y -= fl;
        f = 1 / Math.max(0.4, 1 - z * 0.25);
        u = x * R * f; v = y * R * f;
        px = s.cx + u * s.cr - v * s.sr + p.ex * spread;
        py = s.cy + u * s.sr + v * s.cr + p.ey * spread;
        dot = (0.9 + 0.5 * f) * kd;
        ctx.fillRect(px - dot / 2, py - dot / 2, dot, dot);
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);

    return function stop() {
      alive = false; cancelAnimationFrame(raf);
      if (cv.parentNode) cv.parentNode.removeChild(cv);
    };
  }
  function enterApp() {
    if (dlg.classList.contains("leaving") || dlg.classList.contains("morph")) return;
    var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!isLocked() || reduce) {
      document.body.classList.remove("locked");
      if (dlg.open) dlg.close();
      return;
    }
    dlg.classList.add("morph");
    var stop = neuralBurst(dlg);
    setTimeout(function () {
      document.body.classList.add("unveil");
      playReveal();
      dlg.classList.add("leaving");
    }, 2400);
    setTimeout(function () {
      stop();
      document.body.classList.remove("locked", "unveil");
      dlg.close();
      dlg.classList.remove("leaving", "morph");
    }, 3050);
  }
  function gate() {
    if (!sb || !dlg) return;
    var need = !user && !(ALLOW_GUEST && guest);
    if (need) {
      document.body.classList.add("locked");
      if (!dlg.open) openLogin();
    } else if (dlg.open) {
      enterApp();
    } else if (isLocked()) {
      document.body.classList.remove("locked");
      playReveal();
    }
  }
  
  function drawAuth() {
    if (!sb) return;
    authEl.hidden = false;
    if (user) {
      var initial = (user.email || "?").charAt(0).toUpperCase();
      var items = LANG_ORDER.filter(function (c) { return c !== curLang && DATA[c]; }).map(function (c) {
        return '<button type="button" data-lang="' + c + '">' + '<img class="flag" src="' + LANGS[c].flag + '" alt="" style="width:1.3em;height:.9em;object-fit:cover;border-radius:2px;margin-right:6px;vertical-align:-1px"> '
         + LANGS[c].name + ' in the Pocket' + (LANGS[c].beta ? " BETA" : "") + '</button>';
        }).join("");
      authEl.innerHTML = '<button id="acct" class="btn-login" aria-haspopup="menu" title="' + esc(user.email || "") + '"><span class="av">' + esc(initial) + '</span>Menu ▾</button>' +
        '<div id="acctMenu" class="acct-menu" hidden>' + items + '<button type="button" id="menuOut">🚪 Esci</button></div>';
      $("#acct").onclick = function (e) { e.stopPropagation(); var m = $("#acctMenu"); m.hidden = !m.hidden; };
      $("#acctMenu").onclick = function (e) {
        var b = e.target.closest("button"); if (!b) return;
        $("#acctMenu").hidden = true;
        if (b.id === "menuOut") sb.auth.signOut();
        else if (b.dataset.lang) switchLang(b.dataset.lang);
      };
    } else {
      authEl.innerHTML = '<button id="in" class="btn-login">Login</button>';
      $("#in").onclick = openLogin;
    }
  }

  function setMsg(t, kind) { msgEl.textContent = t; msgEl.className = "dlg-msg " + (kind || ""); }

  function setMode(m) {
    mode = m;
    $("#loginTitle").textContent = m === "in" ? "Accedi" : "Crea un account";
    sendBtn.textContent = m === "in" ? "Accedi" : "Registrati";
    $("#switchTxt").textContent = m === "in" ? "Non hai un account?" : "Hai già un account?";
    $("#loginSwitch").textContent = m === "in" ? "Registrati" : "Accedi";
    passEl.autocomplete = m === "in" ? "current-password" : "new-password";
    setMsg("", "");
  }

  function openLogin() {
    guest = false;
    document.body.classList.add("locked");
    formEl.hidden = false;
    setMode("in");

    if (!dlg.open) {
      if (dlg.showModal) dlg.showModal();
      else dlg.setAttribute("open", "");
    }

    emailEl.focus();
  }

  function friendly(err) {
    var m = (err && err.message || "").toLowerCase();
    if (m.indexOf("invalid login") >= 0) return "Email o password non corretti.";
    if (m.indexOf("already registered") >= 0) return "Esiste già un account con questa email: prova ad accedere.";
    if (m.indexOf("rate limit") >= 0) return "Troppi tentativi. Riprova tra poco.";
    if (m.indexOf("password") >= 0) return "La password non è valida (minimo 6 caratteri).";
    return "Operazione non riuscita. Riprova.";
  }

  if (dlg) {
    $("#loginCancel").addEventListener("click", function () { dlg.close(); });
    $("#loginSwitch").addEventListener("click", function () { setMode(mode === "in" ? "up" : "in"); });
    dlg.addEventListener("click", function (e) { if (e.target === dlg && !isLocked()) dlg.close(); });
    dlg.addEventListener("cancel", function (e) { if (isLocked()) e.preventDefault(); });
    dlg.addEventListener("close", function () { if (isLocked()) openLogin(); });
    var skip = $("#loginSkip");
    if (skip) {
      skip.hidden = !ALLOW_GUEST;
      skip.addEventListener("click", function () { guest = true; gate(); });
      
    }
    formEl.addEventListener("submit", function (e) {
      e.preventDefault();
      var email = emailEl.value.trim(), pass = passEl.value;
      if (!/^\S+@\S+\.\S+$/.test(email)) return setMsg("Controlla l'indirizzo email.", "err");
      if (pass.length < 6) return setMsg("La password deve avere almeno 6 caratteri.", "err");
      sendBtn.disabled = true;
      var call = mode === "in" ? sb.auth.signInWithPassword({ email: email, password: pass })
                              : sb.auth.signUp({ email: email, password: pass });
      call.then(function (r) {
        sendBtn.disabled = false;
        if (r.error) return setMsg(friendly(r.error), "err");
        if (!r.data.session) return setMsg("Account creato. Controlla la posta per confermarlo, poi accedi.", "ok");
        passEl.value = "";
        enterApp();
      }).catch(function () { sendBtn.disabled = false; setMsg("Connessione non riuscita. Riprova.", "err"); });
    });
  }

  function remoteSet(id, on) {
    var q = on ? sb.from("favorites").upsert({ user_id: user.id, phrase_id: id })
               : sb.from("favorites").delete().eq("user_id", user.id).eq("phrase_id", id);
    q.then(function (r) { if (r.error) console.warn("Salvataggio non riuscito:", r.error.message); });
  }

  function syncRemote() {
    if (!sb || !user) return;
    sb.from("favorites").select("phrase_id").then(function (r) {
      if (r.error) { console.warn(r.error.message); return; }
      var remote = new Set(r.data.map(function (x) { return x.phrase_id; }));
      var toPush = [];
      favs.forEach(function (id) { if (!remote.has(id)) toPush.push({ user_id: user.id, phrase_id: id }); });
      remote.forEach(function (id) { favs.add(id); });
      saveLocal(); render();
      if (toPush.length) sb.from("favorites").upsert(toPush).then(function () {});
    });
  }

  function initAuth() {
    if (!cfg.supabaseUrl || !cfg.supabaseAnonKey) return;
    document.body.classList.add("locked");
    var s = document.createElement("script");
    s.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";
    s.onerror = function () { document.body.classList.remove("locked"); };
    s.onload = function () {
      sb = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey);
      sb.auth.getSession().then(function (r) {
        user = r.data.session ? r.data.session.user : null;
        drawAuth(); syncRemote(); gate();
      });
      sb.auth.onAuthStateChange(function (event, session) {
        user = session ? session.user : null;
        if (event === "SIGNED_OUT") { favs.clear(); saveLocal(); setLang(LANG_ORDER[0]); }
        drawAuth(); syncRemote(); gate();
      });
    };
    document.head.appendChild(s);
  }
  loadLang(LANG_ORDER[0]);
  applyLangUI();
  render();
  initAuth();
})();
