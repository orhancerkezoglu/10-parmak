// 10 Parmak — Piyano: şarkı hep kendi ritminde çalar, yazma hızı tempoyu değiştirmez.
// Her doğru harf müziği yalnızca bir sonraki harfe yetecek kadar sürdürür (P.tank, saniye); süre birikmez, yazma durunca müzik de durur.
// Nota tuşları seçeneğinde her tuş bir notadır: en çok 3 nota önden basılabilir, geç kalınırsa şarkı durur.
// İnternetsiz çalışır, sesler tarayıcıda üretilir. Sonuçlar u.games.piano içinde tutulur.
(function () {
  'use strict';
  var APP = window.APP, $ = APP.$, $$ = APP.$$, esc = APP.esc;
  var W = 944, H = 300, TOP = 40, PY = 216; // yazı şeridi, nota yolu, piyano tuşları
  var FONT = '"Segoe UI", "DejaVu Sans", Verdana, Tahoma, sans-serif', MONO = 'Consolas, "Cascadia Mono", "Courier New", monospace';
  var SRC = {
    ders: ['Dersimin harfleri', 'Seçtiğiniz derse kadar öğrendiğiniz harflerden kelimeler. Hedef hızda yazdıkça müzik kesilmeden çalar.'],
    metin: ['Ders metni', 'Seçtiğiniz dersin kendi satırları. Hedef hızda yazdıkça müzik kesilmeden çalar.'],
    tum: ['Tüm harfler', 'Bütün harflerden sık kullanılan Türkçe kelimeler. Hedef hızda yazdıkça müzik kesilmeden çalar.'],
    nota: ['Nota tuşları', 'Klavye gerçek piyano olur: her notanın hep aynı tuşu vardır. Alt sıra kalın, üst sıra ince seslerdir.']
  };
  var FINGER = { L5: 'sol serçe', L4: 'sol yüzük', L3: 'sol orta', L2: 'sol işaret', R2: 'sağ işaret', R3: 'sağ orta', R4: 'sağ yüzük', R5: 'sağ serçe' };
  var AD = ['Do', 'Do♯', 'Re', 'Re♯', 'Mi', 'Fa', 'Fa♯', 'Sol', 'Sol♯', 'La', 'La♯', 'Si'];
  var SIYAH = { 1: 1, 3: 1, 6: 1, 8: 1, 10: 1 };
  function black(m) { return !!SIYAH[m % 12]; }

  function pdata() {
    var p = APP.KIT.gdata().piano;
    if (!SRC[p.src]) p.src = 'ders';
    return p;
  }
  var HIZ = [30, 40, 50, 60, 80, 100, 120, 150, 180, 220, 260, 300, 350, 400], ONDE = 3; // hedef hızlar (kar/dk), nota tuşlarında önden basılabilecek nota
  function pace() { // seçilmemişse dersin geçme hızı
    var p = pdata(); if (HIZ.indexOf(p.pace) >= 0) return p.pace;
    var t = APP.targetNet(lessonNo()); return HIZ.filter(function (h) { return h >= t; })[0] || HIZ[HIZ.length - 1];
  }
  // ------------------------------------------------------------------ kullanıcının kendi şarkıları (midi.js)
  function midiAl(file) {
    if (!file) return;
    if (file.size > 3e6) { APP.alert('Dosya çok büyük. MIDI dosyaları genellikle 1 MB’tan küçüktür.', '⚠️', 'Kendi şarkını ekle'); return; }
    file.arrayBuffer().then(function (buf) { midiSor(window.MIDI.oku(buf), file.name.replace(/\.[^.]*$/, '').replace(/[_\s]+/g, ' ').trim()); })
      .catch(function (e) { APP.alert(esc(e && e.midi ? e.message : 'Dosya okunamadı.') + '<br>Uzantısı .mid ya da .midi olan bir dosya seçin. MP3 gibi ses dosyaları notaya çevrilemez.', '⚠️', 'Kendi şarkını ekle'); });
  }
  function midiSor(gr, ad) {
    var sec = window.MIDI.ezgiNo(gr);
    APP.modal({
      title: 'Kendi şarkını ekle',
      body: '<div class="form-row"><label for="md-ad">Şarkının adı</label><input type="text" id="md-ad" maxlength="40" autocomplete="off" value="' + esc(ad.slice(0, 40)) + '"></div>' +
        '<div class="form-row"><label for="md-ezgi">Ezgiyi çalan bölüm</label><select id="md-ezgi">' + gr.map(function (g, i) { return '<option value="' + i + '"' + (i === sec ? ' selected' : '') + '>' + esc(window.MIDI.bolumAdi(g, i)) + '</option>'; }).join('') + '</select></div>' +
        '<p>Süre ' + APP.fmtTime(window.MIDI.sure(gr)) + '. Ezgi ekranda akar, öteki bölümler eşlik olarak duyulur. Şarkı yalnızca bu bilgisayarda saklanır.</p><div class="err" id="md-err"></div>',
      buttons: [{ label: '✗ Vazgeç' }, { label: '✓ Ekle', cls: 'primary', onClick: function () {
        var isim = $('#md-ad').value.trim(); if (!isim) { $('#md-err').textContent = 'Şarkıya bir ad verin.'; return false; }
        var id = window.MIDI.ekle(isim, gr, +$('#md-ezgi').value);
        if (!id) { $('#md-err').textContent = 'Yer kalmadı. Eklediğiniz şarkılardan birini silip yeniden deneyin.'; return false; }
        render(); setTimeout(function () { var b = $('#piano-songs [data-song="' + id + '"]'); if (b) { b.focus(); b.scrollIntoView({ block: 'nearest' }); } APP.toast('Şarkı eklendi: ' + isim); }, 0);
      } }]
    });
  }
  function midiSil(id) {
    APP.confirm('“' + esc(songById(id).ad) + '” listenizden silinsin mi? Bu şarkıdaki yıldızlar da silinir.', '🗑️', 'Şarkıyı sil', '✓ Sil').then(function (ok) {
      if (!ok) return; window.MIDI.sil(id);
      APP.db().users.forEach(function (u) { var g = u.games && u.games.piano; if (g && g.songs) delete g.songs[id]; }); APP.save(); render();
    });
  }
  function songById(id) { return window.SARKILAR.filter(function (s) { return s.id === id; })[0]; }

  // ------------------------------------------------------------------ piyano sesi
  var wave = null, wet = null, voices = [];
  function setup(a) {
    if (wave) return;
    var amp = [0, 1, 0.52, 0.3, 0.2, 0.12, 0.08, 0.045, 0.03, 0.015], re = new Float32Array(amp.length), im = new Float32Array(amp);
    wave = a.createPeriodicWave(re, im);
    var len = Math.floor(a.sampleRate * 1.5), buf = a.createBuffer(2, len, a.sampleRate); // küçük salon yankısı
    for (var c = 0; c < 2; c++) { var d = buf.getChannelData(c); for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
    var cv = a.createConvolver(), g = a.createGain(); cv.buffer = buf; g.gain.value = 0.22; cv.connect(g); g.connect(APP.audioOut(a)); wet = cv;
  }
  function tone(m, vel, sec) {
    var a = APP.audio(); if (!a) return; setup(a);
    var out = APP.audioOut(a), t = a.currentTime, f = 440 * Math.pow(2, (m - 69) / 12), dur = Math.max(0.9, Math.min(3.4, sec || 1.2));
    var g = a.createGain(), lp = a.createBiquadFilter(), o1 = a.createOscillator(), o2 = a.createOscillator(), h = a.createOscillator(), hg = a.createGain();
    var peak = 0.075 * vel;
    o1.setPeriodicWave(wave); o2.setPeriodicWave(wave); o1.frequency.value = f; o2.frequency.value = f; o1.detune.value = -2.5; o2.detune.value = 2.5;
    lp.type = 'lowpass'; lp.Q.value = 0.3; lp.frequency.setValueAtTime(Math.min(9000, f * (4 + 5 * vel)), t); lp.frequency.exponentialRampToValueAtTime(Math.max(400, f * 1.6), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + 0.004);
    g.gain.exponentialRampToValueAtTime(peak * 0.42, t + 0.22); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    h.type = 'sine'; h.frequency.value = Math.min(2400, f * 5.4); hg.gain.setValueAtTime(peak * 0.28, t); hg.gain.exponentialRampToValueAtTime(0.0001, t + 0.045); // çekiç vuruşu
    o1.connect(lp); o2.connect(lp); lp.connect(g); h.connect(hg); hg.connect(g); g.connect(out); g.connect(wet);
    [o1, o2].forEach(function (o) { o.start(t); o.stop(t + dur + 0.03); }); h.start(t); h.stop(t + 0.06);
    var v = { g: g, end: t + dur }; voices = voices.filter(function (x) { return x.end > t; }); voices.push(v);
    if (voices.length > 28) damp(voices.shift(), t);
  }
  function damp(v, t, k) { v.g.gain.cancelScheduledValues(t); v.g.gain.setTargetAtTime(0.0001, t, k || 0.04); }
  function silence(k) { var a = voices.length && APP.audio(); if (a) voices.forEach(function (v) { damp(v, a.currentTime, k); }); voices = []; }
  function thud() { var u = APP.user(); if (u && u.prefs.errSound) { tone(37, 0.45, 0.9); tone(38, 0.35, 0.9); } } // yanlışta müziği bozmayan boğuk ses

  // ------------------------------------------------------------------ klavye -> nota (fiziksel sıraya göre)
  function noteKeys(layout) {
    var rows = window.KLAVYE.LAYOUTS[layout].rows.map(function (r) { return r.filter(function (k) { return !k.gap && !k.special; }).map(function (k) { return k.lo; }); });
    var beyaz = [0, 2, 4, 5, 7, 9, 11], byCh = {}, byNote = {};
    function put(ch, m) { if (!ch) return; byCh[ch] = m; if (!byNote[m] || m >= 72) byNote[m] = ch; }
    function midi(base, i) { return base + 12 * Math.floor(i / 7) + beyaz[i % 7]; }
    var alt = rows[3].slice(1, 11), i, m; // ilk tuş (<) atlanır
    for (i = 0; i < 10; i++) { m = midi(60, i); put(alt[i], m); if (black(m + 1)) put(rows[2][i + 1], m + 1); }
    for (i = 0; i < 12; i++) { m = midi(72, i); put(rows[1][i], m); if (black(m + 1) && i + 2 < 13) put(rows[0][i + 2], m + 1); }
    return { byCh: byCh, byNote: byNote };
  }

  // ------------------------------------------------------------------ metin
  function shuffleBag(list) {
    var b = [];
    return function () { if (!b.length) b = list.slice(); return b.splice(Math.floor(Math.random() * b.length), 1)[0]; };
  }
  // Şarkı bitene kadar tükenmeyen metin: her çağrıda sıradaki parçayı verir
  function textSource(src, lesson) {
    var K = APP.KIT, f = APP.fam(APP.user().layout), i = 0;
    if (src === 'metin') {
      var lines = APP.lesson(f, lesson).l.map(function (l) { return l.replace(/\s+/g, ' ').trim(); }).filter(Boolean);
      return function () { return lines[i++ % lines.length]; };
    }
    var known = src === 'tum' ? K.allLetters() : K.levelLetters(lesson), max = src === 'tum' ? 8 : Math.round(4 + Math.min(1, lesson / 58) * 4);
    var words = K.wordsFor(known, 2, max); return shuffleBag(words.length ? words : known);
  }
  function fillText() { while (P.next && P.text.length - P.p < 90) P.text += (P.text ? ' ' : '') + P.next(); }

  // ------------------------------------------------------------------ durum ve çizim
  var P = null, cv, ctx, view = 1, raf = 0, last = 0, calm = false, fx = [], glow = {}, hl = [], kb = '', hintCh = null, composing = false;
  function active() { return $('#screen-piano').classList.contains('active'); }
  function fit() {
    var sc = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--scale')) || 1;
    view = Math.min(3, Math.max(1, sc * (window.devicePixelRatio || 1))); cv.width = Math.round(W * view); cv.height = Math.round(H * view);
  }
  function rr(x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function text(s, x, y, size, color, align, bold, font) { ctx.font = (bold ? 'bold ' : '') + size + 'px ' + (font || FONT); ctx.fillStyle = color; ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y); }
  function setRange(lo, hi) { // çizilecek piyano: do'dan si'ye tam oktavlar, en az iki oktav
    lo = Math.floor(lo / 12) * 12; hi = Math.floor(hi / 12) * 12 + 11; if (hi - lo < 23) hi = lo + 23;
    var n = 0, m; for (m = lo; m <= hi; m++) if (!black(m)) n++;
    P.keys = {}; P.lo = lo; P.hi = hi; var w = W / n, x = 0;
    for (m = lo; m <= hi; m++) if (!black(m)) { P.keys[m] = { x: x, w: w }; x += w; } else P.keys[m] = { x: x - w * 0.3, w: w * 0.6 };
  }
  function hit(m, color) {
    glow[m] = { a: 1, c: color }; if (calm || !P.keys[m]) return;
    var k = P.keys[m];
    for (var i = 0; i < 9; i++) fx.push({ x: k.x + k.w * Math.random(), y: PY - 2, vx: (Math.random() - 0.5) * 70, vy: -40 - Math.random() * 110, life: 0.65, c: color });
  }
  function draw() {
    ctx.setTransform(view, 0, 0, view, 0, 0);
    var g = ctx.createLinearGradient(0, 0, 0, PY); g.addColorStop(0, '#0b1020'); g.addColorStop(1, '#1d2947'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    var m, k, col = P.color;
    for (m = P.lo; m <= P.hi; m++) if (m % 12 === 0 || m % 12 === 5) { ctx.fillStyle = m % 12 ? 'rgba(255,255,255,.05)' : 'rgba(255,255,255,.13)'; ctx.fillRect(P.keys[m].x, TOP, 1, PY - TOP); }
    ctx.save(); ctx.beginPath(); ctx.rect(0, TOP, W, PY - TOP); ctx.clip();
    if (P.free) P.trail.forEach(function (t) { // serbest çalmada notalar yukarı süzülür
      k = P.keys[t.m]; var y = PY - (P.t - t.t) * 70; ctx.globalAlpha = Math.max(0, 1 - (P.t - t.t) / 2.6); rr(k.x + 3, y - 22, k.w - 6, 20, 6); ctx.fillStyle = black(t.m) ? '#a78bfa' : col; ctx.fill(); ctx.globalAlpha = 1;
    });
    else for (var i = Math.max(0, P.i - 6); i < P.notes.length; i++) {
      var n = P.notes[i], y1 = PY - (n.y - P.cam), h = n.h - 3; if (y1 < TOP) break; if (y1 - h > PY) continue;
      k = P.keys[n.m]; var nota = P.src === 'nota', cur = i === (nota ? P.p : P.i) && P.state !== 'over', bw = Math.max(k.w - 6, 24), x = k.x + (k.w - bw) / 2;
      if (n.bar) { ctx.fillStyle = 'rgba(255,255,255,.09)'; ctx.fillRect(0, y1, W, 1); }
      ctx.globalAlpha = i < P.i ? 0.3 : cur ? 1 : 0.86; rr(x, y1 - h, bw, h, 7); ctx.fillStyle = black(n.m) ? '#7c3aed' : col; ctx.fill();
      if (cur) { ctx.lineWidth = 2.5; ctx.strokeStyle = nota && P.wrong ? '#ff6b6b' : '#fff'; ctx.stroke(); }
      if (nota && i >= P.i) text(i < P.p ? '✓' : P.text[i], x + bw / 2, y1 - 11, cur ? 19 : 16, '#fff', 'center', true);
      ctx.globalAlpha = 1;
    }
    fx.forEach(function (p) { ctx.globalAlpha = Math.max(0, p.life / 0.65); ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, 2.4, 0, 6.29); ctx.fill(); }); ctx.globalAlpha = 1;
    ctx.restore();
    if (!P.free && P.src !== 'nota' && P.state !== 'demo') { // müziğin nefesi: doldukça müzik sürer
      var tk = P.state === 'over' ? 0 : P.tank / P.cap; ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(0, TOP - 4, W, 6);
      ctx.fillStyle = P.rich ? '#facc15' : tk > 0.3 ? '#22c55e' : '#ef4444'; ctx.fillRect(0, TOP - 4, W * Math.max(0, tk), 6);
    }
    if (P.state === 'run' && P.wait > 0.6 && P.src !== 'nota') { rr(W / 2 - 170, TOP + 14, 340, 28, 8); ctx.fillStyle = 'rgba(185,28,28,.92)'; ctx.fill(); text('Müzik sizi bekliyor, yazmaya devam edin', W / 2, TOP + 29, 14, '#fff', 'center', true); }
    // yazı şeridi
    ctx.fillStyle = '#f1f5f9'; ctx.fillRect(0, 0, W, TOP - 4);
    if (P.free) text('Serbest çalma: klavyeyle ya da fareyle çalın', W / 2, 18, 15, '#334155');
    else {
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, TOP - 4); ctx.clip();
      ctx.font = '24px ' + MONO; var cw = ctx.measureText('m').width, x0 = 236 - (P.scroll - 0) * cw;
      ctx.fillStyle = P.wrong ? '#ffb4ac' : '#bfe8ff'; ctx.fillRect(x0 + P.p * cw - 1, 3, cw + 2, TOP - 10);
      for (var q = Math.max(0, P.p - 20); q < Math.min(P.text.length, P.p + 60); q++) { var c = P.text[q]; text(q === P.p && c === ' ' ? '␣' : c, x0 + q * cw, 18, 24, q < P.p ? '#94a3b8' : '#b91c1c', 'left', false, MONO); }
      ctx.restore();
    }
    // piyano
    ctx.fillStyle = '#7f1d1d'; ctx.fillRect(0, PY - 1, W, 4);
    [false, true].forEach(function (blk) {
      for (m = P.lo; m <= P.hi; m++) {
        if (black(m) !== blk) continue; k = P.keys[m]; var gl = glow[m], down = gl && gl.a > 0.45 ? 2 : 0, ph = blk ? 48 : H - PY - 4;
        rr(k.x + (blk ? 0 : 0.5), PY + 3 + down - 4, k.w - (blk ? 0 : 1), ph + 4, blk ? 3 : 5); ctx.fillStyle = blk ? '#111827' : '#fbfbf7'; ctx.fill();
        if (!blk) { ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 1; ctx.stroke(); }
        if (gl) { ctx.globalAlpha = gl.a * 0.85; ctx.fillStyle = gl.c; ctx.fill(); ctx.globalAlpha = 1; }
        var lab = P.labels && P.labels[m];
        if (blk) { if (lab) text(lab, k.x + k.w / 2, PY + 36, 12, '#fff', 'center', true); }
        else { if (lab) text(lab, k.x + k.w / 2, H - 26, 14, '#0b3fa8', 'center', true); text(AD[m % 12], k.x + k.w / 2, H - 11, 10, '#64748b'); }
      }
    });
    if (P.state === 'ready') {
      ctx.fillStyle = 'rgba(11,16,32,.72)'; ctx.fillRect(0, TOP + 44, W, 74);
      text(P.song.ad, W / 2, TOP + 68, 21, '#fff', 'center', true); text(P.src === 'nota' ? 'İlk notaya basın. Şarkı kendi ritminde akar, geç kalırsanız sizi bekler.' : 'Yazmaya başlayın. Dakikada ' + P.pace + ' karakterle müzik hiç kesilmez.', W / 2, TOP + 96, 14, '#dbeafe');
    }
  }
  function hud() {
    var set = function (id, v) { var e = $(id); if (e.textContent !== v) e.textContent = v; };
    var N = P.free ? 0 : P.notes.length;
    set('#pn-score', P.free ? P.count + ' nota' : P.i + ' / ' + N + ' nota');
    set('#pn-time', APP.fmtTime(P.t)); set('#pn-acc', P.ok + P.errs ? '%' + String(acc()).replace('.', ',') : '—');
    set('#pn-speed', speed() ? speed() + ' kar/dk' : '—'); set('#pn-flow', !P.free && P.t > 1 && P.state !== 'demo' ? '%' + flow() : '—');
    set('#pn-note', P.lastM ? AD[P.lastM % 12] : '—');
    var ch = !P.free && (P.state === 'ready' || P.state === 'run') ? P.text[P.p] : null; hint(pdata().hint ? ch : null);
  }
  function hint(ch) {
    if (hintCh === ch) return; hintCh = ch; hl.forEach(function (e) { e.classList.remove('hl'); }); hl = [];
    var info = ch ? window.KLAVYE.keysFor(kb, ch) : null;
    if (info) info.keys.forEach(function (id) { $$('#pn-keyboard .key[data-id="' + id + '"]').forEach(function (e) { e.classList.add('hl'); hl.push(e); }); });
    $('#pn-finger').textContent = info ? (ch === ' ' ? 'Boşluk: başparmak' : ch + ': ' + info.fingers.map(function (f) { return FINGER[f] || 'başparmak'; }).join(' + ')) : '';
  }
  function press(ch, wrong) {
    var info = window.KLAVYE.keysFor(kb, ch); if (!info) return; var c = wrong ? 'wrong' : 'press';
    $$('#pn-keyboard .key[data-id="' + info.keys[0] + '"]').forEach(function (e) { e.classList.add(c); setTimeout(function () { e.classList.remove(c); }, wrong ? 260 : 110); });
  }

  function acc() { var n = P.ok + P.errs; return n ? Math.round(P.ok / n * 1000) / 10 : 0; }
  function speed() { return P.src !== 'nota' && P.t > 2 && P.ok > 3 ? Math.round(P.ok / P.t * 60) : 0; }
  // Müziğin kesilmeden çaldığı sürenin payı
  function flow() { return Math.max(0, Math.round((1 - P.stall / Math.max(0.1, P.t)) * 100)); }

  // ------------------------------------------------------------------ çalma
  function sound(i) { // şarkının i. notası ve gerekiyorsa eşliği
    var n = P.notes[i], beat = 60 / P.song.bpm;
    tone(n.a || n.m, n.bar ? 1 : 0.86, (n.l || n.d) * beat + 0.9); hit(n.m, black(n.m) ? '#a78bfa' : P.color); P.lastM = n.m;
    if (n.chNew) { tone(n.ch.bas, 0.62, 2.6); n.ch.ses.forEach(function (m) { tone(m, 0.26, 2.2); }); }
    if (P.rich) tone((n.a || n.m) + 12, 0.24, (n.l || n.d) * beat + 0.6); // hedeften hızlı yazınca tempo değil, ses zenginleşir
  }
  function type(ch) {
    if (!P) return;
    if (P.free) { var fm = P.nk.byCh[ch] || P.nk.byCh[ch.toLocaleLowerCase('tr')]; if (fm && P.state === 'run') { press(ch); playFree(fm); } return; }
    if (P.state === 'demo') { restart(); return; }
    if (P.state === 'ready') { if (ch === ' ') return; P.state = 'run'; P.lastT = 0; }
    if (P.state !== 'run' || P.p >= P.text.length) return;
    if (P.src === 'nota' && P.p - P.i >= ONDE) return; // müzik çok geriden gelmesin, duran oyuncudan sonra çalmasın
    var exp = P.text[P.p], now = performance.now(), dt = P.lastT ? now - P.lastT : 0, ok = ch === exp;
    if (P.src !== 'nota' && exp !== ' ' && (!P.wrong || ok)) APP.recordStat(APP.user(), exp, ok && !P.wrong, dt); // aynı harfte tekrarlanan yanlışlar bir kez sayılır
    press(ch, !ok);
    if (!ok) { P.errs++; P.wrong = true; thud(); return; }
    P.lastT = now; P.wrong = false; P.ok++; P.p++;
    if (P.src !== 'nota') { sustain(dt); fillText(); }
  }
  // Müzik, kullanıcının kendi tuş aralığının iki katı kadar sürer; hedef hızın altında kalınırsa araya sessizlik girer
  function sustain(dt) {
    var hedef = 60 / P.pace; if (dt) P.avg = P.avg * 0.7 + Math.min(dt / 1000, hedef * 1.5) * 0.3;
    P.cap = P.tank = Math.min(hedef * 1.5, Math.max(0.35, P.avg * 2)); P.rich = P.avg < hedef * 0.8;
  }
  // Şarkının saati: her zaman aynı hızda ilerler ya da durur, asla hızlanmaz
  function clock(dt) {
    var beat = P.beat + dt * P.song.bpm / 60, N = P.notes, go = true;
    if (P.state === 'run') {
      if (P.src === 'nota') { // basılmamış notanın önüne geçilmez
        if (P.p < N.length && beat >= N[P.p].s) { beat = N[P.p].s; go = false; }
      } else {
        P.tank = Math.max(0, P.tank - dt);
        if (P.tank <= 0) { beat = P.beat; go = false; }
      }
      var w = P.wait, sus = P.src === 'nota' ? 0.6 : 0.01; P.wait = go ? 0 : w + dt;
      if (w < sus && P.wait >= sus) silence(0.12); // çınlayan notalar da yumuşakça susar
      if (!go) P.stall += dt;
    }
    P.beat = beat;
    while (P.i < N.length && N[P.i].s <= P.beat + 1e-6 && (P.state !== 'run' || P.src !== 'nota' || P.i < P.p)) { sound(P.i); P.i++; }
    var sinir = P.state === 'run' && P.src === 'nota' && P.i < N.length ? N[P.i].s - 1e-6 : Infinity, es; // eşlik, beklenen notanın önüne geçmez
    while ((es = P.eslik[P.j]) && es.s <= P.beat + 1e-6 && es.s < sinir) { tone(es.m, 0.42, es.d + 0.7); P.j++; }
    var c = N[Math.max(0, P.i - 1)]; P.cam = c.y + c.h * Math.min(1, Math.max(0, (P.beat - c.s) / c.d));
    return P.beat > P.end;
  }
  function playFree(m) { tone(m, 0.95, 2.4); hit(m, black(m) ? '#a78bfa' : P.color); P.lastM = m; P.count++; P.trail.push({ m: m, t: P.t }); if (P.trail.length > 80) P.trail.shift(); }

  function open(state) { // çalma ekranını hazırlar
    var s = APP.session(); if (s && s.state === 'running') APP.pause();
    APP.audio(); silence(); fx = []; glow = {}; calm = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
    APP.show('screen-piano'); $('#piano-menu').classList.add('hidden'); $('#piano-play').classList.remove('hidden');
    $('#pn-over').classList.add('hidden'); $('#pn-pause').classList.add('hidden');
    kb = APP.user().layout; APP.renderKeyboard($('#pn-keyboard'), kb); hl = []; hintCh = undefined;
    $('#screen-piano .game-kb').style.cssText = $('.kb-area').style.cssText; // ana ekranda seçilen klavye rengi
    P.state = state; $('#pn-demo').classList.toggle('hidden', !!P.free); $('#pn-demo').textContent = state === 'demo' ? 'Dinlemeyi bitir' : 'Önce dinle';
    fit(); hud(); draw(); if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); }
    focus();
  }
  function play(id, demo) {
    var p = pdata(), song = songById(id), notes = song.kendi ? window.MIDI.coz(song.kendi) : window.sarkiCoz(song), es = song.kendi ? window.MIDI.eslik(song.kendi) : [], nota = p.src === 'nota', e = notes[notes.length - 1], len = e.s + e.d;
    es.forEach(function (n) { len = Math.max(len, n.s + n.d); });
    function iki(a) { return a.concat(a.map(function (n) { return Object.assign({}, n, { s: n.s + len }); })); }
    if (!nota && len * 60 / song.bpm < 45) { notes = iki(notes); es = iki(es); len *= 2; } // kısa şarkı iki kez çalar
    P = { song: song, src: p.src, lesson: lessonNo(), pace: pace(), notes: notes, end: len, eslik: es, j: 0, text: '', color: song.renk, i: 0, p: 0, beat: 0, cam: 0, scroll: 0, t: 0, ok: 0, errs: 0, tank: 0, cap: 1, avg: 60 / pace(), stall: 0, wait: 0, rich: false, lastT: 0, wrong: false };
    if (nota) { var nk = noteKeys(APP.user().layout); P.text = notes.map(function (x) { return nk.byNote[x.m]; }).join(''); } else { P.next = textSource(p.src, P.lesson); fillText(); }
    if (nota && !demo) { P.beat = notes[0].s; while (es[P.j] && es[P.j].s < P.beat - 1e-6) P.j++; } // ilk tuşta ezgi başlasın, giriş beklenmesin
    var ms = notes.map(function (n) { return n.m; }); setRange(Math.min.apply(null, ms), Math.max.apply(null, ms));
    var y = 0; notes.forEach(function (n) { n.y = y; n.h = 23 + 18 * Math.min(2, n.d); y += n.h; }); // uzun notalar uzun görünür, ama sıradaki harfler hep ekranda kalır
    if (p.src === 'nota') P.labels = noteKeys(APP.user().layout).byNote;
    $('#pn-title').textContent = song.ad + ' • ' + SRC[p.src][0] + (usesLesson(p.src) ? ' (Ders ' + P.lesson + ')' : '');
    $('#pn-how').textContent = p.src === 'nota' ? 'Tuşların üstündeki harf o notayı çalar. En çok 3 nota önden basabilirsiniz.' : 'Şarkı kendi ritminde çalar. Yazmayı bırakırsanız müzik de durur, devam edince kaldığı yerden sürer.';
    open(demo ? 'demo' : 'ready');
  }
  function free() {
    P = { free: true, color: '#0ea5e9', t: 0, ok: 0, errs: 0, count: 0, trail: [], nk: noteKeys(APP.user().layout) };
    P.labels = {}; Object.keys(P.nk.byCh).forEach(function (c) { var m = P.nk.byCh[c]; P.labels[m] = P.labels[m] ? P.labels[m] + ' ' + c : c; });
    setRange(60, 91); $('#pn-title').textContent = 'Serbest piyano'; $('#pn-how').textContent = 'Alt sıra kalın, üst sıra ince sesler. Siyah tuşlar bir üstteki sırada.';
    open('run');
  }
  function restart() { if (P.free) free(); else play(P.song.id); }
  function loop(t) {
    raf = 0; if (!P || !active()) return;
    var dt = Math.min(0.05, Math.max(0, (t - last) / 1000)), k; last = t;
    if (APP.modalOpen()) pause();
    if (P.state === 'run') P.t += dt;
    if (P.state === 'demo') P.t += dt;
    if (!P.free && (P.state === 'demo' || P.state === 'run') && clock(dt)) { if (P.state === 'demo') { restart(); return; } finish(); }
    if (!P.free) P.scroll += (P.p - P.scroll) * (1 - Math.exp(-dt * 16));
    if (P.state !== 'pause') {
      for (k in glow) { glow[k].a -= dt * 2.4; if (glow[k].a <= 0) delete glow[k]; }
      fx = fx.filter(function (p) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 190 * dt; return p.life > 0; });
    }
    hud(); draw(); raf = requestAnimationFrame(loop);
  }
  function pause() {
    if (!P || (P.state !== 'run' && P.state !== 'demo')) return;
    P.prev = P.state; P.state = 'pause'; silence(); $('#pn-pause').classList.remove('hidden');
  }
  function resume() { if (!P || P.state !== 'pause') return; P.state = P.prev; P.lastT = 0; $('#pn-pause').classList.add('hidden'); focus(); }

  function stars(k) { return '★★★'.slice(0, k) + '☆☆☆'.slice(0, 3 - k); }
  function finish() {
    P.state = 'over'; P.endAt = performance.now();
    var p = pdata(), a = acc(), fl = flow(), sp = P.src === 'nota' ? 0 : Math.round(P.ok / Math.max(1, P.t) * 60), st = 1 + (a >= 95 ? 1 : 0) + (fl >= 90 ? 1 : 0), old = p.songs[P.song.id] || { st: 0, sp: 0, n: 0 };
    p.songs[P.song.id] = { st: Math.max(old.st, st), sp: Math.max(old.sp, sp), n: old.n + 1 }; APP.save();
    $('#pn-over-title').innerHTML = esc(P.song.ad) + ' tamamlandı! <span class="stars">' + stars(st) + '</span>';
    var rows = [['Doğruluk', '<b>%' + String(a).replace('.', ',') + '</b> <small>%95 ve üstü bir yıldız</small>'], ['Kesintisiz müzik', '<b>%' + fl + '</b> <small>%90 ve üstü bir yıldız</small>']];
    if (P.src !== 'nota') rows.push(['Hız', '<b>' + sp + '</b> kar/dk ' + (old.n && sp > old.sp ? '<b class="rec">Yeni rekor!</b>' : '<small>rekorunuz ' + Math.max(old.sp, sp) + '</small>')], ['Hedef hız', P.pace + ' kar/dk' + (fl >= 90 && a >= 95 && P.pace < HIZ[HIZ.length - 1] ? ' <small>rahat geçtiniz, sıradaki hedef ' + HIZ[HIZ.indexOf(P.pace) + 1] + '</small>' : '')]);
    $('#pn-over-rows').innerHTML = rows.map(function (r) { return '<div class="go-row"><span>' + r[0] + '</span><span>' + r[1] + '</span></div>'; }).join('');
    var me = P; setTimeout(function () { // son nota tınlasın, sonra sonuç gelsin
      if (P !== me || !active()) return; $('#pn-over').classList.remove('hidden'); if (st > old.st) APP.SND.applause();
    }, 1300);
  }
  function nextSong() { var L = window.SARKILAR, i = L.indexOf(P.song); play(L[(i + 1) % L.length].id); }

  // ------------------------------------------------------------------ şarkı listesi
  var dersNo = null, dersKey = '';
  function usesLesson(src) { return src === 'ders' || src === 'metin'; }
  function lessonNo() { // liste açılınca kullanıcının bulunduğu ders seçili gelir
    var u = APP.user(), f = APP.fam(u.layout), key = u.id + f; if (dersKey !== key || !dersNo) { dersKey = key; dersNo = u.last[f] || 1; } return dersNo;
  }
  function menu() {
    var s = APP.session(), id = P && P.song && P.song.id; if (s && s.state === 'running') APP.pause();
    silence(); P = null; APP.show('screen-piano'); $('#piano-play').classList.add('hidden'); $('#piano-menu').classList.remove('hidden'); render();
    var b = $('#piano-songs [data-song="' + (id || 'yildiz') + '"]'); if (b) b.focus({ preventScroll: true });
  }
  function render() {
    var p = pdata(), u = APP.user(), f = APP.fam(u.layout), total = 0;
    $('#piano-songs').innerHTML = window.SARKILAR.map(function (s, i) {
      var r = p.songs[s.id], st = r ? r.st : 0; total += st;
      return (s.kendi ? '<div class="pwrap">' : '') + '<button type="button" class="pcard" data-song="' + s.id + '" style="--c:' + s.renk + '" title="' + esc(s.ad + ' • ' + s.kim) + '"><i>' + (i + 1) + '</i><span><b>' + esc(s.ad) + '</b><small>' + esc(s.kim) + '</small><em>' + ['', 'Kolay', 'Orta', 'Zor'][s.zor] + '<span class="stars">' + stars(st) + '</span>' + (r && r.sp ? r.sp + ' kar/dk' : '') + '</em></span></button>' + (s.kendi ? '<button type="button" class="pdel" data-del="' + s.id + '" title="Şarkıyı sil" aria-label="' + esc(s.ad) + ' şarkısını sil">×</button></div>' : '');
    }).join('');
    $$('#piano-songs .pdel').forEach(function (b) { b.addEventListener('click', function () { midiSil(b.getAttribute('data-del')); }); });
    $$('#piano-songs .pcard').forEach(function (b) { b.addEventListener('click', function () { play(b.getAttribute('data-song')); }); });
    $('#piano-user').textContent = '★ ' + total + ' / ' + window.SARKILAR.length * 3;
    $$('input[name=psrc]').forEach(function (r) { r.checked = r.value === p.src; });
    $('#piano-hint').checked = p.hint !== false; var o = '', cur = lessonNo();
    for (var n = 1; n <= 99; n++) if (APP.lesson(f, n) && (n === cur || APP.isUnlocked(u, f, n))) o += '<option value="' + n + '"' + (n === cur ? ' selected' : '') + '>Ders ' + n + '</option>';
    $('#piano-lesson').innerHTML = o;
    $('#piano-pace').innerHTML = HIZ.map(function (h) { return '<option' + (h === pace() ? ' selected' : '') + '>' + h + '</option>'; }).join(''); desc();
  }
  function desc() { var p = pdata(); $('#piano-desc').textContent = SRC[p.src][1]; $('#piano-lesson').disabled = !usesLesson(p.src); $('#piano-pace').disabled = p.src === 'nota'; }
  function back() { if (P) menu(); else { APP.show('screen-main'); APP.focusInput(); } }
  APP.openPiano = function () { dersNo = null; P = null; window.MIDI.yukle(); menu(); };

  // ------------------------------------------------------------------ girişler
  function focus() { var t = $('#piano-input'); if (document.activeElement !== t) t.focus({ preventScroll: true }); }
  document.addEventListener('DOMContentLoaded', function () {
    cv = $('#piano-canvas'); ctx = cv.getContext('2d'); var ta = $('#piano-input');
    function flush() { var v = ta.value; ta.value = ''; for (var i = 0; i < v.length; i++) if (v[i] !== '\n' && v[i] !== '\t') type(v[i]); }
    ta.addEventListener('compositionstart', function () { composing = true; });
    ta.addEventListener('compositionend', function () { composing = false; flush(); });
    ta.addEventListener('input', function () { if (!composing) flush(); });
    ['paste', 'drop'].forEach(function (n) { ta.addEventListener(n, function (e) { e.preventDefault(); }); });
    function caps(e) { if (e.getModifierState) $('#pn-caps').classList.toggle('hidden', !P || !e.getModifierState('CapsLock')); }
    document.addEventListener('keydown', function (e) {
      if (!active() || APP.modalOpen() || e.defaultPrevented) return; caps(e);
      if (e.key === 'Escape') { e.preventDefault(); if (P && P.state === 'pause') resume(); else if (P && (P.state === 'run' || P.state === 'demo')) pause(); else back(); return; }
      if (!P) {
        var step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -4, ArrowDown: 4 }[e.key], on = document.activeElement;
        if (step && on && on.classList.contains('pcard')) { e.preventDefault(); var all = $$('#piano-songs .pcard'), to = all[Array.prototype.indexOf.call(all, on) + step]; if (to) to.focus(); }
        return;
      }
      if (P.state === 'over' || P.state === 'pause') {
        var btn = document.activeElement && document.activeElement.tagName === 'BUTTON';
        if (e.key === 'Enter' && !btn) { e.preventDefault(); if (P.state === 'pause') resume(); else if (performance.now() - P.endAt > 1500) nextSong(); }
        return;
      }
      if (e.key === 'Tab' || e.key === 'Enter' || e.key === 'Backspace') { e.preventDefault(); return; }
      if (e.repeat && e.key.length === 1) { e.preventDefault(); return; } // basılı tutulan tuş tekrar çalmasın
      if (!e.ctrlKey || e.altKey) focus();
    });
    document.addEventListener('keyup', function (e) { if (active()) caps(e); });
    window.addEventListener('blur', function () { if (active()) pause(); });
    document.addEventListener('visibilitychange', function () { if (document.hidden && active()) pause(); });
    window.addEventListener('resize', function () { if (active() && P) { fit(); draw(); } });
    $('#piano-area').addEventListener('mousedown', function (e) { if (!e.target.closest('button')) setTimeout(focus, 0); });
    cv.addEventListener('pointerdown', function (e) { // serbest modda fare ve dokunma
      if (!P || !P.free || P.state !== 'run') return;
      var r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W, y = (e.clientY - r.top) / r.height * H, found = null; if (y < PY) return;
      for (var m = P.lo; m <= P.hi; m++) { var k = P.keys[m]; if (x >= k.x && x < k.x + k.w && (black(m) ? y < PY + 51 : found == null || !black(found))) found = m; }
      if (found != null) playFree(found);
    });
    $('#piano-back').addEventListener('click', back);
    $('#piano-free').addEventListener('click', free);
    var dosya = $('#piano-file'); $('#piano-midi').addEventListener('click', function () { dosya.click(); });
    dosya.addEventListener('change', function () { var f = dosya.files[0]; dosya.value = ''; midiAl(f); });
    $('#screen-piano').addEventListener('dragover', function (e) { e.preventDefault(); });
    $('#screen-piano').addEventListener('drop', function (e) { e.preventDefault(); if (!P && !APP.modalOpen()) midiAl(e.dataTransfer.files[0]); });
    $('#pn-demo').addEventListener('click', function () { if (P.state === 'demo') restart(); else if (P.state !== 'over') play(P.song.id, true); });
    $('#pn-resume').addEventListener('click', resume); $('#pn-restart').addEventListener('click', restart); $('#pn-quit').addEventListener('click', menu);
    $('#pn-next').addEventListener('click', nextSong); $('#pn-again').addEventListener('click', restart); $('#pn-menu').addEventListener('click', menu);
    $$('input[name=psrc]').forEach(function (r) { r.addEventListener('change', function () { pdata().src = r.value; APP.save(); desc(); }); });
    $('#piano-hint').addEventListener('change', function (e) { pdata().hint = e.target.checked; APP.save(); });
    $('#piano-lesson').addEventListener('change', function (e) { dersNo = +e.target.value; render(); });
    $('#piano-pace').addEventListener('change', function (e) { pdata().pace = +e.target.value; APP.save(); });
  });
})();
