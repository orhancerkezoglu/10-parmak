// 10 Parmak — Kullanıcının kendi MIDI dosyalarını piyano moduna ekler.
// Dosya tarayıcıda okunur, hiçbir yere gönderilmez. Şarkılar kullanıcı verisinden ayrı bir kayıtta (STORE) durur.
// Süreler milisaniyedir: şarkı bpm 60 sayılır, böylece bir vuruş bir saniyedir ve dosyadaki tempo değişimleri korunur.
(function () {
  'use strict';
  var STORE = 'onparmak_sarkilarim', SINIR = 1500000, LO = 60, HI = 86; // kayıt sınırı (karakter), nota tuşlarının karşıladığı aralık
  var AILE = ['Piyano', 'Çan', 'Org', 'Gitar', 'Bas', 'Yaylı', 'Topluluk', 'Bakır nefesli', 'Kamışlı', 'Flüt', 'Solo synth', 'Zemin synth', 'Efekt', 'Halk çalgısı', 'Vurmalı', 'Ses efekti'];
  function hata(m) { var e = new Error(m); e.midi = true; return e; }

  // ------------------------------------------------------------------ MIDI okuma
  function yazi(a) {
    var s; try { s = new TextDecoder('utf-8', { fatal: true }).decode(a); } catch (e) { s = new TextDecoder('windows-1254').decode(a); }
    return s.replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, 40);
  }
  // Dosyayı çalgı bölümlerine ayırır: [{ ad, prog, n: [{ m, s, e, bar }] }], s ve e saniye
  function oku(buf) {
    var b = new Uint8Array(buf), v = new DataView(buf), p = 0;
    function etiket(i) { return String.fromCharCode(b[i], b[i + 1], b[i + 2], b[i + 3]); }
    while (p < 64 && p + 14 <= b.length && etiket(p) !== 'MThd') p++; // RIFF sarmalı dosyalarda başlık içeridedir
    if (p + 14 > b.length || etiket(p) !== 'MThd') throw hata('Bu bir MIDI dosyası değil.');
    var div = v.getUint16(p + 12), smpte = div & 0x8000, tempo = [], olcu = [], gruplar = {}, sira = [];
    if (!div) throw hata('Dosya bozuk görünüyor.');
    p += 8 + v.getUint32(p + 4);
    for (var iz = 0; p + 8 <= b.length; iz++) {
      var tur = etiket(p), son = Math.min(b.length, p + 8 + v.getUint32(p + 4)); p += 8;
      if (tur === 'MTrk') izOku(iz, p, son);
      p = son;
    }
    function izOku(iz, i, son) {
      var t = 0, durum = 0, ad = '', acik = {}, prog = {}, benim = [];
      function sayi() { var x = 0, c, k = 0; do { c = b[i++]; x = x * 128 + (c & 127); } while (c & 128 && ++k < 4 && i < son); return x; }
      function kapat(k) { if (acik[k]) { acik[k].e = t; delete acik[k]; } }
      while (i < son) {
        t += sayi(); if (i >= son) break;
        if (b[i] & 128) durum = b[i++]; else if (!durum) throw hata('Dosya bozuk görünüyor.');
        if (durum === 0xff || durum === 0xf0 || durum === 0xf7) {
          var meta = durum === 0xff ? b[i++] : -1, len = sayi(), d = b.subarray(i, Math.min(son, i + len)); i += len; durum = 0;
          if (meta === 0x2f) break;
          if (meta === 3 && !ad) ad = yazi(d);
          if (meta === 0x51 && d.length === 3) tempo.push({ t: t, us: d[0] * 65536 + d[1] * 256 + d[2] });
          if (meta === 0x58 && d.length >= 2 && d[0]) olcu.push({ t: t, u: d[0] * 4 / Math.pow(2, d[1]) * div });
          continue;
        }
        var ust = durum >> 4, kanal = durum & 15, x = b[i++], y = ust === 12 || ust === 13 ? 0 : b[i++];
        if (ust === 15 || i > son) break;
        if (ust === 12) prog[kanal] = x;
        if (kanal === 9 || (ust !== 8 && ust !== 9)) continue; // davul kanalı çalınmaz
        var key = kanal + '-' + x; kapat(key);
        if (ust === 9 && y) {
          var gk = iz + '-' + kanal, g = gruplar[gk];
          if (!g) { g = gruplar[gk] = { prog: prog[kanal] || 0, n: [] }; sira.push(g); benim.push(g); }
          g.n.push(acik[key] = { m: x, s: t, e: t });
        }
      }
      for (var k in acik) kapat(k);
      benim.forEach(function (g) { g.ad = ad; });
    }
    // vuruş -> saniye
    function sirala(a, c) { return a.t - c.t; }
    tempo.sort(sirala); olcu.sort(sirala);
    var par = [{ t: 0, sn: 0, us: 500000 }];
    tempo.forEach(function (x) { var o = par[par.length - 1]; par.push({ t: x.t, sn: o.sn + (x.t - o.t) * o.us / 1e6 / div, us: x.us }); });
    function sn(t) {
      if (smpte) return t / ((256 - (div >> 8)) * (div & 255) || 1);
      var a = 0, c = par.length - 1; while (a < c) { var o = (a + c + 1) >> 1; if (par[o].t <= t) a = o; else c = o - 1; }
      return par[a].sn + (t - par[a].t) * par[a].us / 1e6 / div;
    }
    function olcuNo(t) { // hangi ölçüde: her usul değişimi yeni ölçü başlatır
      var no = 0, bas = 0, u = 4 * div;
      for (var i = 0; i < olcu.length && olcu[i].t <= t; i++) { no += Math.ceil((olcu[i].t - bas) / u); bas = olcu[i].t; u = olcu[i].u; }
      return no + Math.floor((t - bas) / u);
    }
    sira.forEach(function (g) { g.n.forEach(function (n) { n.o = smpte ? 0 : olcuNo(n.s); n.s = sn(n.s); n.e = Math.max(n.s + 0.05, sn(n.e)); }); g.n.sort(function (a, c) { return a.s - c.s || c.m - a.m; }); });
    if (!sira.length) throw hata('Bu dosyada çalınacak nota yok.');
    return sira;
  }

  // Bölümün ezgisi: aynı anda basılanların en incesi; uzun bir ezgi notası sürerken çok kalından gelenler eşliktir
  function ezgi(g) {
    var ez = [], es = [], son = null;
    g.n.forEach(function (n) {
      if (son && n.s - son.s < 0.03) { if (n.m > son.m) { es.push(son); ez[ez.length - 1] = son = n; } else es.push(n); return; }
      if (son && son.e > n.s + 0.05 && son.m - n.m > 9) { es.push(n); return; }
      ez.push(son = n);
    });
    return { ez: ez, es: es };
  }
  function puan(g) { // ezgi olma olasılığı: ince, kesintisiz ve adı uygun olan bölüm
    var ez = ezgi(g).ez, dolu = 0, top = 0;
    ez.forEach(function (n, i) { top += n.m; dolu += Math.min(n.e, i + 1 < ez.length ? ez[i + 1].s : n.e) - n.s; });
    return top / ez.length + Math.min(1, dolu / 60) * 8 + Math.min(1, ez.length / 60) * 12 +
      (/melod|vocal|voice|vokal|lead|solo|right|sağ|treble/i.test(g.ad) ? 15 : 0) - (/bass|left|sol el|string|pad|chord/i.test(g.ad) || g.prog >> 3 === 4 ? 15 : 0);
  }
  function kur(gruplar, sec) { // kaydedilecek biçim: m = [ses, başlangıç, süre, ölçü başı, ...], e = [ses, başlangıç, süre, ...]
    var a = ezgi(gruplar[sec]), es = a.es, bas = Infinity, var1 = {}, m = [], e = [], o = -1;
    gruplar.forEach(function (g, i) { if (i !== sec) es = es.concat(g.n); g.n.forEach(function (n) { bas = Math.min(bas, n.s); }); });
    function ms(x) { return Math.round(x * 1000); }
    a.ez.forEach(function (n) { var1[n.m + '-' + ms(n.s)] = 1; m.push(n.m, ms(n.s - bas), ms(n.e - n.s), n.o !== o ? 1 : 0); o = n.o; });
    es.sort(function (x, y) { return x.s - y.s; }).forEach(function (n) { var k = n.m + '-' + ms(n.s); if (var1[k]) return; var1[k] = 1; e.push(n.m, ms(n.s - bas), ms(n.e - n.s)); });
    return { m: m, e: e };
  }

  // ------------------------------------------------------------------ çalınacak hale getirme
  function coz(k) { // piyano.js biçimi; m ekrandaki tuş, a gerçek ses
    var out = [], i, j, en = -1, kay = 0;
    for (j = -4; j <= 4; j++) { // ezginin çoğunu nota tuşlarının aralığına getiren oktav
      var c = 0; for (i = 0; i < k.m.length; i += 4) if (k.m[i] + 12 * j >= LO && k.m[i] + 12 * j <= HI) c++;
      if (c > en || (c === en && Math.abs(j) < Math.abs(kay))) { en = c; kay = j; }
    }
    for (i = 0; i < k.m.length; i += 4) {
      var m = k.m[i] + 12 * kay; while (m < LO) m += 12; while (m > HI) m -= 12;
      out.push({ m: m, a: k.m[i], s: k.m[i + 1] / 1000, d: k.m[i + 2] / 1000, l: k.m[i + 2] / 1000, bar: !!k.m[i + 3] });
    }
    out.forEach(function (n, i) { if (out[i + 1]) n.d = Math.max(0.03, out[i + 1].s - n.s); }); // d: sonraki notaya kadar, l: gerçek süre
    return out;
  }
  function eslik(k) { var out = []; for (var i = 0; i < k.e.length; i += 3) out.push({ m: k.e[i], s: k.e[i + 1] / 1000, d: k.e[i + 2] / 1000 }); return out; }

  // ------------------------------------------------------------------ kayıt
  function sayilar(a, n) { return Array.isArray(a) && a.length % n === 0 && a.every(function (x) { return typeof x === 'number' && isFinite(x) && x >= 0; }); }
  function liste() {
    var a; try { a = JSON.parse(localStorage.getItem(STORE)); } catch (e) { a = null; }
    return (Array.isArray(a) ? a : []).filter(function (s) { return s && /^k[a-z0-9]+$/.test(s.id) && typeof s.ad === 'string' && sayilar(s.m, 4) && s.m.length && sayilar(s.e, 3); });
  }
  function yaz(a) { // sığmazsa false
    var s = JSON.stringify(a); if (s.length > SINIR) return false;
    try { localStorage.setItem(STORE, s); return true; } catch (e) { return false; }
  }
  function yukle() { // şarkı listesini kayıttakilerle tazeler
    window.SARKILAR = window.SARKILAR.filter(function (s) { return !s.kendi; }).concat(liste().map(function (s) {
      var n = s.m.length / 4, hiz = n / Math.max(1, (s.m[s.m.length - 3] - s.m[1]) / 1000);
      return { id: s.id, ad: s.ad, kim: 'Sizin eklediğiniz', bpm: 60, zor: hiz < 1.6 ? 1 : hiz < 3 ? 2 : 3, renk: '#2563eb', kendi: { m: s.m, e: s.e } };
    }));
  }

  window.MIDI = {
    oku: oku, coz: coz, eslik: eslik, yukle: yukle,
    ezgiNo: function (gr) { var en = 0; gr.forEach(function (g, i) { if (puan(g) > puan(gr[en])) en = i; }); return en; },
    bolumAdi: function (g, i) { return (i + 1) + '. ' + (g.ad ? g.ad + ' • ' : '') + (AILE[g.prog >> 3] || AILE[0]) + ' (' + g.n.length + ' nota)'; },
    sure: function (gr) { var a = Infinity, z = 0; gr.forEach(function (g) { g.n.forEach(function (n) { a = Math.min(a, n.s); z = Math.max(z, n.e); }); }); return z - a; },
    ekle: function (ad, gr, sec) { // yeni kimliği, yer yoksa null döndürür
      var k = kur(gr, sec), id = 'k' + Date.now().toString(36), a = liste(); a.push({ id: id, ad: ad, m: k.m, e: k.e });
      if (!yaz(a)) return null; yukle(); return id;
    },
    sil: function (id) { yaz(liste().filter(function (s) { return s.id !== id; })); yukle(); }
  };
  yukle();
})();
