// 10 Parmak — Ağda yarış: aynı yerel ağdaki 2-4 bilgisayar aynı metni yazarak yarışır.
// Bilgisayarlar arası bağlantıyı ag_yardimcisi.ps1 kurar ("10 Parmak.cmd" başlatır); bu dosya
// yalnızca kendi bilgisayarındaki yardımcıyla (127.0.0.1) konuşur. İnternet gerekmez.
// Yarışı kuran sayfa "meta" bilgisini (durum, metin, başlangıç anı, sonuç) yazar; her oyuncu kendi durumunu gönderir.
(function () {
  'use strict';
  var APP = window.APP, $ = APP.$, $$ = APP.$$, esc = APP.esc, K = APP.KIT;
  var MAX = 4;
  var COLORS = [['#ff9d92', '#cc140b'], ['#9cccff', '#0b4fc4'], ['#a6f09e', '#129b1b'], ['#ffe58a', '#e79a12']];
  var LENS = { 120: 'Kısa', 240: 'Orta', 420: 'Uzun' };
  var ERR = {
    dolu: 'Bu yarış dolu. En çok 4 kişi yarışabilir.', basladi: 'Bu yarış başlamış. Bitince yeniden deneyin.', yok: 'Yarışı kuran kişi yarışı kapattı.',
    ulasilamadi: 'Yarışı kuran bilgisayara ulaşılamadı. İki bilgisayar da aynı ağda olmalı ve yarışı kuran bilgisayarda Windows güvenlik duvarı izni verilmiş olmalı.',
    adres: 'Adres geçerli değil. Örnek: 192.168.1.34', kapi: 'Bu bilgisayarda zaten açık bir yarış var. Diğer 10 Parmak penceresini kapatıp yeniden deneyin.'
  };

  // ------------------------------------------------------------------ yardımcıyla konuşma
  var tok = /#ag=(\d{4,5})\.([0-9a-zA-Z]{8,64})/.exec(location.hash || ''), port = tok ? +tok[1] : 0, found = false;
  function b64(o) { return btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function unb64(s) { try { return JSON.parse(decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))))); } catch (e) { return null; } }
  function rid(n) { var a = new Uint8Array(n), s = ''; crypto.getRandomValues(a); a.forEach(function (x) { s += (x % 36).toString(36); }); return s; }
  // Yanıt: her satır "ad=deger"; aynı ad birden çok gelebilir
  function call(what, form, ms, p) {
    var body = Object.keys(form || {}).map(function (k) { return k + '=' + form[k]; }).join('\n'), ac = new AbortController(), t = setTimeout(function () { ac.abort(); }, ms || 4000);
    return fetch('http://127.0.0.1:' + (p || port) + '/' + what + '?k=' + tok[2], { method: 'POST', body: body, signal: ac.signal, cache: 'no-store', keepalive: true }).then(function (r) {
      if (!r.ok) throw new Error('http ' + r.status); return r.text();
    }).then(function (s) {
      clearTimeout(t); var o = {};
      s.split('\n').forEach(function (l) { var i = l.indexOf('='); if (i > 0) (o[l.slice(0, i)] = o[l.slice(0, i)] || []).push(l.slice(i + 1).trim()); });
      return o;
    }, function (e) { clearTimeout(t); throw e; });
  }
  function hello() {
    if (!tok) return Promise.reject(new Error('yok'));
    if (found) return call('selam');
    var base = port, i = 0;
    return (function next() { return call('selam', null, 2500, base + i).then(function (o) { port = base + i; found = true; return o; }, function (e) { if (++i > 2) throw e; return next(); }); })();
  }
  if (tok) { // yardımcı, sayfa açık olduğu sürece çalışır
    var keep = function () { hello().catch(function () {}); };
    setTimeout(keep, 2000); setInterval(keep, 20000);
  }

  // ------------------------------------------------------------------ oda
  var R = null; // { host, ip, id, key, meta, players: {id: durum}, off, fails, my, rn, race }
  var timer = 0;
  function visible() { return !$('#net-lobby').classList.contains('hidden') && $('#screen-games').classList.contains('active'); }
  function hostNow() { return performance.now() + R.off; } // yarışı kuran bilgisayarın saati (ms)
  function num(v, a, b) { v = +v; return v >= a && v <= b ? v : a; }
  function cleanPlayer(d) {
    if (!d || typeof d !== 'object') return null;
    return { n: String(d.n || 'Oyuncu').slice(0, 20), i: num(d.i, 0, 5000), e: num(d.e, 0, 99999), f: num(d.f, 0, 36e5), rn: num(d.rn, 0, 1e6), kb: String(d.kb || '').slice(0, 2) };
  }
  function cleanMeta(m) {
    if (!m || ['oda', 'yaris', 'sonuc'].indexOf(m.st) < 0) return null;
    return {
      st: m.st, rn: num(m.rn, 0, 1e6), n: Math.round(num(m.n, 1, 99)), len: LENS[m.len] ? +m.len : 240, text: String(m.text || '').slice(0, 1500), at: num(m.at, 0, 1e13),
      ids: Array.isArray(m.ids) ? m.ids.slice(0, MAX).map(String) : [],
      res: Array.isArray(m.res) ? m.res.slice(0, MAX).map(function (r) { var c = cleanPlayer(r) || cleanPlayer({}); c.id = String(r && r.id); return c; }) : []
    };
  }
  function enter(host, ip) {
    var u = APP.user();
    R = { host: host, ip: ip, id: rid(10), key: rid(20), off: 0, rtt: [], fails: 0, players: {}, rn: 0, race: null, joined: host,
      my: { n: u.name.slice(0, 20), i: 0, e: 0, f: 0, rn: 0, kb: u.layout === 'f' ? 'F' : 'Q' },
      meta: host ? { st: 'oda', rn: 0, n: K.reached(), len: 240, text: '', at: 0, ids: [], res: [] } : null };
    schedule(0);
  }
  function schedule(ms) { clearTimeout(timer); timer = setTimeout(sync, ms); }
  function sync() {
    if (!R) return;
    var me = R, f = { id: R.id, key: R.key, d: b64(R.my) }, t0 = performance.now();
    if (R.host) { f.meta = b64(R.meta); f.kilit = R.meta.st === 'oda' ? 0 : 1; } else f.ip = R.ip.replace(/\./g, '-');
    call('esitle', f, 4500).then(function (o) {
      if (R !== me) return;
      if (o.err) { fail(o.err[0]); return; }
      var t1 = performance.now(), rtt = t1 - t0;
      // Saat farkı: son ölçümlerden gidiş dönüşü en kısa olan en doğrusudur
      R.rtt.push({ r: rtt, o: +o.now[0] - (t0 + t1) / 2 }); if (R.rtt.length > 30) R.rtt.shift();
      R.off = R.rtt.reduce(function (a, b) { return b.r < a.r ? b : a; }).o;
      R.fails = 0; R.joined = true; R.players = {};
      (o.p || []).forEach(function (l) { var i = l.indexOf('.'), c = cleanPlayer(unb64(l.slice(i + 1))); if (c && i > 0) R.players[l.slice(0, i)] = c; });
      if (!R.host) R.meta = cleanMeta(unb64((o.meta || [''])[0])) || R.meta;
      onState();
      schedule(R.meta && R.meta.st === 'yaris' ? 130 : 600);
    }).catch(function () { if (R === me) fail('baglanti'); });
  }
  function fail(code) {
    R.fails++;
    var fatal = code === 'yok' || code === 'dolu' || code === 'basladi' || code === 'adres';
    if (!fatal && R.fails < (R.joined ? 5 : 2)) { schedule(500); return; }
    var msg = code === 'ulasilamadi' && R.joined ? 'Yarışı kuran kişi yarışı kapattı ya da bağlantı koptu.' : ERR[code] || 'Ağ yardımcısıyla bağlantı kesildi. Programı kapatıp masaüstündeki kısayoldan yeniden açın.';
    R = null; clearTimeout(timer); K.close(); $('#net-over').classList.add('hidden'); home(); APP.alert(msg);
  }
  function leave() {
    if (!R) return;
    var me = R; R = null; clearTimeout(timer);
    if (me.host) call('kapat').catch(function () {});
    else call('esitle', { ip: me.ip.replace(/\./g, '-'), id: me.id, key: me.key, d: '', bye: 1 }).catch(function () {});
    K.close(); $('#net-over').classList.add('hidden');
  }

  function onState() {
    var m = R.meta; if (!m) return;
    if (m.st === 'yaris' && m.rn !== R.rn && m.ids.indexOf(R.id) >= 0) startRace();
    if (R.host && m.st === 'yaris') referee();
    if (m.st !== 'yaris' && R.race && R.race.rn === m.rn && !R.race.shown) results();
    if (visible()) renderRoom();
  }

  // ------------------------------------------------------------------ yarışı kuranın görevi
  function begin() {
    var ids = Object.keys(R.players).slice(0, MAX), m = R.meta;
    if (ids.length < 2) return;
    m.text = K.streamText(m.n, m.len); m.rn++; m.at = Math.round(hostNow() + 5500); m.ids = ids; m.res = []; m.st = 'yaris';
    R.last = {}; ids.forEach(function (id) { R.last[id] = R.players[id]; });
    onState(); schedule(0);
  }
  function referee() {
    var m = R.meta, first = Infinity, waiting = 0, now = hostNow() - m.at;
    m.ids.forEach(function (id) {
      var p = R.players[id]; if (p && p.rn === m.rn) R.last[id] = p; // ayrılan oyuncunun son durumu saklanır
      var l = R.last[id], f = l.rn === m.rn ? l.f : 0;
      if (f) first = Math.min(first, f); else if (p) waiting++;
    });
    // Herkes bitirdi ya da ayrıldı; birinciden 60 sn sonra ya da çok uzun sürerse yarış kapanır
    if (now > 0 && (!waiting || now > first + 60000 || now > m.text.length * 2400)) {
      m.res = m.ids.map(function (id) { var l = R.last[id], ok = l.rn === m.rn; return { id: id, n: l.n, kb: l.kb, i: ok ? l.i : 0, e: ok ? l.e : 0, f: ok ? l.f : 0 }; }).sort(rank);
      m.st = 'sonuc';
    }
  }
  function rank(a, b) { return (a.f || Infinity) - (b.f || Infinity) || b.i - a.i || 0; }

  // ------------------------------------------------------------------ yarış ekranı
  function startRace() {
    var m = R.meta, st = new K.Stream(0, 0, m.text), len = m.text.length, shown = {}, G, names = {};
    R.rn = m.rn; R.my.rn = m.rn; R.my.i = R.my.e = R.my.f = 0;
    var race = R.race = { rn: m.rn, shown: false, len: len };
    m.ids.forEach(function (id) { shown[id] = 0; names[id] = (R.players[id] || R.my).n; });
    function info(id) { var p = id === R.id ? R.my : R.players[id]; return p && p.rn === m.rn ? p : null; }
    function place() { var a = m.ids.map(function (id) { var p = info(id) || { i: 0, f: 0 }; return { id: id, i: p.i, f: p.f }; }).sort(rank); return a.map(function (x) { return x.id; }).indexOf(R.id) + 1; }
    var last = performance.now(), lastCount = 9;
    $('#net-over').classList.add('hidden');
    G = K.start({
      stream: st, won: function () { return !!race.won; }, score: function () { return st.i * 2; },
      tick: function () {
        if (!R || R.race !== race) return;
        var t = performance.now(), dt = Math.min(0.2, (t - last) / 1000), el = hostNow() - m.at; last = t;
        if (G.state === 'count') {
          G.count = Math.min(5, -el / 1000);
          if (Math.ceil(G.count) < lastCount) { lastCount = Math.ceil(G.count); APP.SND.key(); }
          if (el >= 0) { G.state = 'run'; APP.SND.pop(); }
        }
        if (G.state === 'run') G.t = R.my.f ? R.my.f / 1000 : Math.max(0, el / 1000);
        m.ids.forEach(function (id) { var p = info(id), to = (p ? p.i : 0) / len; shown[id] += (to - shown[id]) * Math.min(1, dt * 7); });
      },
      key: function (ch) {
        if (!R || R.my.f) return;
        st.key(ch); R.my.i = st.i; R.my.e = G.errs;
        if (st.i >= len) { R.my.f = Math.max(1, Math.round(hostNow() - m.at)); APP.SND.done(true); schedule(0); }
      },
      hint: function () { return st.s[st.i]; }, typed: function () { return st.typed(); },
      info: function () { return R && G && G.state !== 'count' ? place() + '. sıradasınız' : 'Hazır olun'; },
      draw: function () {
        var c = K.ctx(), n = m.ids.length, lh = (K.H - 146) / n, x0 = 210, x1 = K.W - 58;
        K.sky(); K.road(0);
        c.fillStyle = '#f2f2e0'; for (var l = 1; l < n; l++) for (var dx = 0; dx < K.W; dx += 60) c.fillRect(dx, 145 + lh * l, 30, 2);
        for (var y = 0; y < (K.H - 150) / 8; y++) for (var k = 0; k < 2; k++) { c.fillStyle = (y + k) % 2 ? '#111' : '#fff'; c.fillRect(x1 + 36 + k * 8, 146 + y * 8, 8, Math.min(8, K.H - 4 - 146 - y * 8)); }
        m.ids.forEach(function (id, i) {
          var p = info(id), me = R && id === R.id, y = 145 + lh * (i + 0.5);
          if (me) { c.fillStyle = 'rgba(255,255,255,.13)'; c.fillRect(0, 146 + lh * i, K.W, lh - 1); }
          var state = p && p.f ? '🏁 ' + sec(p.f) : R && !me && !R.players[id] ? 'ayrıldı' : '%' + Math.floor((p ? p.i : 0) / len * 100);
          K.car(x0 + (x1 - x0) * shown[id], y, COLORS[i], (me ? '► ' : '') + names[id].slice(0, 13), shown[id] * len * 2, state);
        });
        st.draw(44, 24);
        if (R && R.my.f) K.text('Bitirdiniz! ' + place() + '. sıradasınız. Diğerleri bekleniyor…', K.W / 2, 96, 16, document.body.classList.contains('dark') ? '#fff' : '#0b3fa8', 'center', true);
      }
    }, 'Ağda yarış • ' + K.levelName(m.n));
    race.G = G;
  }
  function sec(ms) { return (ms / 1000).toFixed(1).replace('.', ',') + ' sn'; }
  function results() {
    var m = R.meta, race = R.race, mine = -1; race.shown = true;
    m.res.forEach(function (r, i) { if (r.id === R.id) mine = i; });
    race.won = mine === 0 && m.res[0].f > 0; race.G.state = 'over';
    var fresh = K.finished(race.won);
    $('#net-over-title').textContent = race.won ? 'Yarışı kazandınız!' : m.res[0] && m.res[0].f ? m.res[0].n + ' kazandı' + (mine > 0 ? ', siz ' + (mine + 1) + '. oldunuz' : '') : 'Yarış bitti';
    $('#net-over-rows').innerHTML = '<table class="nres"><tr><th>Sıra</th><th>Oyuncu</th><th>Süre</th><th>Hız</th><th>Doğruluk</th><th>Klavye</th></tr>' + m.res.map(function (r, i) {
      return '<tr' + (i === mine ? ' class="me"' : '') + '><td>' + (i + 1) + '.</td><td>' + esc(r.n) + '</td><td>' + (r.f ? sec(r.f) : 'bitiremedi (%' + Math.floor(r.i / race.len * 100) + ')') + '</td><td>' + (r.f ? Math.round(race.len / r.f * 60000) + ' kar/dk' : '—') + '</td><td>%' + (r.i + r.e ? Math.round(r.i / (r.i + r.e) * 100) : 0) + '</td><td>' + esc(r.kb) + '</td></tr>';
    }).join('') + '</table>' + (fresh.length ? '<div class="go-badges">Yeni rozet: <b>' + fresh.map(esc).join(', ') + '</b></div>' : '');
    $('#net-over').classList.remove('hidden');
    if (race.won) APP.celebrate('Birinci oldunuz!'); else APP.SND.done(true);
  }
  function toRoom() {
    if (!R || !R.race || !R.race.shown) return;
    R.race = null; K.close(); $('#net-over').classList.add('hidden');
    if (R.host) { R.meta.st = 'oda'; schedule(0); }
    K.view('net-lobby'); shownKey = ''; renderRoom();
  }

  // ------------------------------------------------------------------ ekranlar
  var shownKey = '';
  function open() {
    if (R) leave();
    APP.audio(); home();
  }
  function home() {
    K.view('net-lobby'); $('#net-user').textContent = APP.user().name; shownKey = '';
    var body = $('#net-body'), g = K.gdata().net; body.className = 'wide'; body.innerHTML = '<div class="np"><p>Ağ yardımcısı aranıyor…</p></div>';
    // Program yeni açıldıysa yardımcının başlaması birkaç saniye sürebilir
    var left = tok ? 6 : 0;
    (function find() { return hello().catch(function (e) { if (!left-- || R || !visible()) throw e; return new Promise(function (r) { setTimeout(r, 1000); }).then(find); }); })().then(function () {
      if (R || !visible()) return;
      body.className = '';
      body.innerHTML = '<div class="np"><h4>Yarış kur</h4><p>Bir kişi yarışı kurar, diğerleri kendi bilgisayarlarından katılır. En az 2, en çok 4 kişi yarışır.</p>' +
        '<p>İlk seferde Windows izin sorabilir: <b>Evet</b> deyin. Bu izin yalnızca bu programın yarış kapısını, yalnızca kendi ağınızdaki bilgisayarlara açar.</p>' +
        '<button class="txtbtn big go" id="net-host">Yarış kur</button><p><small>' + (g.races ? 'Şimdiye kadar ' + g.races + ' ağ yarışına katıldınız, ' + g.wins + ' kez birinci oldunuz.' : 'Diğer bilgisayarlarda da 10 Parmak 1.4 kurulu ve açık olmalı.') + '</small></p></div>' +
        '<div class="np"><h4>Yarışa katıl</h4><p id="net-scan"></p><div id="net-rooms"></div><button class="txtbtn" id="net-rescan" style="align-self:flex-start">Yeniden ara</button>' +
        '<p style="margin-top:auto"><small>Listede çıkmazsa yarışı kuranın ekranında yazan adresi girin:</small></p><div class="nrow"><input type="text" id="net-ip" maxlength="15" placeholder="192.168.1.34" aria-label="Yarış adresi"><button class="txtbtn" id="net-join">Katıl</button></div></div>';
      $('#net-host').addEventListener('click', host); $('#net-rescan').addEventListener('click', search);
      $('#net-join').addEventListener('click', function () { join($('#net-ip').value.trim()); });
      $('#net-ip').addEventListener('keydown', function (e) { if (e.key === 'Enter') join(e.target.value.trim()); });
      search();
    }, function () {
      if (R || !visible()) return;
      body.innerHTML = '<div class="np"><h4>Ağda yarış şu an açılamıyor</h4><p>Bu bölüm, programla birlikte çalışan küçük bir ağ yardımcısına ihtiyaç duyar ve yardımcı yanıt vermedi.</p><p>Programı kapatın ve masaüstündeki <b>10 Parmak</b> kısayolundan yeniden açın. Sayfayı doğrudan tarayıcıda açtıysanız bu bölüm çalışmaz.</p><button class="txtbtn big" id="net-retry">Yeniden dene</button></div>';
      $('#net-retry').addEventListener('click', home);
    });
  }
  var searchNo = 0;
  function search() {
    var no = ++searchNo, tries = 0; $('#net-scan').textContent = 'Ağdaki yarışlar aranıyor…'; $('#net-rooms').innerHTML = '';
    call('ara').then(function poll() {
      return new Promise(function (r) { setTimeout(r, 400); }).then(function () { return call('bulunan'); }).then(function (o) {
        if (no !== searchNo || R || !visible() || !$('#net-rooms')) return;
        var list = (o.r || []).map(function (l) { var m = /^(\d+\.\d+\.\d+\.\d+)\.([\w-]+)\.(\d)\.(\d)$/.exec(l); return m && { ip: m[1], n: String(unb64(m[2]) || 'Yarış').slice(0, 20), c: +m[3], busy: m[4] === '1' }; }).filter(Boolean);
        $('#net-rooms').innerHTML = list.map(function (x) { var full = x.busy || x.c >= MAX; return '<button class="nroom" data-ip="' + x.ip + '"' + (full ? ' disabled' : '') + '><b>' + esc(x.n) + '</b><span>' + (x.busy ? 'yarış sürüyor' : x.c + ' / 4 oyuncu') + '</span></button>'; }).join('');
        $$('#net-rooms .nroom').forEach(function (b) { b.addEventListener('click', function () { join(b.getAttribute('data-ip')); }); });
        var done = o.bitti && o.bitti[0] === '1';
        $('#net-scan').textContent = done ? (list.length ? 'Katılmak istediğiniz yarışı seçin:' : 'Açık yarış bulunamadı. Biri yarış kurunca burada görünür.') : 'Ağdaki yarışlar aranıyor…';
        if (!done && ++tries < 40) return poll();
        setTimeout(function () { if (no === searchNo && !R && visible() && $('#net-rooms')) search2(no); }, 12000);
      });
    }).catch(function () { if (no === searchNo && $('#net-scan')) $('#net-scan').textContent = 'Arama yapılamadı. “Yeniden ara” düğmesine basın.'; });
  }
  function search2(no) { if (no === searchNo && document.activeElement !== $('#net-ip')) search(); }
  function join(ip) {
    if (!/^\d{1,3}(\.\d{1,3}){3}$/.test(ip)) { APP.toast(ERR.adres, 3000); return; }
    searchNo++; enter(false, ip); waiting('Yarışa bağlanılıyor…');
  }
  function waiting(s) { $('#net-body').className = 'wide'; $('#net-body').innerHTML = '<div class="np"><p>' + s + '</p></div>'; shownKey = ''; }
  function host() {
    searchNo++; waiting('Yarış kuruluyor… Windows izin sorarsa <b>Evet</b> deyin.');
    call('kur', { ad: b64(APP.user().name.slice(0, 20)) }, 180000).then(function (o) {
      if (!visible()) { call('kapat').catch(function () {}); return; }
      if (o.err) { home(); APP.alert(ERR[o.err[0]] || 'Yarış kurulamadı.'); return; }
      enter(true, null); R.ips = o.ip || [];
    }).catch(function () { home(); APP.alert('Yarış kurulamadı. Programı kapatıp yeniden açın.'); });
  }
  function renderRoom() {
    var m = R.meta; if (!m) return;
    var ids = Object.keys(R.players), key = JSON.stringify([ids.map(function (i) { return R.players[i].n + R.players[i].kb; }), m.st, m.n, m.len, R.host]);
    if (key === shownKey) return; shownKey = key;
    var seats = ''; for (var i = 0; i < MAX; i++) {
      var p = R.players[ids[i]];
      seats += p ? '<div class="nseat"><i style="background:' + COLORS[i][1] + '"></i><b>' + esc(p.n) + '</b>' + (ids[i] === R.id ? ' (siz)' : '') + '<small>' + esc(p.kb) + ' klavye</small></div>' : '<div class="nseat empty"><i></i>Boş yer</div>';
    }
    var busy = m.st !== 'oda', lens = Object.keys(LENS);
    var right = R.host ?
      '<h4>Yarış ayarları</h4><div class="nrow">Düzey: ' + Object.keys(APP.LEVELS).map(function (k) { return '<button class="txtbtn' + (APP.levelOf(m.n) === k ? ' on' : '') + '" data-lv="' + k + '">' + { acemi: 'Acemi', orta: 'Orta', ileri: 'İleri' }[k] + '</button>'; }).join('') +
      ' Seviye: <input type="number" id="net-lv" min="1" max="99" value="' + m.n + '"></div>' +
      '<div class="nrow">Metin: ' + lens.map(function (l) { return '<button class="txtbtn' + (+l === m.len ? ' on' : '') + '" data-len="' + l + '">' + LENS[l] + ' (' + l + ' harf)</button>'; }).join('') + '</div>' +
      '<button class="txtbtn big go" id="net-go"' + (ids.length < 2 ? ' disabled' : '') + '>Yarışı başlat</button><p>' + (ids.length < 2 ? 'Başlamak için en az bir kişi daha katılmalı.' : ids.length + ' kişi hazır.') + '</p>' +
      (R.ips && R.ips.length ? '<p style="margin-top:auto"><small>Arkadaşınız listede bu yarışı göremezse şu adresi yazsın:</small><br><span class="naddr">' + esc(R.ips[0]) + '</span>' + (R.ips.length > 1 ? ' <small>ya da ' + R.ips.slice(1, 3).map(esc).join(', ') + '</small>' : '') + '</p>' : '') :
      '<h4>Yarış ayarları</h4><p>' + K.levelName(m.n) + '<br>Metin: ' + LENS[m.len] + ' (' + m.len + ' harf)</p><p>' + (busy ? 'Yarış sürüyor, bitince yeni yarışa katılırsınız.' : 'Yarışı kuran kişinin başlatması bekleniyor…') + '</p>';
    $('#net-body').className = '';
    $('#net-body').innerHTML = '<div class="np"><h4>Yarışçılar (' + ids.length + ' / 4)</h4>' + seats + '<button class="txtbtn" id="net-leave" style="align-self:flex-start;margin-top:auto">' + (R.host ? 'Yarışı kapat' : 'Yarıştan ayrıl') + '</button></div><div class="np">' + right + '</div>';
    $('#net-leave').addEventListener('click', function () { leave(); home(); });
    if (!R.host) return;
    $('#net-go').addEventListener('click', begin);
    $$('#net-body [data-lv]').forEach(function (b) { b.addEventListener('click', function () { m.n = APP.LEVELS[b.getAttribute('data-lv')].from; renderRoom(); }); });
    $$('#net-body [data-len]').forEach(function (b) { b.addEventListener('click', function () { m.len = +b.getAttribute('data-len'); renderRoom(); }); });
    $('#net-lv').addEventListener('change', function (e) { m.n = Math.min(99, Math.max(1, Math.round(+e.target.value) || 1)); shownKey = ''; renderRoom(); });
  }

  APP.NET = {
    toRoom: toRoom,
    esc: function () {
      if (R && R.race && R.race.shown) { toRoom(); return; }
      APP.confirm('Yarış sürüyor. Ayrılmak istiyor musunuz?').then(function (ok) { if (ok) { leave(); home(); } else $('#game-input').focus({ preventScroll: true }); });
    },
    // Geri düğmesi ve Esc: ağ ekranlarındaysa burada karşılanır
    back: function () {
      if (R && R.race) { APP.NET.esc(); return true; }
      if (R) { leave(); home(); return true; }
      if (visible()) searchNo++;
      return false;
    }
  };
  document.addEventListener('DOMContentLoaded', function () {
    $('#net-open').addEventListener('click', open);
    $('#net-again').addEventListener('click', toRoom);
    $('#net-quit').addEventListener('click', function () { leave(); home(); });
  });
  window.addEventListener('pagehide', function () { if (R) leave(); });
})();
