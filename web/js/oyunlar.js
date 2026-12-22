// 10 Parmak — Oyunlar: oyun menüsü, 5 mini oyun + karışık oyun, puan tablosu ve rozetler.
// İnternetsiz çalışır. Sonuçlar kullanıcının kendi kaydında (u.games) tutulur; yedeklere de girer.
(function () {
  'use strict';
  var APP = window.APP, $ = APP.$, $$ = APP.$$, esc = APP.esc;
  var W = 944, H = 300; // oyun alanı (sahne birimi)
  var GROUND = H - 14;

  // ------------------------------------------------------------------ tanımlar
  var LEVELS = {
    kolay: { name: 'Kolay', mult: 1 },
    orta: { name: 'Orta', mult: 1.5 },
    zor: { name: 'Hızlı', mult: 2 }
  };
  var SETS = { ogrendigim: 'Öğrendiğim harfler', tum: 'Tüm kelimeler' };
  var GAMES = {
    dusen: { name: 'Düşen kelimeler', icon: 'i-g-fall', unit: 'puan', desc: 'Kelimeler yere değmeden yazın. 5 kelime kaçarsa oyun biter.', how: 'Kelimenin ilk harfine basınca o kelimeye kilitlenirsiniz. Bırakmak için Backspace.' },
    yaris: { name: 'Araba yarışı', icon: 'i-g-race', unit: 'm', desc: 'Doğru harf arabayı hızlandırır, yanlış harf yavaşlatır. 1 dakika.', how: 'Üstteki metni yazın. Kelimeler arasında boşluk tuşuna basın.' },
    av: { name: 'Harf avı', icon: 'i-g-hunt', unit: 'puan', desc: 'En çok zorlandığınız harfler altın renkli düşer ve çok puan getirir.', how: 'Düşen harflere basın. Altın harf 50, diğerleri 10 puan. Yanlış tuş 5 puan götürür.' },
    balon: { name: 'Balon patlat', icon: 'i-g-balloon', unit: 'puan', desc: 'Balonlar uçup gitmeden üzerlerindeki harfleri yazıp patlatın.', how: 'Kalpli balonu patlatırsanız bir can kazanırsınız.' },
    sprint: { name: '1 dakika sprint', icon: 'i-speed', unit: 'kar/dk', desc: 'Bir dakikada kaç doğru karakter yazabilirsiniz? Kendi rekorunuzu kırın.', how: 'Süre ilk tuşla başlar. Kelimeler arasında boşluk tuşuna basın.' },
    karisik: { name: 'Karışık oyun', icon: 'i-g-mix', unit: 'puan', desc: 'Beş oyun karışık sırayla, 30’ar saniye. Puanlar toplanır.', how: 'Beş oyun karışık sırayla gelir. Bu oyunda can bitmez, kaçırılan her hedef 20 puan götürür.' }
  };
  var ORDER = ['dusen', 'yaris', 'av', 'balon', 'sprint', 'karisik'];
  var MIX = ['dusen', 'yaris', 'av', 'balon', 'sprint'];
  var BADGES = {
    ilk: ['1.', 'İlk oyun', 'Bir oyunu bitirin.'],
    kelime50: ['50', '50 kelime', 'Oyunlarda toplam 50 kelime yazın.'],
    kelime500: ['500', '500 kelime', 'Oyunlarda toplam 500 kelime yazın.'],
    seri20: ['x20', '20’lik seri', 'Hiç hata yapmadan 20 hedefi üst üste vurun.'],
    hatasiz: ['%100', 'Hatasız dakika', 'Yarışı ya da sprinti en az 60 karakterle hatasız bitirin.'],
    hiz100: ['100', '100 kar/dk', 'Sprintte 100 kar/dk hıza ulaşın.'],
    hiz200: ['200', '200 kar/dk', 'Sprintte 200 kar/dk hıza ulaşın.'],
    birinci: ['1', 'Yarış birincisi', 'Araba yarışında rakibi geçin.'],
    avci: ['25', 'Harf avcısı', 'Bir Harf avında 25 altın harf yakalayın.'],
    hepsi: ['6/6', 'Hepsini denedi', 'Altı oyunun hepsini oynayın.']
  };
  var FINGER = {
    L5: 'sol serçe', L4: 'sol yüzük', L3: 'sol orta', L2: 'sol işaret', L1: 'başparmak',
    R1: 'başparmak', R2: 'sağ işaret', R3: 'sağ orta', R4: 'sağ yüzük', R5: 'sağ serçe'
  };

  // ------------------------------------------------------------------ kullanıcı verisi
  function fixGames(u) {
    var g = u.games || (u.games = {});
    g.prefs = Object.assign({ level: 'kolay', set: 'ogrendigim', hint: true }, g.prefs);
    if (!LEVELS[g.prefs.level]) g.prefs.level = 'kolay';
    if (!SETS[g.prefs.set]) g.prefs.set = 'ogrendigim';
    g.scores = g.scores || {}; g.plays = g.plays || {}; g.badges = g.badges || {};
    g.words = g.words || 0;
    return g;
  }
  function gdata() { return fixGames(APP.user()); }
  function sortScores(a) { return a.sort(function (x, y) { return y.s - x.s || x.t - y.t; }).slice(0, 10); }
  function best(g, id) { return g.scores[id] && g.scores[id][0] ? g.scores[id][0].s : 0; }
  // Yedekten birleştirme (menuler.js mergeUser çağırır)
  APP.mergeGames = function (target, src) {
    var a = fixGames(target), b = fixGames(src);
    Object.keys(b.scores).forEach(function (id) {
      var seen = {}, all = (a.scores[id] || []).concat(b.scores[id]);
      a.scores[id] = sortScores(all.filter(function (r) { var k = r.t + '|' + r.s; if (seen[k]) return false; seen[k] = 1; return true; }));
    });
    Object.keys(b.plays).forEach(function (id) { a.plays[id] = Math.max(a.plays[id] || 0, b.plays[id]); });
    Object.keys(b.badges).forEach(function (id) { a.badges[id] = Math.min(a.badges[id] || Infinity, b.badges[id]); });
    a.words = Math.max(a.words, b.words);
  };

  // ------------------------------------------------------------------ kelime seçimi
  function low(s) { return s.toLocaleLowerCase('tr'); }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  // Öğrencinin geldiği derse kadar gördüğü harfler
  function knownLetters(u) {
    var f = APP.fam(u.layout), n = Math.max(1, u.last[f] || 1), seen = {};
    for (var i = 1; i <= 99; i++) if (u.progress[f + i] && u.progress[f + i].passed) n = Math.max(n, i);
    for (i = 1; i <= n; i++) {
      var l = APP.lesson(f, i); if (!l) continue;
      low(l.l.join('')).split('').forEach(function (c) { if (/[a-zçğıöşü]/.test(c)) seen[c] = 1; });
    }
    return Object.keys(seen);
  }
  function allLetters() { return 'abcçdefgğhıijklmnoöprsştuüvyz'.split(''); }
  var KABA = /sik|göt|am[ıick]|piç|yar[ar]k|bok|döl|kak|çiş|mem|oç|mal|sıç|taş[aş]k|it$|öl/;
  // Henüz az harf öğrenilmişse, bilinen harflerden okunabilir heceler üretilir.
  function makeSyllables(letters, min, max, count) {
    var v = letters.filter(function (c) { return 'aeıioöuü'.indexOf(c) >= 0; });
    var c = letters.filter(function (x) { return 'aeıioöuü'.indexOf(x) < 0; });
    if (!v.length) v = letters; if (!c.length) c = letters;
    var out = [], seen = {};
    for (var i = 0; i < count * 8 && out.length < count; i++) {
      var len = min + Math.floor(Math.random() * (max - min + 1)), s = '', turn = Math.random() < 0.7;
      for (var j = 0; j < len; j++) { s += pick(turn ? c : v); turn = !turn; }
      if (!seen[s] && !KABA.test(s)) { seen[s] = 1; out.push(s); }
    }
    return out;
  }
  // Kelime havuzu: sık kelime ve sağlık dersleri + Türkçe metin dersleri (59-80)
  var POOL = null;
  function wordPool() {
    if (POOL) return POOL;
    var seen = {}, lines = [];
    (window.EK_DERSLER || []).forEach(function (d) { if (/^(sik|sag)/.test(d.id)) lines = lines.concat(d.l); });
    for (var i = 59; i <= 80; i++) { var l = window.DERSLER['q' + i]; if (l) lines = lines.concat(l.l); }
    POOL = [];
    lines.join(' ').split(/\s+/).forEach(function (w) {
      w = low(w.replace(/^[^A-Za-zÇĞİÖŞÜçğıöşü]+|[^A-Za-zÇĞİÖŞÜçğıöşü]+$/g, ''));
      if (w.length < 2 || seen[w] || !/^[abcçdefgğhıijklmnoöprsştuüvyz]+$/.test(w) || !/[aeıioöuü]/.test(w)) return;
      seen[w] = 1; POOL.push(w);
    });
    return POOL;
  }
  function buildWords(min, max) {
    var u = APP.user(), g = gdata(), allowed = null;
    if (g.prefs.set === 'ogrendigim') { allowed = {}; knownLetters(u).forEach(function (c) { allowed[c] = 1; }); }
    var seen = {}, list = [];
    wordPool().forEach(function (w) {
      w = low(w);
      if (w.length < min || w.length > max || seen[w] || !/^[a-zçğıöşü]+$/.test(w)) return;
      if (allowed && !w.split('').every(function (c) { return allowed[c]; })) return;
      seen[w] = 1; list.push(w);
    });
    if (list.length < 30) list = list.concat(makeSyllables(allowed ? Object.keys(allowed) : allLetters(), Math.min(min, 4), Math.min(max, 4), 30 - list.length).filter(function (w) { return !seen[w]; }));
    return list;
  }
  // Aynı kelime art arda gelmesin diye karıştırılmış torba
  function bag(list) { var b = []; return function () { if (!b.length) b = shuffle(list); return b.pop(); }; }
  function weakLetters() {
    var u = APP.user(), keys = APP.weakKeys(u, 6), measured = true;
    keys = keys.filter(function (k) { return k.length === 1 && window.KLAVYE.keysFor(u.layout, k); }).slice(0, 6);
    if (!keys.length) { // hiç veri yoksa: en son öğrenilen harfler
      measured = false;
      keys = (gdata().prefs.set === 'tum' ? shuffle(allLetters()) : knownLetters(u)).slice(-4);
    }
    return { keys: keys, measured: measured };
  }
  // Metin yazılan oyunlardaki (yarış, sprint) vuruşlar uzun vadeli tuş takibine de işlenir.
  function record(exp, ok, dt) {
    if (exp === ' ') return;
    APP.recordStat(APP.user(), exp, ok, dt);
  }

  // ------------------------------------------------------------------ çizim yardımcıları
  var cv, ctx, view = 1;
  var FONT = '"Segoe UI", "DejaVu Sans", Verdana, Tahoma, sans-serif';
  function fitCanvas() {
    if (!cv) return;
    var scale = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--scale')) || 1;
    view = Math.min(3, Math.max(1, scale * (window.devicePixelRatio || 1)));
    cv.width = Math.round(W * view); cv.height = Math.round(H * view);
  }
  function grad(y0, y1, stops) { var g = ctx.createLinearGradient(0, y0, 0, y1); stops.forEach(function (s) { g.addColorStop(s[0], s[1]); }); return g; }
  function rr(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function text(s, x, y, size, color, align, bold) {
    ctx.font = (bold ? 'bold ' : '') + size + 'px ' + FONT; ctx.fillStyle = color; ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y);
  }
  // Ekrandaki klavyenin tuşlarıyla aynı görünümde tuş
  var CAP = { normal: ['#ffffff', '#dfe6ef', '#8493a8'], ok: ['#45c13d', '#9bea8f', '#2d8a27'], gold: ['#ffc531', '#ffe58a', '#a86a06'], miss: ['#8d97a6', '#b5bfcd', '#5c6a80'] };
  function keycap(ch, x, y, s, kind) {
    var c = CAP[kind] || CAP.normal;
    rr(x, y, s, s, 3); ctx.fillStyle = grad(y, y + s, [[0, c[0]], [1, c[1]]]); ctx.fill();
    ctx.lineWidth = 1; ctx.strokeStyle = c[2]; ctx.stroke();
    text(ch, x + s / 2, y + s / 2 + 1, s * 0.66, '#000');
  }
  function sky() {
    var dark = document.body.classList.contains('dark');
    ctx.fillStyle = grad(0, H, dark ? [[0, '#5b6a80'], [1, '#2f3a4b']] : [[0, '#eaf4fe'], [0.55, '#b8c7d9'], [1, '#8d9db3']]);
    ctx.fillRect(0, 0, W, H);
  }
  function inkOnSky() { return document.body.classList.contains('dark') ? '#f2f5fa' : '#1d2738'; }

  // Patlama parçaları ve uçan puan yazıları
  var fx = [], calm = false;
  function burst(x, y, color) {
    if (calm) return;
    for (var i = 0; i < 14; i++) { var a = Math.random() * 6.28, v = rnd(30, 130); fx.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, life: 0.6, max: 0.6, color: color, r: rnd(1.5, 3.5) }); }
  }
  function floatText(s, x, y, color) { fx.push({ x: Math.max(30, Math.min(W - 30, x)), y: Math.max(16, y), vx: 0, vy: calm ? 0 : -34, life: 0.9, max: 0.9, color: color, s: s }); }
  function stepFx(dt) { fx = fx.filter(function (p) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; if (!p.s) p.vy += 220 * dt; return p.life > 0; }); }
  function drawFx() {
    fx.forEach(function (p) {
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      if (p.s) text(p.s, p.x, p.y, 15, p.color, 'center', true);
      else { ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.29); ctx.fill(); }
    });
    ctx.globalAlpha = 1;
  }

  // ------------------------------------------------------------------ oyun durumu
  var G = null; // geçerli oyun
  function lv() { return gdata().prefs.level; }
  function by(k, o, z) { return { kolay: k, orta: o, zor: z }[lv()]; }
  function addScore(n, x, y) { G.score = Math.max(0, G.score + n); if (x != null) floatText((n > 0 ? '+' : '') + n, x, y, n > 0 ? '#0d6b12' : '#b00000'); }
  function comboMult() { return Math.min(3, 1 + Math.floor(G.combo / 5) * 0.5); }
  function good() { G.combo++; G.maxCombo = Math.max(G.maxCombo, G.combo); }
  function bad() { G.errs++; G.combo = 0; APP.SND.err(); var a = $('#game-area'); a.classList.remove('shake'); void a.offsetWidth; a.classList.add('shake'); }
  function loseLife(x, y) {
    G.combo = 0; APP.SND.err();
    if (G.mixed) { addScore(-20, x, y); return; }
    G.lives--; floatText('♥ −1', x, y, '#b00000');
    if (G.lives <= 0) endGame();
  }

  // Kelime taşıyan hedefler (düşen kelimeler, balonlar) için ortak yazma mantığı
  function Targets() { this.items = []; this.cur = null; }
  Targets.prototype.first = function () { // en acil hedef
    return this.items.slice().sort(function (a, b) { return a.left() - b.left(); })[0] || null;
  };
  Targets.prototype.key = function (ch, done) {
    var it = this.cur;
    if (!it) {
      it = this.items.filter(function (x) { return x.w[0] === ch; }).sort(function (a, b) { return a.left() - b.left(); })[0];
      if (!it) { bad(); return; }
      this.cur = it;
    } else if (it.w[it.n] !== ch) { bad(); return; }
    it.n++; G.hits++; APP.SND.key();
    if (it.n >= it.w.length) { this.drop(it); good(); if (it.w.length > 1) G.words++; done(it); }
  };
  Targets.prototype.back = function () { if (this.cur) { this.cur.n = 0; this.cur = null; } };
  Targets.prototype.drop = function (it) { this.items.splice(this.items.indexOf(it), 1); if (this.cur === it) this.cur = null; };
  Targets.prototype.hint = function () { var it = this.cur || this.first(); return it ? it.w[it.n] : null; };
  Targets.prototype.typed = function () { return this.cur ? [this.cur.w.slice(0, this.cur.n), this.cur.w.slice(this.cur.n)] : ['', '']; };
  // Ekrandaki kelimelerle aynı harfle başlamayan bir kelime bulmaya çalışır
  function distinct(next, items) {
    var w; for (var i = 0; i < 12; i++) { w = next(); if (!items.some(function (x) { return x.w[0] === w[0]; })) return w; }
    return items.some(function (x) { return x.w === w; }) ? null : w;
  }
  function freeX(w, items, busy) {
    for (var i = 0; i < 16; i++) {
      var x = rnd(8, W - w - 8);
      if (!items.some(function (o) { return busy(o) && x < o.x + o.width + 12 && x + w + 12 > o.x; })) return x;
    }
    return null;
  }

  var MAKE = {};

  // ---------------------------------------------- 1) Düşen kelimeler
  MAKE.dusen = function () {
    var T = new Targets(), next = bag(buildWords(by(2, 3, 4), by(4, 6, 9))), wait = 0, bricks = [], level = 1, doneN = 0, S = 21;
    function floor() { return GROUND - bricks.length * (S + 2); }
    return {
      lives: 5,
      update: function (dt) {
        wait -= dt;
        if ((wait <= 0 || !T.items.length) && T.items.length < 9) {
          var w = distinct(next, T.items), x = w && freeX(w.length * S, T.items, function (o) { return o.y < 34; });
          if (w && x != null) {
            T.items.push({ w: w, n: 0, x: x, y: 0, width: w.length * S, left: function () { return floor() - this.y; } });
            wait = by(3.4, 2.4, 2.0) / (1 + (level - 1) * 0.08);
          } else wait = 0.25;
        }
        var v = by(14, 20, 27) * (1 + (level - 1) * 0.08) * (G.mixed ? 1.3 : 1);
        T.items.slice().forEach(function (it) {
          it.y += v * dt;
          if (it.y + S >= floor() && G.state === 'run') {
            T.drop(it); if (!G.mixed) bricks.push(it); loseLife(it.x + it.width / 2, floor() - 20);
          }
        });
      },
      key: function (ch) {
        T.key(ch, function (it) {
          addScore(Math.round(it.w.length * 10 * comboMult()), it.x + it.width / 2, it.y);
          burst(it.x + it.width / 2, it.y + S / 2, '#45c13d'); APP.SND.pop();
          if (++doneN % 10 === 0) { level++; floatText('Seviye ' + level, W / 2, 60, inkOnSky()); }
        });
      },
      back: function () { T.back(); }, hint: function () { return T.hint(); }, typed: function () { return T.typed(); },
      info: function () { return 'Seviye ' + level; },
      draw: function () {
        sky();
        ctx.fillStyle = grad(GROUND, H, [[0, '#7d8fa8'], [1, '#4d5c74']]); ctx.fillRect(0, GROUND, W, H - GROUND);
        bricks.forEach(function (b, i) { var y = GROUND - (i + 1) * (S + 2) + 1; b.w.split('').forEach(function (c, j) { keycap(c, b.x + j * S, y, S - 1, 'miss'); }); });
        ctx.setLineDash([5, 5]); ctx.strokeStyle = 'rgba(180,0,0,.45)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, floor()); ctx.lineTo(W, floor()); ctx.stroke(); ctx.setLineDash([]);
        T.items.forEach(function (it) {
          if (it === T.cur) { rr(it.x - 3, it.y - 3, it.width + 5, S + 5, 4); ctx.fillStyle = '#1d4fb8'; ctx.fill(); }
          it.w.split('').forEach(function (c, j) { keycap(c, it.x + j * S, it.y, S - 1, j < it.n ? 'ok' : 'normal'); });
        });
      }
    };
  };

  // ---------------------------------------------- 4) Balon patlat
  MAKE.balon = function () {
    var T = new Targets(), wait = 0, popped = 0, t = 0;
    var next = lv() === 'kolay' ? bag(gdata().prefs.set === 'tum' ? allLetters() : knownLetters(APP.user())) : bag(buildWords(by(1, 2, 3), by(1, 4, 6)));
    var COLORS = [['#ff9d92', '#cc140b'], ['#9cccff', '#0b4fc4'], ['#a6f09e', '#129b1b'], ['#ffe58a', '#e79a12'], ['#dcb6ff', '#7a3bb8']];
    return {
      lives: 5,
      update: function (dt) {
        t += dt; wait -= dt;
        if ((wait <= 0 || !T.items.length) && T.items.length < 10) {
          var w = distinct(next, T.items), r = w && Math.max(22, w.length * 6.2 + 12), x = w && freeX(r * 2, T.items, function (o) { return o.y > H - 70; });
          if (w && x != null) {
            var heart = !G.mixed && G.lives < 5 && Math.random() < 0.12;
            T.items.push({ w: w, n: 0, x: x, y: H - r, r: r, width: r * 2, heart: heart, c: heart ? ['#ffb3c8', '#d81b60'] : pick(COLORS), ph: rnd(0, 6), left: function () { return this.y; } });
            wait = by(1.9, 2.1, 1.9) / (1 + popped * 0.012);
          } else wait = 0.25;
        }
        var v = by(26, 27, 34) * (1 + popped * 0.008);
        T.items.slice().forEach(function (it) {
          it.y -= v * dt;
          if (it.y + it.r < 0 && G.state === 'run') { T.drop(it); loseLife(it.x + it.r, 24); }
        });
      },
      key: function (ch) {
        T.key(ch, function (it) {
          popped++; APP.SND.pop(); burst(it.x + it.r, it.y, it.c[1]);
          addScore(Math.round((it.w.length * 10 + 5) * comboMult()), it.x + it.r, it.y);
          if (it.heart) { G.lives = Math.min(5, G.lives + 1); floatText('♥ +1', it.x + it.r, it.y - 18, '#d81b60'); }
        });
      },
      back: function () { T.back(); }, hint: function () { return T.hint(); }, typed: function () { return T.typed(); },
      info: function () { return popped + ' balon'; },
      draw: function () {
        sky();
        ctx.fillStyle = 'rgba(255,255,255,.35)';
        [[120, 60, 34], [420, 110, 44], [740, 50, 38]].forEach(function (c) { ctx.beginPath(); ctx.ellipse(c[0], c[1], c[2] * 1.8, c[2] * 0.45, 0, 0, 6.29); ctx.ellipse(c[0] + 14, c[1] - 12, c[2], c[2] * 0.5, 0, 0, 6.29); ctx.fill(); });
        T.items.forEach(function (it) {
          var cx = it.x + it.r + (calm ? 0 : Math.sin(t * 1.4 + it.ph) * 4), cy = it.y;
          ctx.strokeStyle = 'rgba(40,50,70,.55)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(cx, cy + it.r); ctx.quadraticCurveTo(cx + 5, cy + it.r + 12, cx, cy + it.r + 24); ctx.stroke();
          var g = ctx.createRadialGradient(cx - it.r * 0.35, cy - it.r * 0.4, it.r * 0.1, cx, cy, it.r * 1.05); g.addColorStop(0, '#fff'); g.addColorStop(0.3, it.c[0]); g.addColorStop(1, it.c[1]);
          ctx.beginPath(); ctx.ellipse(cx, cy, it.r, it.r * 1.08, 0, 0, 6.29); ctx.fillStyle = g; ctx.fill();
          if (it === T.cur) { ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; ctx.stroke(); }
          if (it.heart) text('♥', cx, cy - it.r * 0.62, 13, '#fff');
          var fs = it.w.length === 1 ? 22 : 15; ctx.font = 'bold ' + fs + 'px ' + FONT;
          var tw = ctx.measureText(it.w).width, x0 = cx - tw / 2, a = it.w.slice(0, it.n);
          rr(x0 - 5, cy - fs * 0.68, tw + 10, fs * 1.36, 4); ctx.fillStyle = 'rgba(255,255,255,.88)'; ctx.fill();
          text(a, x0, cy + 1, fs, '#129b1b', 'left', true); text(it.w.slice(it.n), x0 + ctx.measureText(a).width, cy + 1, fs, '#111', 'left', true);
        });
      }
    };
  };

  // ---------------------------------------------- 3) Harf avı
  MAKE.av = function () {
    var weak = weakLetters(), items = [], wait = 0, stat = {}, golds = 0, lastCh = '';
    var plain = (gdata().prefs.set === 'tum' ? allLetters() : knownLetters(APP.user())).filter(function (c) { return weak.keys.indexOf(c) < 0; });
    weak.keys.forEach(function (k) { stat[k] = { hit: 0, miss: 0 }; });
    function urgent() { return items.slice().sort(function (a, b) { return b.y - a.y; })[0]; }
    return {
      limit: 60, weak: weak, stat: stat, golds: function () { return golds; },
      update: function (dt) {
        wait -= dt;
        if ((wait <= 0 || !items.length) && items.length < 12) {
          var gold = !plain.length || Math.random() < 0.45, src = gold ? weak.keys : plain, ch;
          for (var i = 0; i < 6; i++) { ch = pick(src); if (ch !== lastCh) break; }
          lastCh = ch;
          var s = gold ? 38 : 28, x = freeX(s, items, function (o) { return o.y < 44; });
          if (x != null) { items.push({ ch: ch, gold: gold, x: x, y: 0, s: s, width: s, v: by(38, 52, 72) * rnd(0.85, 1.15) }); wait = by(1.35, 0.95, 0.7); }
        }
        items.slice().forEach(function (it) {
          it.y += it.v * dt;
          if (it.y > H) { items.splice(items.indexOf(it), 1); G.combo = 0; if (it.gold) stat[it.ch].miss++; if (G.mixed && it.gold) addScore(-20, it.x + it.s / 2, H - 20); }
        });
      },
      key: function (ch) {
        var it = items.filter(function (x) { return x.ch === ch; }).sort(function (a, b) { return b.y - a.y; })[0];
        if (!it) { bad(); addScore(-5, W / 2, H - 30); return; }
        items.splice(items.indexOf(it), 1); G.hits++; good();
        if (it.gold) { stat[ch].hit++; golds++; }
        addScore(Math.round((it.gold ? 50 : 10) * comboMult()), it.x + it.s / 2, it.y); burst(it.x + it.s / 2, it.y + it.s / 2, it.gold ? '#ffc531' : '#ffffff'); APP.SND.key(); if (it.gold) APP.SND.pop();
      },
      hint: function () { var it = urgent(); return it ? it.ch : null; },
      info: function () { return golds + ' altın harf'; },
      draw: function () {
        sky();
        text((weak.measured ? 'Zorlandığınız harfler: ' : 'Henüz hata verisi az, son öğrendiğiniz harfler: ') + weak.keys.join('  '), 10, 14, 11, inkOnSky(), 'left');
        items.forEach(function (it) { keycap(it.ch, it.x, it.y, it.s, it.gold ? 'gold' : 'normal'); });
      }
    };
  };

  // Akan metin: yarış ve sprint için ortak
  function Stream(min, max) {
    var next = bag(buildWords(min, max)); this.s = ''; this.i = 0; this.ok = 0; this.lastT = 0; this.wrong = false;
    this.fill = function () { while (this.s.length - this.i < 90) this.s += (this.s ? ' ' : '') + next(); };
    this.fill();
  }
  Stream.prototype.key = function (ch) {
    var exp = this.s[this.i], t = performance.now(), dt = this.lastT ? t - this.lastT : 0; this.lastT = t;
    var ok = ch === exp; if (!this.wrong || ok) record(exp, ok && !this.wrong, dt); // aynı harfte tekrarlanan yanlışlar bir kez sayılır
    if (!ok) { this.wrong = true; bad(); return false; }
    this.wrong = false; this.i++; this.ok++; G.hits++; good();
    if (exp === ' ') { G.words++; }
    APP.SND.key(); this.fill(); return true;
  };
  Stream.prototype.draw = function (y, size) {
    var bx = 40, bw = W - 80, x = 230;
    rr(bx, y - size, bw, size * 2, 3); ctx.fillStyle = grad(y - size, y + size, [[0, '#f8f8f8'], [0.35, '#e6e6e6'], [1, '#b8b8b8']]); ctx.fill();
    ctx.save(); rr(bx, y - size, bw, size * 2, 3); ctx.clip();
    ctx.font = size + 'px Consolas, "Cascadia Mono", "Courier New", monospace'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    var cw = ctx.measureText('m').width, from = Math.max(0, this.i - 20);
    ctx.fillStyle = this.wrong ? '#ff8f84' : '#bfe8ff'; ctx.fillRect(x - 1, y - size * 0.72, cw + 2, size * 1.44);
    for (var k = from; k < Math.min(this.s.length, this.i + 80); k++) {
      ctx.fillStyle = k < this.i ? '#8a9384' : '#c00000';
      ctx.fillText(k === this.i && this.s[k] === ' ' ? '␣' : this.s[k], x + (k - this.i) * cw, y + 1);
    }
    ctx.restore();
  };
  Stream.prototype.typed = function () {
    var a = this.s.lastIndexOf(' ', this.i - 1) + 1, b = this.s.indexOf(' ', this.i); if (b < 0) b = this.s.length;
    return [this.s.slice(a, this.i), this.s.slice(this.i, b)];
  };

  // ---------------------------------------------- 2) Araba yarışı
  MAKE.yaris = function () {
    var st = new Stream(by(2, 3, 3), by(5, 7, 12)), K = 0.9, v = 0, pos = 0, scroll = 0;
    var rate = by(70, 130, 200), rival = 0, rec = best(gdata(), 'yaris'), ghost = 0; // rakip hızı: kar/dk
    // Her doğru karakter toplam 2 metre yol kazandırır (hız sönümü K ile)
    function car(x, y, body, name, dist) {
      var off = x < 170 || x > W - 80, cx = Math.max(170, Math.min(W - 80, x));
      ctx.globalAlpha = off ? 0.55 : 1;
      ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(cx, y + 15, 38, 5, 0, 0, 6.29); ctx.fill();
      ctx.fillStyle = grad(y - 14, y + 12, [[0, '#fff'], [0.25, body[0]], [1, body[1]]]);
      ctx.beginPath(); ctx.moveTo(cx - 36, y + 10); ctx.lineTo(cx - 36, y - 1); ctx.quadraticCurveTo(cx - 28, y - 4, cx - 20, y - 4); ctx.quadraticCurveTo(cx - 12, y - 17, cx, y - 17); ctx.quadraticCurveTo(cx + 12, y - 16, cx + 18, y - 4); ctx.quadraticCurveTo(cx + 34, y - 2, cx + 37, y + 10); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#dcecff'; ctx.beginPath(); ctx.moveTo(cx - 14, y - 4); ctx.quadraticCurveTo(cx - 9, y - 13, cx - 1, y - 13); ctx.lineTo(cx - 1, y - 4); ctx.closePath(); ctx.moveTo(cx + 2, y - 4); ctx.lineTo(cx + 2, y - 13); ctx.quadraticCurveTo(cx + 9, y - 12, cx + 13, y - 4); ctx.closePath(); ctx.fill();
      [cx - 21, cx + 22].forEach(function (wx) {
        ctx.fillStyle = '#1c2129'; ctx.beginPath(); ctx.arc(wx, y + 10, 7, 0, 6.29); ctx.fill(); ctx.fillStyle = '#c9d1dc'; ctx.beginPath(); ctx.arc(wx, y + 10, 3.2, 0, 6.29); ctx.fill();
        ctx.strokeStyle = '#555'; ctx.lineWidth = 1; var a = dist / 7; ctx.beginPath(); ctx.moveTo(wx - Math.cos(a) * 3, y + 10 - Math.sin(a) * 3); ctx.lineTo(wx + Math.cos(a) * 3, y + 10 + Math.sin(a) * 3); ctx.stroke();
      });
      ctx.globalAlpha = 1;
      text(name + '  ' + Math.round(dist) + ' m', 12, y - 8, 11, '#fff', 'left');
    }
    return {
      limit: 60, waitKey: true, score: function () { return Math.round(pos); }, stream: st,
      won: function () { return pos > rival; }, rival: function () { return Math.round(rival); },
      update: function (dt) {
        var f = Math.exp(-K * dt); pos += v / K * (1 - f); v *= f;
        rival += rate / 60 * 2 * dt * (1 + 0.25 * Math.sin(G.t * 0.7));
        ghost += rec / 60 * dt; scroll += (v * 6 + 0) * dt;
      },
      key: function (ch) { if (st.key(ch)) v += 2 * K; else v *= 0.55; },
      hint: function () { return st.s[st.i]; }, typed: function () { return st.typed(); },
      info: function () { var d = Math.round(pos - rival); return d >= 0 ? d + ' m öndesiniz' : -d + ' m geridesiniz'; },
      draw: function () {
        sky();
        ctx.fillStyle = '#9fb48f'; ctx.beginPath(); ctx.moveTo(0, 150);
        for (var x = 0; x <= W; x += 16) ctx.lineTo(x, 122 + Math.sin((x + scroll * 0.25) / 90) * 12 + Math.sin((x + scroll * 0.25) / 37) * 5);
        ctx.lineTo(W, 150); ctx.fill();
        for (var tx = -(scroll * 0.6 % 190); tx < W + 40; tx += 190) { ctx.fillStyle = '#6b4a22'; ctx.fillRect(tx + 18, 126, 5, 16); ctx.fillStyle = '#3f7d3a'; ctx.beginPath(); ctx.arc(tx + 20, 116, 15, 0, 6.29); ctx.fill(); }
        ctx.fillStyle = grad(142, H, [[0, '#5d6675'], [1, '#434b58']]); ctx.fillRect(0, 142, W, H - 142);
        ctx.fillStyle = '#f2f2e0'; ctx.fillRect(0, 142, W, 3); ctx.fillRect(0, H - 4, W, 3);
        var lanes = rec ? 3 : 2, lh = (H - 146) / lanes;
        for (var l = 1; l < lanes; l++) for (var dx = -(scroll % 60); dx < W; dx += 60) ctx.fillRect(dx, 145 + lh * l, 30, 2);
        var me = 420;
        car(me + (rival - pos) * 6, 145 + lh * 0.5, ['#9cccff', '#0b4fc4'], 'Rakip', rival);
        car(me, 145 + lh * 1.5, ['#ff9d92', '#cc140b'], 'Siz', pos);
        if (rec) car(me + (ghost - pos) * 6, 145 + lh * 2.5, ['#ffe58a', '#e79a12'], 'Rekorunuz', ghost);
        st.draw(44, 24);
      }
    };
  };

  // ---------------------------------------------- 5) 1 dakika sprint
  MAKE.sprint = function () {
    var st = new Stream(by(2, 3, 3), by(6, 9, 14)), rec = best(gdata(), 'sprint');
    function speed() { return G.t > 0 ? st.ok / G.t * 60 : 0; }
    return {
      limit: 60, waitKey: true, score: function () { return Math.round(st.ok / G.limit * 60); }, stream: st,
      update: function () {},
      key: function (ch) { st.key(ch); },
      hint: function () { return st.s[st.i]; }, typed: function () { return st.typed(); },
      info: function () { return G.t > 3 ? Math.round(speed()) + ' kar/dk' : '— kar/dk'; },
      draw: function () {
        sky(); st.draw(60, 30);
        var bx = 40, bw = W - 80, max = Math.max(200, rec * 1.25, st.ok * 1.1), y = 190;
        var fin = rec * (G.t / G.limit);
        text('Yazdığınız: ' + st.ok + ' karakter', bx, y - 50, 13, inkOnSky(), 'left');
        if (rec) text(st.ok >= fin ? 'Rekor temponuzun ' + Math.round(st.ok - fin) + ' karakter önündesiniz' : 'Rekor temponuzun ' + Math.round(fin - st.ok) + ' karakter gerisindesiniz', bx + bw, y - 50, 13, inkOnSky(), 'right');
        ctx.fillStyle = grad(y - 16, y + 16, [[0, '#a4b0c1'], [1, '#c9d1dc']]); ctx.fillRect(bx, y - 16, bw, 32); ctx.strokeStyle = '#4b566a'; ctx.lineWidth = 1; ctx.strokeRect(bx, y - 16, bw, 32);
        ctx.fillStyle = grad(y - 14, y + 14, [[0, '#5fe05a'], [1, '#10971a']]); ctx.fillRect(bx + 2, y - 14, (bw - 4) * Math.min(1, st.ok / max), 28);
        [50, 100, 150, 200, 250, 300, 400, 500, 600].forEach(function (m) { if (m < max) { var x = bx + bw * m / max; ctx.fillStyle = inkOnSky(); ctx.fillRect(x, y + 18, 1, 6); text(String(m), x, y + 34, 10, inkOnSky()); } });
        if (rec) {
          var gx = bx + bw * fin / max; ctx.fillStyle = '#e79a12'; ctx.fillRect(gx - 1, y - 20, 3, 40);
          var rx = bx + bw * rec / max; ctx.fillStyle = '#e00000'; ctx.fillRect(rx - 1, y - 22, 2, 44); text('Rekor ' + rec, rx, y - 30, 11, inkOnSky());
        }
      }
    };
  };

  // ------------------------------------------------------------------ oyun akışı
  var raf = 0, last = 0, mix = null, kbLayout = '', hl = [];
  function active() { return $('#screen-games').classList.contains('active'); }
  function view1(id) { ['games-menu', 'game-play'].forEach(function (x) { $('#' + x).classList.toggle('hidden', x !== id); }); }

  function newRound(id, opts) {
    fx = [];
    G = { id: id, mixed: !!(opts && opts.mixed), t: 0, score: 0, combo: 0, maxCombo: 0, words: 0, hits: 0, errs: 0, lives: 0, state: 'count', count: 3 };
    G.g = MAKE[id](); // MAKE içinde G okunabilir
    G.lives = G.g.lives || 0;
    G.limit = G.mixed ? 30 : (G.g.limit || 0);
    $('#game-title').textContent = (G.mixed ? 'Karışık oyun ' + (mix.i + 1) + '/5: ' : '') + GAMES[id].name + ' • ' + LEVELS[lv()].name;
    $('#game-over').classList.add('hidden'); $('#game-pause').classList.add('hidden');
    $('#game-how').textContent = GAMES[id].how;
    paintHud(); draw();
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); }
    focusGame();
  }
  function play(id) {
    var s = APP.session(); if (s && s.state === 'running') APP.pause();
    view1('game-play'); fitCanvas(); buildKeyboard();
    calm = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
    G = null;
    if (id === 'karisik') { mix = { order: shuffle(MIX), i: 0, sum: { score: 0, words: 0, hits: 0, errs: 0, maxCombo: 0, t: 0 }, parts: [] }; newRound(mix.order[0], { mixed: true }); }
    else { mix = null; newRound(id); }
  }
  function loop(t) {
    raf = 0; if (!G || !active()) return;
    var dt = Math.min(0.05, Math.max(0, (t - last) / 1000)); last = t;
    if (APP.modalOpen() && (G.state === 'run' || G.state === 'count')) pauseGame();
    if (G.state === 'count') {
      G.count -= dt / (G.mixed ? 0.8 : 0.7);
      if (G.count <= 0) G.state = G.g.waitKey ? 'wait' : 'run';
    } else if (G.state === 'run') {
      G.t += dt; G.g.update(dt); stepFx(dt);
      if (G.state === 'run' && G.limit && G.t >= G.limit) { G.t = G.limit; endGame(); }
    }
    if (!G) return;
    paintHud(); draw();
    if (G.state !== 'over') raf = requestAnimationFrame(loop);
  }
  function draw() {
    ctx.setTransform(view, 0, 0, view, 0, 0); ctx.clearRect(0, 0, W, H);
    G.g.draw(); drawFx();
    if (G.state === 'count' || G.state === 'wait') {
      ctx.fillStyle = 'rgba(60,72,92,.55)'; ctx.fillRect(0, G.state === 'wait' ? 96 : 0, W, G.state === 'wait' ? 40 : H);
      if (G.state === 'wait') text('Hazır: yazmaya başlayınca süre işler', W / 2, 117, 16, '#fff');
      else {
        text(GAMES[G.id].name, W / 2, 74, 24, '#fff'); text(String(Math.max(1, Math.ceil(G.count))), W / 2, 150, 64, '#fff');
        text(GAMES[G.id].how, W / 2, 226, 13, '#fff');
      }
    }
  }
  function curScore() { return G.g.score && !G.mixed ? G.g.score() : mixScore(); }
  // Karışık oyunda yarış ve sprint de puana çevrilir: doğru karakter başına 5 puan
  function mixScore() { return G.g.stream ? G.g.stream.ok * 5 : G.score; }
  function acc() { var n = G.hits + G.errs; return n ? Math.round(G.hits / n * 1000) / 10 : 0; }
  function paintHud() {
    // tur bitince puan toplama eklenmiş olur; oyun bitince çarpanlı son puan gösterilir
    $('#game-score').textContent = (G.final != null ? G.final : mix ? mix.sum.score + (G.state === 'over' ? 0 : mixScore()) : curScore()) + ' ' + GAMES[mix ? 'karisik' : G.id].unit;
    var set = function (id, v) { var e = $(id); if (e.textContent !== v) e.textContent = v; };
    set('#gs-time', G.limit ? APP.fmtTime(Math.ceil(G.limit - G.t)) : APP.fmtTime(G.t));
    set('#gs-time-l', G.limit ? 'Kalan süre' : 'Süre');
    var lives = G.g.lives && !G.mixed; $('#gs-lives-row').classList.toggle('hidden', !lives);
    if (lives) { set('#gs-lives', '♥♥♥♥♥'.slice(0, G.lives) + '♡♡♡♡♡'.slice(0, Math.max(0, 5 - G.lives))); }
    set('#gs-combo', G.combo + (!G.g.stream && comboMult() > 1 ? '  (x' + String(comboMult()).replace('.', ',') + ')' : ''));
    set('#gs-acc', G.hits + G.errs ? '%' + String(acc()).replace('.', ',') : '—');
    set('#gs-info', G.g.info());
    var ty = G.g.typed ? G.g.typed() : ['', ''], hintOn = gdata().prefs.hint, ch = (G.state === 'run' || G.state === 'wait') ? G.g.hint() : null;
    var h = '<b>' + esc(ty[0]) + '</b>' + esc(ty[1]); var el = $('#game-typed'); if (el._h !== h) { el._h = h; el.innerHTML = h; }
    paintHint(hintOn ? ch : null);
  }
  function buildKeyboard() {
    var u = APP.user(); APP.renderKeyboard($('#game-keyboard'), u.layout);
    $('.game-kb').style.cssText = $('.kb-area').style.cssText; // ana ekranda seçilen klavye rengi
    kbLayout = u.layout; hl = []; paintHint._ch = null;
  }
  function paintHint(ch) {
    if (paintHint._ch === ch) return; paintHint._ch = ch;
    hl.forEach(function (e) { e.classList.remove('hl'); }); hl = [];
    var info = ch ? window.KLAVYE.keysFor(kbLayout, ch) : null;
    if (info) info.keys.forEach(function (k) { $$('#game-keyboard .key[data-id="' + k + '"]').forEach(function (e) { e.classList.add('hl'); hl.push(e); }); });
    $('#game-finger').textContent = info ? (ch === ' ' ? 'Boşluk' : ch) + ': ' + (ch === ' ' ? 'başparmak' : info.fingers.map(function (f) { return FINGER[f]; }).join(' + ')) : '';
  }
  function pressAnim(ch, wrong) {
    var info = window.KLAVYE.keysFor(kbLayout, ch); if (!info) return;
    $$('#game-keyboard .key[data-id="' + info.keys[0] + '"]').forEach(function (e) { var c = wrong ? 'wrong' : 'press'; e.classList.add(c); setTimeout(function () { e.classList.remove(c); }, wrong ? 260 : 110); });
  }
  function typeKey(ch) {
    if (!G) return;
    if (G.state === 'wait') { if (ch === ' ') return; G.state = 'run'; }
    if (G.state !== 'run') return;
    if (ch === ' ' && !G.g.stream) return;
    var e0 = G.errs; G.g.key(ch); pressAnim(ch, G.errs > e0);
  }
  function pauseGame() {
    if (!G || (G.state !== 'run' && G.state !== 'count' && G.state !== 'wait')) return;
    G.prev = G.state; G.state = 'pause'; $('#game-pause').classList.remove('hidden');
  }
  function resumeGame() {
    if (!G || G.state !== 'pause') return;
    G.state = G.prev; if (G.g.stream) G.g.stream.lastT = 0;
    $('#game-pause').classList.add('hidden'); focusGame();
  }
  function endGame() {
    if (G.state === 'over') return;
    G.state = 'over'; G.endAt = performance.now();
    if (mix) {
      var s = mix.sum, sc = mixScore();
      s.score += sc; s.words += G.words; s.hits += G.hits; s.errs += G.errs; s.t += G.t; s.maxCombo = Math.max(s.maxCombo, G.maxCombo);
      mix.parts.push({ id: G.id, s: sc });
      if (++mix.i < mix.order.length) { setTimeout(nextMix, 900); return; }
      G.hits = s.hits; G.errs = s.errs; G.words = s.words; G.maxCombo = s.maxCombo; G.t = s.t;
    }
    finish();
  }
  // Oyuncu bu sırada menüye dönmüşse (mix = null) yeni tur başlatılmaz
  var nextMix = function () { if (mix && G && G.state === 'over' && active() && mix.i < mix.order.length) { newRound(mix.order[mix.i], { mixed: true }); if (!document.hasFocus()) pauseGame(); } };

  function finish() {
    var g = gdata(), id = mix ? 'karisik' : G.id, D = GAMES[id], old = best(g, id);
    var score = mix ? mix.sum.score : curScore();
    if (!mix && LEVELS[lv()].mult !== 1 && !G.g.stream) score = Math.round(score * LEVELS[lv()].mult);
    if (mix) score = Math.round(score * LEVELS[lv()].mult);
    G.final = score;
    var played = G.hits + G.errs > 0, isRec = played && score > old, fresh = [];
    if (played) {
      var rec = { s: score, t: Date.now(), lv: lv(), set: g.prefs.set, acc: acc(), sec: Math.round(G.t), w: G.words, kb: APP.fam(APP.user().layout) };
      g.scores[id] = sortScores((g.scores[id] || []).concat([rec]));
      g.plays[id] = (g.plays[id] || 0) + 1; g.words += G.words;
      fresh = award(g, id, score); APP.save();
    }
    var rows = [['Puan', '<b>' + score + '</b> ' + D.unit + (LEVELS[lv()].mult > 1 && (mix || !G.g.stream) ? ' <small>(' + LEVELS[lv()].name + ' seviye x' + String(LEVELS[lv()].mult).replace('.', ',') + ')</small>' : '')],
      ['Rekorunuz', isRec ? '<b class="rec">Yeni rekor!</b>' + (old ? ' <small>önceki ' + old + '</small>' : '') : String(Math.max(old, score))],
      ['Doğruluk', '%' + String(acc()).replace('.', ',')], ['En uzun seri', String(G.maxCombo)]];
    if (G.words) rows.push(['Yazılan kelime', String(G.words)]);
    if (id === 'yaris') rows.push(['Yarış', G.g.won() ? 'Birinci oldunuz, rakip ' + G.g.rival() + ' m' : 'Rakip kazandı: ' + G.g.rival() + ' m']);
    if (id === 'av') rows.push([G.g.weak.measured ? 'Zorlandığınız harfler' : 'Hedef harfler', G.g.weak.keys.map(function (k) { var s = G.g.stat[k]; return '<span class="chip">' + esc(k) + ' ' + s.hit + '/' + (s.hit + s.miss) + '</span>'; }).join(' ')]);
    if (mix) rows.push(['Turlar', mix.parts.map(function (p) { return '<span class="chip">' + esc(GAMES[p.id].name) + ' ' + p.s + '</span>'; }).join(' ')]);
    $('#game-over-title').textContent = !played ? 'Hiç tuşa basılmadı, sonuç kaydedilmedi' : (id === 'yaris' && G.g.won()) ? 'Yarışı kazandınız!' : 'Oyun bitti';
    $('#game-over-rows').innerHTML = rows.map(function (r) { return '<div class="go-row"><span>' + r[0] + '</span><span>' + r[1] + '</span></div>'; }).join('') +
      (fresh.length ? '<div class="go-badges">Yeni rozet: ' + fresh.map(function (b) { return '<span class="medal on">' + BADGES[b][0] + '</span> ' + BADGES[b][1]; }).join(' &nbsp; ') + '</div>' : '');
    $('#game-over').classList.remove('hidden');
    paintHint(null);
    if (isRec && old) APP.celebrate('Yeni rekor!'); else APP.SND.done(played);
  }
  function award(g, id, score) {
    var out = [], clean = !mix && G.g.stream && G.errs === 0 && G.hits >= 60;
    var tests = {
      ilk: true, kelime50: g.words >= 50, kelime500: g.words >= 500, seri20: G.maxCombo >= 20 && !G.g.stream && !mix,
      hatasiz: clean, hiz100: id === 'sprint' && score >= 100, hiz200: id === 'sprint' && score >= 200,
      birinci: id === 'yaris' && G.g.won(), avci: id === 'av' && G.g.golds() >= 25,
      hepsi: ORDER.every(function (x) { return g.plays[x]; })
    };
    Object.keys(BADGES).forEach(function (b) { if (tests[b] && !g.badges[b]) { g.badges[b] = Date.now(); out.push(b); } });
    return out;
  }

  // ------------------------------------------------------------------ oyun menüsü
  function openMenu() {
    var s = APP.session(); if (s && s.state === 'running') APP.pause();
    G = null; mix = null; fx = [];
    APP.show('screen-games'); view1('games-menu'); renderMenu();
    var f = $('#games-grid .gcard'); if (f) f.focus({ preventScroll: true });
  }
  APP.openGames = openMenu;
  function leave() { G = null; mix = null; APP.show('screen-main'); APP.focusInput(); }
  function renderMenu() {
    var g = gdata();
    $('#games-user').textContent = APP.user().name;
    $('#games-grid').innerHTML = ORDER.map(function (id) {
      var D = GAMES[id], b = best(g, id);
      return '<button class="gcard" data-game="' + id + '"><span class="gico"><svg><use href="#' + D.icon + '"/></svg></span><span class="gtxt"><b>' + D.name + '</b><span>' + D.desc + '</span><em>' + (b ? 'Rekorunuz: ' + b + ' ' + D.unit : 'Henüz oynanmadı') + '</em></span></button>';
    }).join('');
    $$('#games-grid .gcard').forEach(function (b) { b.addEventListener('click', function () { APP.audio(); play(b.getAttribute('data-game')); }); });
    $$('input[name=glevel]').forEach(function (r) { r.checked = r.value === g.prefs.level; });
    $$('input[name=gset]').forEach(function (r) { r.checked = r.value === g.prefs.set; });
    $('#g-hint').checked = g.prefs.hint;
    var n = Object.keys(BADGES).filter(function (b) { return g.badges[b]; }).length;
    $('#badge-title').textContent = 'Rozetler (' + n + ' / ' + Object.keys(BADGES).length + ')';
    $('#badges').innerHTML = Object.keys(BADGES).map(function (b) {
      return '<div class="badge' + (g.badges[b] ? ' on' : '') + '" title="' + esc(BADGES[b][2]) + '"><span class="medal' + (g.badges[b] ? ' on' : '') + '">' + BADGES[b][0] + '</span><span>' + BADGES[b][1] + '</span></div>';
    }).join('');
  }
  function scoresDialog() {
    var who = 'ben', id = (mix ? 'karisik' : G && G.id) || 'dusen', body = document.createElement('div');
    function rowsOf() {
      if (who === 'ben') return (gdata().scores[id] || []).map(function (r) { return { n: APP.user().name, r: r }; });
      var all = []; APP.db().users.forEach(function (u) { var s = fixGames(u).scores[id]; if (s && s[0]) all.push({ n: u.name, r: s[0] }); });
      return all.sort(function (a, b) { return b.r.s - a.r.s; });
    }
    function draw() {
      var R = rowsOf();
      body.innerHTML = '<div class="tabs">' + ORDER.map(function (x) { return '<button class="tab' + (x === id ? ' active' : '') + '" data-g="' + x + '">' + GAMES[x].name + '</button>'; }).join('') + '</div>' +
        '<div class="gwho"><label><input type="radio" name="gwho" value="ben"' + (who === 'ben' ? ' checked' : '') + '> Benim en iyi 10 skorum</label><label><input type="radio" name="gwho" value="hepsi"' + (who === 'hepsi' ? ' checked' : '') + '> Bu bilgisayardaki herkes</label></div>' +
        (R.length ? '<div class="scroll"><table class="tbl"><tr><th>Sıra</th><th>Kullanıcı</th><th>Skor</th><th>Doğruluk</th><th>Seviye</th><th>Kelimeler</th><th>Klavye</th><th>Tarih</th></tr>' + R.map(function (x, i) {
          return '<tr><td>' + (i + 1) + '</td><td>' + esc(x.n) + '</td><td><b>' + x.r.s + '</b> ' + GAMES[id].unit + '</td><td>%' + String(x.r.acc).replace('.', ',') + '</td><td>' + (LEVELS[x.r.lv] || LEVELS.kolay).name + '</td><td>' + (SETS[x.r.set] || '—') + '</td><td>' + String(x.r.kb || '').toUpperCase() + '</td><td>' + APP.fmtDate(x.r.t) + '</td></tr>';
        }).join('') + '</table></div>' : '<p>Bu oyunda henüz skor yok.</p>');
      $$('.tab', body).forEach(function (b) { b.addEventListener('click', function () { id = b.getAttribute('data-g'); draw(); }); });
      $$('input[name=gwho]', body).forEach(function (r) { r.addEventListener('change', function () { who = r.value; draw(); }); });
    }
    draw();
    APP.modal({ title: 'Skor tablosu', wide: true, body: body, focus: false, buttons: [{ label: '✓ Tamam', cls: 'primary' }], onClose: function () { if (G) focusGame(); } });
  }

  // ------------------------------------------------------------------ klavye girişi
  function focusGame() { var t = $('#game-input'); if (document.activeElement !== t) t.focus({ preventScroll: true }); }
  function bindInput() {
    var ta = $('#game-input'), composing = false;
    function flush() { var v = ta.value; ta.value = ''; for (var i = 0; i < v.length; i++) if (v[i] !== '\n' && v[i] !== '\t') typeKey(v[i]); }
    ta.addEventListener('compositionstart', function () { composing = true; });
    ta.addEventListener('compositionend', function () { composing = false; flush(); });
    ta.addEventListener('input', function () { if (!composing) flush(); });
    ['paste', 'drop'].forEach(function (n) { ta.addEventListener(n, function (e) { e.preventDefault(); }); });
    document.addEventListener('keydown', function (e) {
      if (!active() || APP.modalOpen() || e.defaultPrevented) return; // pencereyi kapatan Esc oyuna geçmesin
      if (e.getModifierState) $('#game-caps').classList.toggle('hidden', !e.getModifierState('CapsLock'));
      if (!G) { if (e.key === 'Escape') { e.preventDefault(); leave(); } return; }
      var onBtn = document.activeElement && document.activeElement.tagName === 'BUTTON';
      if (e.key === 'Escape') { e.preventDefault(); if (G.state === 'pause') resumeGame(); else if (G.state === 'over' && !(mix && mix.i < 5)) openMenu(); else pauseGame(); return; }
      if (G.state === 'over' || G.state === 'pause') {
        // bitişten hemen sonraki tuşlar yanlışlıkla yeni oyun başlatmasın
        if (e.key === 'Enter' && !onBtn) { e.preventDefault(); if (G.state === 'pause') resumeGame(); else if (performance.now() - G.endAt > 700) again(); }
        return;
      }
      if (e.key === 'Tab' || e.key === 'Enter') { e.preventDefault(); return; }
      if (e.key === 'Backspace') { e.preventDefault(); if (G.g.back && G.state === 'run') G.g.back(); return; }
      if (e.repeat && e.key.length === 1) { e.preventDefault(); return; } // basılı tutulan tuş hata saymasın
      focusGame();
    });
    document.addEventListener('keyup', function (e) { if (active() && e.getModifierState) $('#game-caps').classList.toggle('hidden', !e.getModifierState('CapsLock')); });
    window.addEventListener('blur', pauseGame);
    document.addEventListener('visibilitychange', function () { if (document.hidden) pauseGame(); });
    $('#game-area').addEventListener('mousedown', function (e) { if (!e.target.closest('button')) setTimeout(focusGame, 0); });
  }
  function again() { if (mix && mix.i < mix.order.length && G.state === 'over') return; play(mix ? 'karisik' : G.id); }

  document.addEventListener('DOMContentLoaded', function () {
    cv = $('#game-canvas'); ctx = cv.getContext('2d');
    bindInput();
    $('#games-back').addEventListener('click', function () { if (G) openMenu(); else leave(); });
    $('#games-scores').addEventListener('click', scoresDialog);
    $('#game-resume').addEventListener('click', resumeGame);
    $('#game-restart').addEventListener('click', function () { play(mix ? 'karisik' : G.id); });
    $('#game-quit').addEventListener('click', openMenu);
    $('#game-again').addEventListener('click', again);
    $('#game-menu').addEventListener('click', openMenu);
    $$('input[name=glevel]').forEach(function (r) { r.addEventListener('change', function () { gdata().prefs.level = r.value; APP.save(); }); });
    $$('input[name=gset]').forEach(function (r) { r.addEventListener('change', function () { gdata().prefs.set = r.value; APP.save(); }); });
    $('#g-hint').addEventListener('change', function (e) { gdata().prefs.hint = e.target.checked; APP.save(); });
    window.addEventListener('resize', function () { if (!active()) return; fitCanvas(); if (G) draw(); });
  });
  APP.gameState = function () { return G; };
})();
