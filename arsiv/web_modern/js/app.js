// 10 Parmak — çekirdek: veri, ekranlar, yazma motoru, klavye/eller/gösterge çizimi
(function () {
  'use strict';
  var APP = window.APP = {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  APP.$ = $; APP.$$ = $$;

  // ------------------------------------------------------------------ yardımcılar
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function fmtTime(sec) { sec = Math.max(0, Math.round(sec)); var m = Math.floor(sec / 60); return pad(m) + ':' + pad(sec % 60); }
  function fmtDate(t) { var d = new Date(t); return pad(d.getDate()) + '.' + pad(d.getMonth() + 1) + '.' + d.getFullYear() + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function num(v) { return (typeof v === 'number' && isFinite(v)) ? v : 0; } // NaN/Infinity koruması
  function now() { return (window.performance && performance.now) ? performance.now() : Date.now(); }
  APP.esc = esc; APP.fmtTime = fmtTime; APP.fmtDate = fmtDate; APP.num = num;

  function toast(msg, ms) {
    var t = $('#toast'); t.textContent = msg; t.classList.remove('hidden');
    clearTimeout(toast._t); toast._t = setTimeout(function () { t.classList.add('hidden'); }, ms || 2200);
  }
  APP.toast = toast;

  // ------------------------------------------------------------------ veri (localStorage)
  var STORE_KEY = 'onparmak_v1';
  var DB = null;
  function defaultDB() {
    return {
      version: 1,
      settings: { fullscreenStart: false, teacherPin: null, lessonLock: true, passAcc: 90, passNet: { acemi: 60, orta: 100, ileri: 120 } },
      users: [], activeUserId: null
    };
  }
  function defaultUser(name, pin, layout) {
    return {
      id: 'u' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      name: name, pin: pin || null, created: Date.now(), lastActive: null,
      layout: layout || 'q1', last: { f: 1, q: 1 },
      options: { mask: false, nobs: true, block: false, show: false },
      prefs: { theme: 'light', fontSize: 'normal', hands: true, keyboard: true, countdown: true, keySound: false, errSound: true, doneSound: true, symbol: '♦' },
      results: [], progress: {}, keyStats: {}, customTexts: []
    };
  }
  function fixUser(u) {
    var d = defaultUser(u.name);
    ['layout', 'last', 'options', 'prefs', 'results', 'progress', 'keyStats', 'customTexts'].forEach(function (k) {
      if (u[k] == null) u[k] = d[k];
    });
    u.options = Object.assign({}, d.options, u.options);
    u.prefs = Object.assign({}, d.prefs, u.prefs);
    u.last = Object.assign({}, d.last, u.last);
    if (!u.id) u.id = d.id;
    return u;
  }
  function load() {
    try { DB = JSON.parse(localStorage.getItem(STORE_KEY)); } catch (e) { DB = null; }
    if (!DB || !Array.isArray(DB.users)) DB = defaultDB();
    var d = defaultDB();
    DB.settings = Object.assign({}, d.settings, DB.settings);
    DB.settings.passNet = Object.assign({}, d.settings.passNet, DB.settings.passNet);
    DB.users.forEach(fixUser);
  }
  function save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(DB)); }
    catch (e) { toast('Kayıt yapılamadı: depolama dolu olabilir. Lütfen yedek alın.', 4000); }
  }
  APP.db = function () { return DB; };
  APP.setDB = function (d) { DB = d; load2(); save(); };
  function load2() { var d = defaultDB(); DB.settings = Object.assign({}, d.settings, DB.settings); DB.users.forEach(fixUser); }
  APP.save = save; APP.defaultUser = defaultUser; APP.fixUser = fixUser;
  APP.user = function () { return DB.users.filter(function (u) { return u.id === DB.activeUserId; })[0] || null; };

  // ------------------------------------------------------------------ dersler
  var LEVELS = {
    acemi: { name: 'Acemi düzeyi', from: 1, to: 58 },
    orta: { name: 'Orta düzey', from: 59, to: 80 },
    ileri: { name: 'İleri düzey', from: 81, to: 99 }
  };
  function fam(layout) { return layout === 'f' ? 'f' : 'q'; }
  function levelOf(n) { return n <= 58 ? 'acemi' : n <= 80 ? 'orta' : 'ileri'; }
  function lesson(f, n) { return window.DERSLER[f + n] || null; }
  function lessonTitle(f, n) { var l = lesson(f, n); return l ? l.t : (f.toUpperCase() + ' Ders ' + n); }
  function targetNet(n) { return DB.settings.passNet[levelOf(n)] || 60; }
  function isUnlocked(u, f, n) {
    if (!DB.settings.lessonLock || n <= 1) return true;
    var p = u.progress[f + (n - 1)];
    if (p && p.passed) return true;
    for (var i = n; i <= 99; i++) { var q = u.progress[f + i]; if (q && q.passed) return true; }
    return false;
  }
  APP.LEVELS = LEVELS; APP.fam = fam; APP.levelOf = levelOf; APP.lesson = lesson; APP.lessonTitle = lessonTitle;
  APP.targetNet = targetNet; APP.isUnlocked = isUnlocked;

  // ------------------------------------------------------------------ ses (WebAudio)
  var actx = null;
  function audio() {
    if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { actx = null; } }
    if (actx && actx.state === 'suspended') actx.resume();
    return actx;
  }
  function beep(freq, dur, type, vol, delay) {
    var a = audio(); if (!a) return;
    var t = a.currentTime + (delay || 0);
    var o = a.createOscillator(), g = a.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(vol || 0.08, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + dur + 0.02);
  }
  var SND = {
    key: function () { var u = APP.user(); if (u && u.prefs.keySound) beep(1800, 0.03, 'square', 0.025); },
    err: function () { var u = APP.user(); if (u && u.prefs.errSound) beep(180, 0.16, 'sawtooth', 0.06); },
    line: function () { var u = APP.user(); if (u && u.prefs.keySound) beep(1200, 0.07, 'sine', 0.05); },
    done: function (ok) {
      var u = APP.user(); if (!u || !u.prefs.doneSound) return;
      if (ok) { beep(660, 0.15, 'sine', 0.08); beep(880, 0.15, 'sine', 0.08, 0.15); beep(1320, 0.3, 'sine', 0.08, 0.3); }
      else { beep(440, 0.2, 'triangle', 0.07); beep(330, 0.3, 'triangle', 0.07, 0.2); }
    }
  };
  APP.SND = SND; APP.audio = audio;

  // ------------------------------------------------------------------ ekranlar
  function show(id) {
    $$('.screen').forEach(function (s) { s.classList.toggle('active', s.id === id); });
    var el = $('#' + id); if (el) el.focus({ preventScroll: true });
  }
  APP.show = show;

  function applyPrefs(u) {
    var b = document.body;
    var p = u ? u.prefs : { theme: 'light', fontSize: 'normal', hands: true, keyboard: true };
    b.classList.toggle('dark', p.theme === 'dark');
    b.classList.remove('fs-small', 'fs-large', 'fs-xlarge');
    if (p.fontSize && p.fontSize !== 'normal') b.classList.add('fs-' + p.fontSize);
    b.classList.toggle('no-hands', !p.hands);
    b.classList.toggle('no-keyboard', !p.keyboard);
  }
  APP.applyPrefs = applyPrefs;

  // ------------------------------------------------------------------ klavye çizimi
  function renderKeyboard(container, layoutName, opts) {
    opts = opts || {};
    var L = window.KLAVYE.LAYOUTS[layoutName];
    var html = '';
    L.rows.forEach(function (row) {
      html += '<div class="kb-row">';
      row.forEach(function (k) {
        if (k.gap) { html += '<div class="key gap" style="--w:' + k.w + '"></div>'; return; }
        var cls = ['key'];
        if (k.special) cls.push('special');
        if (k.bump) cls.push('bump');
        if (k.divider) cls.push('divider');
        if (k.top) cls.push('top');
        if (k.bottom) cls.push('bottom');
        var inner = '';
        if (k.special) inner = esc(k.label);
        else {
          var isLetter = k.up && k.up === k.lo.toLocaleUpperCase('tr') && k.up !== k.lo;
          if (isLetter) { cls.push('letter'); inner = '<span class="lo">' + esc(k.up) + '</span>'; }
          else inner = (k.up ? '<span class="up">' + esc(k.up) + '</span>' : '') + '<span class="lo">' + esc(k.lo) + '</span>';
          if (k.ag && !opts.mini) inner += '<span class="ag">' + esc(k.ag) + '</span>';
        }
        html += '<div class="' + cls.join(' ') + '" data-id="' + k.id + '" style="--w:' + k.w + '">' + inner + '<span class="heat"></span></div>';
      });
      html += '</div>';
    });
    container.innerHTML = html;
  }
  APP.renderKeyboard = renderKeyboard;

  // Isı haritası: tuş başına hata oranı
  function heatFor(u, layoutName) {
    var L = window.KLAVYE.LAYOUTS[layoutName], res = {};
    Object.keys(u.keyStats || {}).forEach(function (ch) {
      var st = u.keyStats[ch]; var m = L.map[ch];
      if (!m) return;
      var r = res[m.key] || (res[m.key] = { hit: 0, err: 0 });
      r.hit += st.hit || 0; r.err += st.err || 0;
    });
    return res;
  }
  function paintHeat(container, u, layoutName) {
    var h = heatFor(u, layoutName);
    $$('.key', container).forEach(function (el) {
      var r = h[el.getAttribute('data-id')]; var hs = $('.heat', el);
      if (!hs) return;
      if (!r || r.hit < 3) { hs.style.background = ''; el.title = ''; return; }
      var rate = r.err / r.hit;
      var a = Math.min(0.85, rate * 3);
      hs.style.background = 'rgba(220,40,30,' + a.toFixed(2) + ')';
      el.title = Math.round(rate * 100) + '% hata (' + r.err + '/' + r.hit + ')';
    });
  }
  function clearHeat(container) { $$('.heat', container).forEach(function (h) { h.style.background = ''; }); }
  APP.heatFor = heatFor; APP.paintHeat = paintHeat; APP.clearHeat = clearHeat;

  // ------------------------------------------------------------------ eller (SVG)
  function renderHands() {
    var svg = $('#hands');
    var fingers = {
      L5: { x: 46, h: 78, w: 30, rot: -14 }, L4: { x: 92, h: 104, w: 33, rot: -6 }, L3: { x: 140, h: 116, w: 34, rot: 0 }, L2: { x: 188, h: 104, w: 34, rot: 6 },
      L1: { x: 236, h: 66, w: 34, rot: 48, y: 150 }
    };
    var skin = '<defs><linearGradient id="skin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f7d6bf"/><stop offset="1" stop-color="#d9a07f"/></linearGradient></defs>';
    function hand(side) {
      var out = '<g class="hand ' + side + '"' + (side === 'R' ? ' transform="translate(640,0) scale(-1,1)"' : '') + '>';
      out += '<path d="M40 150 Q40 120 60 118 L230 118 Q258 120 262 150 L250 210 L52 210 Z" fill="url(#skin)" stroke="#b47e60" stroke-width="1.5"/>';
      Object.keys(fingers).forEach(function (k) {
        var f = fingers[k], id = side + k.slice(1);
        var baseY = f.y || 128, top = baseY - f.h;
        out += '<g transform="rotate(' + f.rot + ' ' + (f.x + f.w / 2) + ' ' + baseY + ')">';
        out += '<rect class="finger" x="' + f.x + '" y="' + top + '" width="' + f.w + '" height="' + (f.h + 14) + '" rx="' + (f.w / 2) + '" fill="url(#skin)" stroke="#b47e60" stroke-width="1.5"/>';
        out += '<rect x="' + (f.x + 6) + '" y="' + (top + 4) + '" width="' + (f.w - 12) + '" height="' + (f.w * 0.55) + '" rx="5" fill="#fbe6da" stroke="#d6a98d" stroke-width="1"/>';
        out += '<circle class="tip" id="tip-' + id + '" cx="' + (f.x + f.w / 2) + '" cy="' + (top + f.w / 2) + '" r="' + (f.w / 2 - 2) + '"/>';
        out += '</g>';
      });
      return out + '</g>';
    }
    svg.innerHTML = skin + hand('L') + hand('R');
  }

  // ------------------------------------------------------------------ hız göstergesi (SVG)
  var GAUGE_MAX = 500;
  function gaugeAngle(v) { return -120 + 240 * Math.min(1, Math.max(0, v / GAUGE_MAX)); }
  function polar(cx, cy, r, deg) { var a = (deg - 90) * Math.PI / 180; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; }
  function arc(r, a1, a2) {
    var p1 = polar(150, 150, r, a1), p2 = polar(150, 150, r, a2);
    return 'M' + p1[0].toFixed(1) + ' ' + p1[1].toFixed(1) + ' A' + r + ' ' + r + ' 0 ' + (a2 - a1 > 180 ? 1 : 0) + ' 1 ' + p2[0].toFixed(1) + ' ' + p2[1].toFixed(1);
  }
  function renderGauge() {
    var g = $('#gauge');
    var s = '<defs><radialGradient id="gbez" cx=".4" cy=".35"><stop offset="0" stop-color="#ffffff"/><stop offset=".7" stop-color="#b8c2d0"/><stop offset="1" stop-color="#6d7a8f"/></radialGradient>' +
      '<radialGradient id="gface" cx=".45" cy=".4"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#c9d1dc"/></radialGradient></defs>';
    s += '<circle cx="150" cy="150" r="146" fill="url(#gbez)"/><circle cx="150" cy="150" r="128" fill="url(#gface)" stroke="#3b4658" stroke-width="3"/>';
    s += '<path d="' + arc(116, gaugeAngle(150), gaugeAngle(300)) + '" stroke="#2fb34a" stroke-width="10" fill="none"/>';
    s += '<path d="' + arc(116, gaugeAngle(300), gaugeAngle(350)) + '" stroke="#f2c623" stroke-width="10" fill="none"/>';
    s += '<path d="' + arc(116, gaugeAngle(350), gaugeAngle(500)) + '" stroke="#e0261b" stroke-width="10" fill="none"/>';
    for (var v = 0; v <= GAUGE_MAX; v += 25) {
      var big = v % 100 === 0, a = gaugeAngle(v);
      var p1 = polar(150, 150, 122, a), p2 = polar(150, 150, big ? 100 : 110, a);
      s += '<line x1="' + p1[0].toFixed(1) + '" y1="' + p1[1].toFixed(1) + '" x2="' + p2[0].toFixed(1) + '" y2="' + p2[1].toFixed(1) + '" stroke="#1d2430" stroke-width="' + (big ? 4 : 2) + '" stroke-linecap="round"/>';
      if (big) { var t = polar(150, 150, 82, a); s += '<text x="' + t[0].toFixed(1) + '" y="' + (t[1] + 6).toFixed(1) + '" text-anchor="middle" font-size="17" fill="#1d2430">' + v + '</text>'; }
    }
    s += '<g class="needle" id="needle" style="transform: rotate(' + gaugeAngle(0) + 'deg)"><path d="M146 150 L150 40 L154 150 Z" fill="#1d2430"/><line x1="150" y1="150" x2="150" y2="176" stroke="#1d2430" stroke-width="6"/></g>';
    s += '<circle cx="150" cy="150" r="12" fill="url(#gbez)" stroke="#3b4658" stroke-width="2"/>';
    g.innerHTML = s;
  }
  function setGauge(v, live) {
    v = Math.round(num(v));
    $('#needle').style.transform = 'rotate(' + gaugeAngle(v) + 'deg)';
    $('#gauge-value').textContent = v;
    $('#gauge-live').textContent = live != null ? ('anlık: ' + Math.round(num(live))) : '';
  }

  // ------------------------------------------------------------------ yazma oturumu
  // S.mode: 'lesson' | 'test' | 'custom' | 'drill'
  var S = null;
  var tick = null;
  function newSession(cfg) {
    return {
      mode: cfg.mode, title: cfg.title, fam: cfg.fam || null, n: cfg.n || null, textId: cfg.textId || null,
      lines: cfg.lines.slice(), lineIdx: 0, buf: [], state: 'idle',
      startT: 0, pausedMs: 0, pauseT: 0,
      keystrokes: 0, errors: 0, doneChars: 0, doneCorrect: 0, stamps: [],
      limitSec: cfg.limitSec || 0, refill: cfg.refill || null, errKeys: {}
    };
  }
  function activeMs() {
    if (!S || !S.startT) return 0;
    var end = S.state === 'paused' ? S.pauseT : (S.state === 'done' ? S.endT : now());
    return Math.max(0, end - S.startT - S.pausedMs);
  }
  function metrics() {
    var ms = activeMs(), min = ms / 60000;
    var typed = S.doneChars + S.buf.length;
    var correct = S.doneCorrect + S.buf.filter(function (b) { return b.ok; }).length;
    var gross = min > 0 ? typed / min : 0;
    var net = min > 0 ? correct / min : 0;
    var acc = S.keystrokes > 0 ? (S.keystrokes - S.errors) / S.keystrokes * 100 : 0;
    return { sec: ms / 1000, typed: typed, correct: correct, gross: num(gross), net: num(net), acc: num(acc), errors: S.errors, keystrokes: S.keystrokes };
  }
  function successIndex(m, target) {
    if (!m.keystrokes) return 0;
    return Math.round(Math.max(0, Math.min(100, m.acc * Math.min(1, m.net / (target || 60)))));
  }
  APP.successIndex = successIndex;
  APP.session = function () { return S; };

  function loadExercise(cfg) {
    if (S && (S.state === 'running' || S.state === 'paused' || S.state === 'countdown')) stopRun(true);
    S = newSession(cfg);
    renderAll();
    updateButtons();
  }
  APP.loadExercise = loadExercise;

  function loadLesson(n, f) {
    var u = APP.user();
    f = f || fam(u.layout);
    n = Math.max(1, Math.min(99, n | 0));
    var l = lesson(f, n);
    if (!l) { toast('Ders bulunamadı.'); return; }
    u.last[f] = n; save();
    loadExercise({ mode: 'lesson', title: l.t, fam: f, n: n, lines: l.l });
  }
  APP.loadLesson = loadLesson;

  function start() {
    if (!S) return;
    if (S.state === 'running' || S.state === 'countdown') return;
    if (S.state === 'paused') { resume(); return; }
    if (S.state === 'done') { S = newSession({ mode: S.mode, title: S.title, fam: S.fam, n: S.n, textId: S.textId, lines: S.origLines || S.lines, limitSec: S.limitSec, refill: S.refill }); }
    S.origLines = S.lines.slice();
    audio();
    var u = APP.user();
    focusInput();
    if (u.prefs.countdown) {
      S.state = 'countdown'; updateButtons();
      var c = 3, el = $('#countdown');
      el.textContent = c; el.classList.remove('hidden');
      var iv = setInterval(function () {
        if (!S || S.state !== 'countdown') { clearInterval(iv); el.classList.add('hidden'); return; }
        c--;
        if (c <= 0) { clearInterval(iv); el.classList.add('hidden'); begin(); }
        else el.textContent = c;
      }, 700);
    } else begin();
  }
  function begin() {
    S.state = 'running'; S.startT = now(); S.pausedMs = 0;
    updateButtons(); renderAll(); focusInput();
    clearInterval(tick); tick = setInterval(onTick, 250);
  }
  function pause() {
    if (!S || S.state !== 'running') return;
    S.state = 'paused'; S.pauseT = now();
    $('#pause-overlay').classList.remove('hidden');
    updateButtons();
  }
  function resume() {
    if (!S || S.state !== 'paused') return;
    S.pausedMs += now() - S.pauseT; S.state = 'running';
    $('#pause-overlay').classList.add('hidden');
    updateButtons(); focusInput();
  }
  function togglePause() { if (!S) return; if (S.state === 'running') pause(); else if (S.state === 'paused') resume(); }
  APP.pause = pause; APP.resume = resume;

  function stopRun(silent) {
    if (!S) return;
    if (S.state === 'countdown') { S.state = 'idle'; $('#countdown').classList.add('hidden'); updateButtons(); return; }
    if (S.state !== 'running' && S.state !== 'paused') return;
    finish(false, silent);
  }
  APP.stopRun = stopRun;

  function finish(complete, silent) {
    if (S.state === 'paused') S.pausedMs += now() - S.pauseT;
    S.endT = now(); S.state = 'done';
    clearInterval(tick);
    $('#pause-overlay').classList.add('hidden');
    var m = metrics();
    updateButtons();
    if (!m.keystrokes) { if (!silent) toast('Hiç yazılmadığı için sonuç kaydedilmedi.'); resetView(); return; }
    var u = APP.user();
    var target = S.mode === 'lesson' ? targetNet(S.n) : (DB.settings.passNet.orta || 100);
    var passed = S.mode === 'lesson' && complete && m.acc >= DB.settings.passAcc && m.net >= target;
    var r = {
      t: Date.now(), type: S.mode, key: S.mode === 'lesson' ? S.fam + S.n : null, title: S.title,
      sec: Math.round(m.sec), typed: m.typed, correct: m.correct, keystrokes: m.keystrokes, errors: m.errors,
      gross: Math.round(m.gross), net: Math.round(m.net), acc: Math.round(m.acc * 10) / 10,
      index: successIndex(m, target), complete: !!complete, passed: !!passed, target: target,
      layout: u.layout, limit: S.limitSec || 0, errKeys: S.errKeys
    };
    u.results.push(r);
    if (u.results.length > 3000) u.results.splice(0, u.results.length - 3000);
    u.lastActive = r.t;
    if (r.key) {
      var p = u.progress[r.key] || (u.progress[r.key] = { tries: 0, bestNet: 0, bestAcc: 0, passed: false });
      p.tries++;
      if (complete) { p.bestNet = Math.max(p.bestNet, r.net); p.bestAcc = Math.max(p.bestAcc, r.acc); }
      if (passed) { p.passed = true; p.passedAt = p.passedAt || r.t; }
    }
    save();
    SND.done(passed || (S.mode !== 'lesson' && complete));
    renderAll();
    if (!silent && APP.showReport) APP.showReport(r);
  }

  function resetView() { if (S) { S.state = 'idle'; S.lineIdx = 0; S.buf = []; } renderAll(); updateButtons(); setGauge(0); }

  function onTick() {
    if (!S || S.state !== 'running') return;
    var m = metrics();
    if (m.sec >= 3) {
      var cutoff = now() - 10000;
      while (S.stamps.length && S.stamps[0] < cutoff) S.stamps.shift();
      var live = m.sec >= 10 ? S.stamps.length * 6 : null;
      setGauge(m.net, live);
    }
    renderProgress(m);
    if (S.limitSec && m.sec >= S.limitSec) finish(true);
  }

  // ------------------------------------------------------------------ giriş işleme
  function currentLine() { return S.lines[S.lineIdx] || ''; }
  function expectedChar() { var l = currentLine(); return S.buf.length < l.length ? l[S.buf.length] : '\n'; }
  function recordKey(exp, ok) {
    var u = APP.user(); var k = exp === '\n' ? '\n' : exp;
    var st = u.keyStats[k] || (u.keyStats[k] = { hit: 0, err: 0 });
    st.hit++; if (!ok) { st.err++; S.errKeys[k] = (S.errKeys[k] || 0) + 1; }
  }
  function typeChar(ch) {
    if (!S || S.state !== 'running') return;
    var u = APP.user(), o = u.options;
    var exp = expectedChar();
    S.keystrokes++; S.stamps.push(now());
    if (exp === '\n') { // satır sonu: Enter bekleniyor
      S.errors++; recordKey('\n', false); SND.err(); flash(); pressKey(ch, true); renderAll(); return;
    }
    var ok = ch === exp;
    recordKey(exp, ok);
    if (!ok) { S.errors++; SND.err(); pressKey(ch, true); if (o.block) { flash(); renderAll(); return; } }
    else { SND.key(); pressKey(ch, false); }
    S.buf.push({ ch: ch, ok: ok });
    if (S.mode === 'test' || S.mode === 'custom' || S.mode === 'drill') { /* aynı akış */ }
    renderAll();
  }
  function pressEnter() {
    if (!S) return;
    if (S.state === 'idle' || S.state === 'done') { start(); return; }
    if (S.state !== 'running') return;
    var line = currentLine();
    S.keystrokes++; S.stamps.push(now());
    if (S.buf.length < line.length) { S.errors++; recordKey(expectedChar(), false); SND.err(); flash(); renderAll(); return; }
    recordKey('\n', true);
    S.doneChars += S.buf.length + 1;
    S.doneCorrect += S.buf.filter(function (b) { return b.ok; }).length + 1;
    S.buf = []; S.lineIdx++;
    SND.line(); pressKey('\n', false);
    if (S.lineIdx >= S.lines.length) {
      if (S.refill) { S.lines = S.lines.concat(S.refill()); }
      else { finish(true); return; }
    }
    renderAll();
  }
  function backspace() {
    if (!S || S.state !== 'running') return;
    if (APP.user().options.nobs) { SND.err(); flash(); return; }
    if (S.buf.length) S.buf.pop();
    renderAll();
  }
  function flash() { var el = $('#input-line'); el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); }
  function pressKey(ch, wrong) {
    var info = window.KLAVYE.keysFor(APP.user().layout, ch);
    if (!info) return;
    var els = $$('#keyboard .key[data-id="' + info.keys[0] + '"]');
    els.forEach(function (el) {
      el.classList.add(wrong ? 'wrong' : 'press');
      setTimeout(function () { el.classList.remove('wrong', 'press'); }, wrong ? 260 : 110);
    });
  }

  function focusInput() { var t = $('#hidden-input'); if (document.activeElement !== t) t.focus({ preventScroll: true }); }
  APP.focusInput = focusInput;

  function bindInput() {
    var ta = $('#hidden-input');
    var composing = false;
    ta.addEventListener('compositionstart', function () { composing = true; });
    ta.addEventListener('compositionend', function () { composing = false; flushTA(); });
    ta.addEventListener('beforeinput', function (e) {
      if (e.inputType === 'insertFromPaste' || e.inputType === 'insertFromDrop' || e.inputType === 'insertFromYank') {
        e.preventDefault(); toast('Yapıştırma kapalı: lütfen yazarak çalışın.');
      }
    });
    ta.addEventListener('paste', function (e) { e.preventDefault(); toast('Yapıştırma kapalı: lütfen yazarak çalışın.'); });
    ta.addEventListener('drop', function (e) { e.preventDefault(); });
    ta.addEventListener('input', function () { if (!composing) flushTA(); });
    function flushTA() {
      var v = ta.value; ta.value = '';
      for (var i = 0; i < v.length; i++) {
        var ch = v[i];
        if (ch === '\n' || ch === '\r') { pressEnter(); continue; }
        if (ch === '\t') continue;
        typeChar(ch);
      }
    }
    ta.addEventListener('keydown', function (e) {
      updateCaps(e);
      if (APP.modalOpen && APP.modalOpen()) return;
      if (e.key === 'Enter') { e.preventDefault(); pressEnter(); }
      else if (e.key === 'Backspace') { e.preventDefault(); backspace(); }
      else if (e.key === 'Escape') { e.preventDefault(); togglePause(); }
      else if (e.key === 'Tab') { e.preventDefault(); }
      else if ((e.ctrlKey || e.metaKey) && !e.altKey && (e.key === 'v' || e.key === 'V')) { e.preventDefault(); toast('Yapıştırma kapalı: lütfen yazarak çalışın.'); }
    });
    ta.addEventListener('keyup', updateCaps);
    // ana ekranda tıklayınca odağı yazma alanına ver
    $('#screen-main').addEventListener('mousedown', function (e) {
      if (e.target.closest('button, input, label, select, a, .toolbar')) return;
      setTimeout(focusInput, 0);
    });
    $('#typing-panel').addEventListener('click', function (e) { if (!e.target.closest('button, input, label')) focusInput(); });
    window.addEventListener('blur', function () { if (S && S.state === 'running') pause(); });
    document.addEventListener('visibilitychange', function () { if (document.hidden && S && S.state === 'running') pause(); });
    document.addEventListener('keydown', function (e) {
      if (!$('#screen-main').classList.contains('active')) return;
      if (APP.modalOpen && APP.modalOpen()) return;
      if (document.activeElement === ta) return;
      if (document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
      if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); if (e.key === 'Enter') pressEnter(); else togglePause(); focusInput(); }
    });
  }
  function updateCaps(e) {
    if (!e.getModifierState) return;
    var on = e.getModifierState('CapsLock');
    $('#caps-led').classList.toggle('on', on);
    $('#caps-warn').classList.toggle('hidden', !on);
  }

  // ------------------------------------------------------------------ çizim
  var lastHl = [];
  function renderAll() {
    if (!S) return;
    renderLines(); renderHighlight(); renderProgress(S.state === 'idle' ? null : metrics()); renderInfo();
  }
  APP.renderAll = function () { renderAll(); };

  function renderLines() {
    var u = APP.user(), o = u.options;
    var sample = $('#sample-line'), input = $('#input-line');
    if (S.state === 'idle' || S.state === 'countdown') {
      sample.textContent = S.state === 'countdown' ? (S.lines[0] || '') : '';
      input.innerHTML = '<span class="caret"></span>';
      if (S.state === 'idle') sample.innerHTML = '<span style="opacity:.55">▶ Başlat düğmesine veya Enter tuşuna basın</span>';
      return;
    }
    if (S.state === 'done') { sample.innerHTML = ''; input.innerHTML = ''; return; }
    var line = currentLine(), h = '';
    for (var i = 0; i < line.length; i++) {
      var c = esc(line[i]);
      if (i < S.buf.length) h += '<span class="' + (S.buf[i].ok ? 'c-ok' : 'c-bad') + '">' + c + '</span>';
      else if (i === S.buf.length) h += '<span class="c-cur">' + c + '</span>';
      else h += c;
    }
    h += '<span class="c-enter' + (S.buf.length >= line.length ? ' c-cur' : '') + '">↵</span>';
    sample.innerHTML = h;
    var ih = '';
    S.buf.forEach(function (b) {
      if (o.mask) ih += '*';
      else if (!b.ok && o.show) ih += '<span class="bad">' + esc(u.prefs.symbol || '♦') + '</span>';
      else ih += esc(b.ch);
    });
    input.innerHTML = ih + '<span class="caret"></span>';
    // uzun satırlarda imleci görünür tut
    var cur = $('.c-cur', sample);
    if (cur) { var off = cur.offsetLeft - sample.clientWidth * 0.6; sample.scrollLeft = Math.max(0, off); }
    input.scrollLeft = input.scrollWidth;
  }

  function renderHighlight() {
    lastHl.forEach(function (el) { el.classList.remove('hl'); });
    lastHl = [];
    $$('#hands .tip.on').forEach(function (t) { t.classList.remove('on'); });
    if (!S || S.state !== 'running') return;
    var info = window.KLAVYE.keysFor(APP.user().layout, expectedChar());
    if (!info) return;
    info.keys.forEach(function (id) { $$('#keyboard .key[data-id="' + id + '"]').forEach(function (el) { el.classList.add('hl'); lastHl.push(el); }); });
    info.fingers.forEach(function (f) { var t = $('#tip-' + f); if (t) t.classList.add('on'); });
  }

  function renderProgress(m) {
    var total = S.limitSec ? 0 : S.lines.length;
    var done = Math.min(S.lineIdx, S.lines.length);
    if (S.limitSec) {
      var pct = m ? Math.min(100, m.sec / S.limitSec * 100) : 0;
      $('#progress-bar').style.width = pct + '%';
      $('#progress-text').textContent = 'Satır ' + (done + (S.state === 'running' ? 1 : 0));
      $('#time-text').textContent = 'Kalan ' + fmtTime(S.limitSec - (m ? m.sec : 0));
    } else {
      var frac = total ? (done + (S.state === 'running' ? Math.min(1, S.buf.length / Math.max(1, currentLine().length)) : 0)) / total : 0;
      if (S.state === 'done') frac = 1;
      $('#progress-bar').style.width = (frac * 100).toFixed(1) + '%';
      $('#progress-text').textContent = 'Satır ' + Math.min(total, done + (S.state === 'running' ? 1 : 0)) + ' / ' + total;
      $('#time-text').textContent = 'Süre ' + fmtTime(m ? m.sec : 0);
    }
    var tg = '';
    if (S.mode === 'lesson') tg = 'Hedef: %' + DB.settings.passAcc + ' doğruluk, ' + targetNet(S.n) + ' net kar/dk';
    else if (S.mode === 'test') tg = 'Hız testi • ' + Math.round(S.limitSec / 60) + ' dk';
    else tg = S.mode === 'drill' ? 'Zayıf tuş alıştırması' : 'Serbest metin';
    $('#target-text').textContent = tg;
  }

  function renderInfo() {
    var u = APP.user();
    $('#lesson-info').textContent = S.title || '—';
    $('#session-user').textContent = u.name;
    var st = $('#lesson-status'); st.className = 'pill status'; st.textContent = '';
    if (S.mode === 'lesson') {
      var p = u.progress[S.fam + S.n];
      if (p && p.passed) { st.classList.add('passed'); st.textContent = '✓ Geçildi • en iyi ' + p.bestNet + ' net'; }
      else if (p) st.textContent = p.tries + ' deneme • en iyi ' + (p.bestNet || 0) + ' net';
      else st.textContent = 'Yeni ders';
      if (!isUnlocked(u, S.fam, S.n)) st.textContent = '🔒 Kilitli ders (önceki dersi geçin)';
    } else if (S.mode === 'test') {
      var best = u.results.filter(function (r) { return r.type === 'test'; }).reduce(function (a, r) { return Math.max(a, r.net); }, 0);
      st.textContent = best ? 'En iyi test: ' + best + ' net' : 'İlk hız testi';
    } else st.textContent = S.lines.length + ' satır';
  }

  function updateButtons() {
    var st = S ? S.state : 'idle';
    var locked = S && S.mode === 'lesson' && !isUnlocked(APP.user(), S.fam, S.n);
    $('#btn-start').disabled = st === 'running' || st === 'countdown' || locked;
    $('#btn-pause').disabled = !(st === 'running' || st === 'paused');
    $('#btn-pause').textContent = st === 'paused' ? '▶' : '❚❚';
    $('#btn-stop').disabled = !(st === 'running' || st === 'paused' || st === 'countdown');
    var busy = st === 'running' || st === 'paused' || st === 'countdown';
    $$('#layout-radios input').forEach(function (r) { r.disabled = busy; });
    $$('#screen-main .toolbar .tb').forEach(function (b) {
      var act = b.getAttribute('data-act');
      if (act !== 'fullscreen' && act !== 'help') b.disabled = st === 'countdown';
    });
  }
  APP.updateButtons = updateButtons;

  // ------------------------------------------------------------------ ana ekrana giriş
  function enterMain() {
    var u = APP.user();
    applyPrefs(u);
    show('screen-main');
    renderKeyboard($('#keyboard'), u.layout);
    $('#heat-legend').classList.add('hidden');
    $$('#layout-radios input').forEach(function (r) { r.checked = r.value === u.layout; });
    $('#opt-mask').checked = u.options.mask; $('#opt-nobs').checked = u.options.nobs;
    $('#opt-block').checked = u.options.block; $('#opt-show').checked = u.options.show;
    setGauge(0);
    loadLesson(u.last[fam(u.layout)] || 1);
    focusInput();
  }
  APP.enterMain = enterMain;

  function bindMain() {
    $('#btn-start').addEventListener('click', function () { start(); });
    $('#btn-pause').addEventListener('click', function () { togglePause(); });
    $('#btn-resume').addEventListener('click', function () { resume(); });
    $('#btn-stop').addEventListener('click', function () { stopRun(false); });
    [['#opt-mask', 'mask'], ['#opt-nobs', 'nobs'], ['#opt-block', 'block'], ['#opt-show', 'show']].forEach(function (p) {
      $(p[0]).addEventListener('change', function (e) { var u = APP.user(); u.options[p[1]] = e.target.checked; save(); renderAll(); focusInput(); });
    });
    $$('#layout-radios input').forEach(function (r) {
      r.addEventListener('change', function () {
        var u = APP.user(); var oldFam = fam(u.layout);
        u.layout = r.value; save();
        renderKeyboard($('#keyboard'), u.layout);
        $('#heat-legend').classList.add('hidden');
        if (fam(u.layout) !== oldFam || !S || S.mode === 'lesson') loadLesson(u.last[fam(u.layout)] || 1);
        else renderAll();
        focusInput();
      });
    });
    $('#heat-off').addEventListener('click', function () { clearHeat($('#keyboard')); $('#heat-legend').classList.add('hidden'); });
  }

  // ------------------------------------------------------------------ başlat
  APP.initCore = function () {
    load();
    renderGauge(); renderHands();
    bindInput(); bindMain();
  };
})();
