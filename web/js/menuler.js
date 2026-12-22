// 10 Parmak — menüler, pencereler, kullanıcılar, istatistik, öğretmen modu, yedekleme
(function () {
  'use strict';
  var APP = window.APP, $ = APP.$, $$ = APP.$$, esc = APP.esc, num = APP.num;

  // ------------------------------------------------------------------ SHA-256 (şifreler için)
  function sha256(ascii) {
    function rr(v, a) { return (v >>> a) | (v << (32 - a)); }
    var mp = Math.pow, maxWord = mp(2, 32), result = '', words = [], i, j;
    var bytes = unescape(encodeURIComponent(ascii)); var len = bytes.length * 8;
    var hash = [], k = [], primeCounter = 0, isComposite = {};
    for (var c = 2; primeCounter < 64; c++) {
      if (!isComposite[c]) {
        for (i = 0; i < 313; i += c) isComposite[i] = c;
        hash[primeCounter] = (mp(c, .5) * maxWord) | 0; k[primeCounter++] = (mp(c, 1 / 3) * maxWord) | 0;
      }
    }
    hash = hash.slice(0, 8);
    bytes += '\x80';
    while (bytes.length % 64 - 56) bytes += '\x00';
    for (i = 0; i < bytes.length; i++) { j = bytes.charCodeAt(i); words[i >> 2] |= j << ((3 - i) % 4) * 8; }
    words[words.length] = ((len / maxWord) | 0); words[words.length] = (len);
    for (j = 0; j < words.length;) {
      var w = words.slice(j, j += 16), oldHash = hash;
      hash = hash.slice(0, 8);
      for (i = 0; i < 64; i++) {
        var w15 = w[i - 15], w2 = w[i - 2], a = hash[0], e = hash[4];
        var temp1 = hash[7] + (rr(e, 6) ^ rr(e, 11) ^ rr(e, 25)) + ((e & hash[5]) ^ ((~e) & hash[6])) + k[i] +
          (w[i] = (i < 16) ? w[i] : (w[i - 16] + (rr(w15, 7) ^ rr(w15, 18) ^ (w15 >>> 3)) + w[i - 7] + (rr(w2, 17) ^ rr(w2, 19) ^ (w2 >>> 10))) | 0);
        var temp2 = (rr(a, 2) ^ rr(a, 13) ^ rr(a, 22)) + ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
        hash = [(temp1 + temp2) | 0].concat(hash); hash[4] = (hash[4] + temp1) | 0; hash.length = 8;
      }
      for (i = 0; i < 8; i++) hash[i] = (hash[i] + oldHash[i]) | 0;
    }
    for (i = 0; i < 8; i++) for (j = 3; j + 1; j--) { var b = (hash[i] >> (j * 8)) & 255; result += ((b < 16) ? 0 : '') + b.toString(16); }
    return result;
  }
  function pinHash(salt, pin) { return sha256('10parmak:' + salt + ':' + pin); }

  // ------------------------------------------------------------------ modal
  var modalState = null;
  APP.modalOpen = function () { return !!modalState; };
  var ICONS = { '✓': 'i-ok', '✗': 'i-cancel', '🖨': 'i-print', '↻': 'i-redo', '▶': 'i-right' };
  function modal(o) {
    var s = APP.session();
    if (s && s.state === 'running') APP.pause();
    var root = $('#modal-root');
    $('#modal-title').textContent = o.title || '';
    var body = $('#modal-body');
    if (typeof o.body === 'string') body.innerHTML = o.body; else { body.innerHTML = ''; if (o.body) body.appendChild(o.body); }
    var foot = $('#modal-foot'); foot.innerHTML = '';
    (o.buttons || [{ label: 'Tamam', cls: 'primary' }]).forEach(function (b) {
      var el = document.createElement('button');
      var ic = ICONS[b.label.charAt(0)] || ICONS[b.label.slice(0, 2)];
      if (ic) {
        el.className = 'rbtn';
        el.innerHTML = '<svg><use href="#' + ic + '"/></svg><span class="tip-l"></span>';
        el.querySelector('.tip-l').textContent = b.label.replace(/^\S+\s*/, '');
        el.setAttribute('aria-label', el.querySelector('.tip-l').textContent);
      } else { el.className = 'btn ' + (b.cls || ''); el.textContent = b.label; }
      el.addEventListener('click', function () {
        var r = b.onClick ? b.onClick() : undefined;
        if (r !== false) closeModal();
      });
      if (b.cls && b.cls.indexOf('primary') >= 0) el.setAttribute('data-primary', '1');
      foot.appendChild(el);
    });
    var md = $('.modal', root); md.className = 'modal' + (o.wide ? ' wide' : '') + (o.cls ? ' ' + o.cls : '');
    foot.classList.toggle('hidden', !foot.children.length);
    root.classList.remove('hidden');
    modalState = o;
    setTimeout(function () {
      var f = $('#modal-body input:not([type=checkbox]):not([type=radio]), #modal-body textarea, #modal-body select');
      if (f && o.focus !== false) f.focus(); else { var p = $('#modal-foot [data-primary]'); if (p) p.focus(); }
    }, 30);
    if (o.onOpen) o.onOpen(body);
    return body;
  }
  function closeModal(fromX) {
    if (!modalState) return;
    var o = modalState; modalState = null;
    $('#modal-root').classList.add('hidden');
    if (o.onClose) o.onClose(fromX);
    if ($('#screen-main').classList.contains('active')) APP.focusInput();
  }
  APP.modal = modal; APP.closeModal = closeModal;
  function alertBox(msg, icon, title) {
    return new Promise(function (res) {
      modal({ title: title || '', body: '<div class="dlg-msg"><div class="big-ico">' + (icon || 'ℹ️') + '</div><div>' + msg + '</div></div>', buttons: [{ label: '✓ Tamam', cls: 'primary', onClick: function () { res(); } }], onClose: function (x) { if (x) res(); } });
    });
  }
  function confirmBox(msg, icon, title, okLabel) {
    return new Promise(function (res) {
      var done = false;
      modal({
        title: title || '', body: '<div class="dlg-msg"><div class="big-ico">' + (icon || '⚠️') + '</div><div>' + msg + '</div></div>',
        buttons: [{ label: '✗ Vazgeç', onClick: function () { done = true; res(false); } }, { label: okLabel || '✓ Tamam', cls: 'primary', onClick: function () { done = true; res(true); } }],
        onClose: function () { if (!done) res(false); }
      });
    });
  }
  function pinBox(title, msg, check) {
    return new Promise(function (res) {
      var done = false;
      modal({
        title: title, body: '<p>' + msg + '</p><div class="form-row"><input type="password" id="pin-in" inputmode="numeric" maxlength="12" autocomplete="off"></div><div class="err" id="pin-err"></div>',
        buttons: [{ label: '✗ Vazgeç', onClick: function () { done = true; res(false); } },
          { label: '✓ Tamam', cls: 'primary', onClick: function () { var v = $('#pin-in').value; if (check(v)) { done = true; res(true); return; } $('#pin-err').textContent = 'Şifre yanlış.'; $('#pin-in').select(); return false; } }],
        onClose: function () { if (!done) res(false); }
      });
    });
  }
  APP.alert = alertBox; APP.confirm = confirmBox;

  document.addEventListener('keydown', function (e) {
    if (!modalState) return;
    if (e.key === 'Escape') { e.preventDefault(); closeModal(true); }
    else if (e.key === 'Enter' && !(e.target && e.target.tagName === 'TEXTAREA')) {
      if (e.target && e.target.tagName === 'BUTTON') return;
      var p = $('#modal-foot [data-primary]'); if (p) { e.preventDefault(); p.click(); }
    }
  });

  // ------------------------------------------------------------------ dosya indirme / okuma
  function download(name, content, mime) {
    var blob = new Blob([content], { type: mime || 'application/octet-stream' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  function pickFiles(multiple) {
    return new Promise(function (res) {
      var fi = $('#file-input'); fi.value = ''; fi.multiple = !!multiple;
      fi.onchange = function () {
        var files = Array.prototype.slice.call(fi.files || []);
        Promise.all(files.map(function (f) { return f.text().then(function (t) { return { name: f.name, text: t }; }); })).then(res);
      };
      fi.click();
    });
  }
  function dateTag() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function safeName(s) { return String(s).replace(/[^\wçğıöşüÇĞİÖŞÜ-]+/g, '_'); }

  // ------------------------------------------------------------------ kullanıcılar
  var deleting = false;
  function renderUsers() {
    var db = APP.db(), list = $('#user-list');
    if (!db.users.length) {
      list.innerHTML = '<p class="hint">Henüz kullanıcı yok. Eklemek için yeşil + düğmesine basın ya da <button class="link" id="first-user">buraya tıklayın</button>.</p>';
      $('#first-user').addEventListener('click', addUserDialog);
    } else {
      list.innerHTML = db.users.map(function (u) {
        var passed = Object.keys(u.progress).filter(function (k) { return u.progress[k].passed; }).length;
        return '<button class="user-btn' + (deleting ? ' deleting' : '') + '" data-id="' + esc(u.id) + '"><span>' + (u.pin ? '🔒 ' : '') + esc(u.name) +
          '</span><small>' + (u.layout === 'f' ? 'F' : 'Q') + ' klavye • ' + passed + ' ders geçildi' + (u.lastActive ? ' • ' + APP.fmtDate(u.lastActive) : '') + '</small></button>';
      }).join('');
      $$('.user-btn', list).forEach(function (b) { b.addEventListener('click', function () { userClicked(b.getAttribute('data-id')); }); });
    }
    $('#user-del-hint').classList.toggle('hidden', !deleting);
    $('#users-title').textContent = deleting ? 'Silinecek kullanıcıyı seçin' : 'Başlamak için kullanıcı adınıza tıklayın';
  }
  function findUser(id) { return APP.db().users.filter(function (u) { return u.id === id; })[0]; }
  function checkUserPin(u, v) {
    var db = APP.db();
    if (u.pin && pinHash(u.id, v) === u.pin) return true;
    if (db.settings.teacherPin && pinHash('ogretmen', v) === db.settings.teacherPin) return true;
    return false;
  }
  function userClicked(id) {
    var u = findUser(id); if (!u) return;
    if (deleting) { deleteUser(u); return; }
    var go = function () { APP.db().activeUserId = u.id; u.lastActive = u.lastActive || Date.now(); APP.save(); APP.enterMain(); };
    if (u.pin) pinBox('Giriş: ' + u.name, '<b>' + esc(u.name) + '</b> kullanıcısının şifresini girin.', function (v) { return checkUserPin(u, v); }).then(function (ok) { if (ok) go(); });
    else go();
  }
  function deleteUser(u) {
    var doDel = function () {
      confirmBox('<b style="color:#c00">Dikkat!</b> <b>' + esc(u.name) + '</b> kullanıcısı ve bu kullanıcıya ait tüm tercihler ve istatistik bilgileri silinecek. Bu işlem geri alınamaz.<br><br>İsterseniz önce <b>Yedek</b> düğmesiyle yedek alın.', '⚠️', 'Kullanıcı sil', 'Sil').then(function (ok) {
        if (!ok) return;
        var db = APP.db();
        db.users = db.users.filter(function (x) { return x.id !== u.id; });
        if (db.activeUserId === u.id) db.activeUserId = null;
        APP.save(); deleting = false; renderUsers(); APP.toast(u.name + ' silindi.');
      });
    };
    if (u.pin || APP.db().settings.teacherPin) pinBox('Silme onayı', 'Silmek için <b>' + esc(u.name) + '</b> kullanıcısının ya da öğretmenin şifresini girin.', function (v) { return checkUserPin(u, v); }).then(function (ok) { if (ok) doDel(); });
    else doDel();
  }
  var NAME_RE = /^[A-Za-z0-9çğıöşüÇĞİÖŞÜ _.\-']{1,30}$/;
  function addUserDialog() {
    modal({
      title: 'Yeni kullanıcı ekle',
      body: '<div class="form-row"><label>İsminizi ve/veya numaranızı girin</label><input type="text" id="nu-name" maxlength="30"></div>' +
        '<div class="form-row"><label>Klavye türü</label><select id="nu-layout"><option value="q1">Q klavye (standart)</option><option value="q2">Q klavye (virgül üst sırada)</option><option value="q3">Q klavye (virgül alt sırada)</option><option value="f">F klavye</option></select></div>' +
        '<div class="form-row"><label>Şifre (isteğe bağlı, 4–12 rakam/harf)</label><input type="password" id="nu-pin" maxlength="12" autocomplete="new-password"></div>' +
        '<div class="err" id="nu-err"></div>',
      buttons: [{ label: '✗ Vazgeç' }, {
        label: '✓ Ekle', cls: 'primary', onClick: function () {
          var name = $('#nu-name').value.trim().replace(/\s+/g, ' '), pin = $('#nu-pin').value, db = APP.db();
          if (!name) { $('#nu-err').textContent = 'Lütfen bir isim girin.'; return false; }
          if (!NAME_RE.test(name)) { $('#nu-err').textContent = 'İsimde yalnızca harf, rakam, boşluk ve _ . - kullanılabilir (en çok 30 karakter).'; return false; }
          if (db.users.some(function (u) { return u.name.toLocaleLowerCase('tr') === name.toLocaleLowerCase('tr'); })) { $('#nu-err').textContent = 'Bu isimde bir kullanıcı zaten var.'; return false; }
          if (pin && (pin.length < 4)) { $('#nu-err').textContent = 'Şifre en az 4 karakter olmalı.'; return false; }
          var u = APP.defaultUser(name, null, $('#nu-layout').value);
          if (pin) u.pin = pinHash(u.id, pin);
          db.users.push(u); APP.save(); renderUsers(); APP.toast(name + ' eklendi.');
        }
      }]
    });
  }
  APP.renderUsers = renderUsers;

  // ------------------------------------------------------------------ ders aç (orijinal pencere düzeni)
  function startWarmup() {
    var u = APP.user(), list = window.EK_DERSLER || [];
    var sik = list.filter(function (d) { return d.id.indexOf('sik') === 0; });
    var sag = list.filter(function (d) { return d.id.indexOf('sag') === 0; });
    var fa = APP.fingerAnalysis ? APP.fingerAnalysis(u) : { weakKeys: [], confusedPairs: [] };
    var lines = [];
    // 1. Sık Türkçe kelimeler
    shuffled(sik).slice(0, 2).forEach(function (d) { lines = lines.concat(d.l.slice(0, 3)); });
    // 2. Zayıf parmak / karışan tuşlar
    var wk = fa.weakKeys.map(function (x) { return x.ch; }).slice(0, 4);
    var cp = (fa.confusedPairs || []).slice(0, 3).map(function (x) { return x.pair.replace('→', ''); });
    if (wk.length) lines.push(wk.map(function (c) { return c + c + c; }).join(' ') + ' ' + cp.join(' '));
    else if (cp.length) lines.push(cp.map(function (p) { return p + ' ' + p; }).join(' '));
    // 3. Sağlık metinleri
    shuffled(sag).slice(0, 2).forEach(function (d) { lines = lines.concat(d.l.slice(0, 4)); });
    if (!lines.length) lines = ['On parmak hızlı ısınma çalışması başlıyor.'];
    APP.loadExercise({
      mode: 'test', title: '🔥 Günlük 5 Dk Hızlı Isınma', limitSec: 300, lines: lines,
      refill: function () {
        var extra = [];
        shuffled(sik.concat(sag)).slice(0, 2).forEach(function (d) { extra = extra.concat(d.l); });
        return extra;
      }
    });
  }

  function addHealthTemplateDialog(onDone) {
    var body = '<div class="form-row"><label>Şablon Başlığı (ör. Dahiliye Poliklinik Notu)</label><input type="text" id="ht-title" maxlength="60"></div>' +
      '<div class="form-row"><label>Metin (veya .txt dosyası seçin)</label><textarea id="ht-text" placeholder="Muayene notu, reçete veya rapor şablonunu buraya yapıştırın..."></textarea></div>' +
      '<div class="form-row"><input type="file" id="ht-file" accept=".txt,text/plain"></div>' +
      '<div class="err" id="ht-err"></div>';
    modal({
      title: 'Sağlık Metni Şablonu Ekle', body: body,
      buttons: [{ label: '✗ Vazgeç' }, {
        label: '✓ Kaydet', cls: 'primary', onClick: function () {
          var t = ($('#ht-title').value || '').trim(), raw = ($('#ht-text').value || '').trim();
          if (!t) { $('#ht-err').textContent = 'Lütfen bir başlık girin.'; return false; }
          if (!raw) { $('#ht-err').textContent = 'Lütfen metin girin veya .txt dosyası seçin.'; return false; }
          var lines = wrapText(normalizeText(raw), 58);
          var u = APP.user();
          u.customTexts.unshift({ id: 'h' + Date.now().toString(36), title: t, cat: 'Sağlık Metinleri', lines: lines, added: Date.now() });
          APP.save(); APP.toast('Sağlık şablonu eklendi.');
          if (onDone) setTimeout(onDone, 0);
        }
      }],
      onOpen: function () {
        $('#ht-file').addEventListener('change', function (e) {
          var f = e.target.files && e.target.files[0]; if (!f) return;
          var r = new FileReader();
          r.onload = function () {
            $('#ht-text').value = String(r.result || '');
            if (!$('#ht-title').value.trim()) $('#ht-title').value = f.name.replace(/\.[^.]+$/, '');
          };
          r.readAsText(f, 'utf-8');
        });
      }
    });
  }

  function ekDerslerDialog() {
    var list = window.EK_DERSLER || [];
    if (!list.length) { alertBox('Ek ders bulunamadı.', 'ℹ️', 'Ek Dersler'); return; }
    var u = APP.user();
    var cats = [];
    list.forEach(function (d) { if (cats.indexOf(d.cat) < 0) cats.push(d.cat); });
    var curCat = cats[0];
    var body = document.createElement('div');
    body.innerHTML = '<div class="tabs" id="ek-tabs">' + cats.map(function (c) {
      return '<button class="tab" data-c="' + esc(c) + '">' + esc(c) + '</button>';
    }).join('') + '</div><div id="ek-list" class="scroll" style="max-height:310px"></div>';
    function drawCat() {
      $$('.tab', body).forEach(function (t) { t.classList.toggle('active', t.getAttribute('data-c') === curCat); });
      var items = list.filter(function (d) { return d.cat === curCat; });
      if (curCat === 'Sağlık Metinleri') {
        (u.customTexts || []).filter(function (ct) { return ct.cat === 'Sağlık Metinleri'; }).forEach(function (ct) {
          items.unshift({ id: ct.id, cat: ct.cat, t: '★ ' + ct.title, l: ct.lines, userAdded: true });
        });
      }
      var topBar = curCat === 'Sağlık Metinleri'
        ? '<p style="margin:0 0 6px"><button class="btn small primary" id="ek-add-health">+ Kendi Sağlık Şablonunu Ekle (.txt / Metin)</button></p>' : '';
      $('#ek-list', body).innerHTML = topBar + items.map(function (d) {
        var pr = u.progress['ek_' + d.id];
        var st = pr && pr.passed ? '✓ ' + pr.bestNet + ' net' : (pr ? pr.tries + ' deneme' : 'Yeni');
        var delBtn = d.userAdded ? '<button class="btn small danger" data-del="' + esc(d.id) + '">Sil</button>' : '';
        return '<div class="card" style="margin-bottom:6px;display:flex;justify-content:space-between;align-items:center;gap:8px">' +
          '<div style="min-width:0"><b>' + esc(d.t) + '</b><small style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(d.l[0] || '') + '</small></div>' +
          '<div style="display:flex;align-items:center;gap:6px;flex:none"><small>' + esc(st) + '</small>' + delBtn + '<button class="btn primary small" data-id="' + esc(d.id) + '">Aç</button></div></div>';
      }).join('');
      var addBtn = $('#ek-add-health', body);
      if (addBtn) addBtn.addEventListener('click', function () { closeModal(); addHealthTemplateDialog(function () { ekDerslerDialog(); }); });
      $$('button[data-del]', body).forEach(function (b) {
        b.addEventListener('click', function () {
          var id = b.getAttribute('data-del');
          u.customTexts = u.customTexts.filter(function (x) { return x.id !== id; });
          APP.save(); drawCat();
        });
      });
      $$('button[data-id]', body).forEach(function (b) {
        b.addEventListener('click', function () {
          var d = items.find(function (x) { return x.id === b.getAttribute('data-id'); });
          if (!d) return;
          closeModal();
          APP.loadExercise({ mode: 'custom', title: d.t, textId: 'ek_' + d.id, lines: d.l });
        });
      });
    }
    modal({
      title: 'Ek Dersler & Sağlık Metinleri (' + list.length + ' Ders)', wide: true, body: body,
      buttons: [{ label: '🔥 5 Dk Hızlı Isınma', cls: 'primary', onClick: function () { setTimeout(startWarmup, 0); } }, { label: '← Ana Dersler', onClick: function () { setTimeout(openLessonDialog, 0); } }, { label: 'Kapat' }],
      onOpen: function () {
        $$('.tab', body).forEach(function (t) { t.addEventListener('click', function () { curCat = t.getAttribute('data-c'); drawCat(); }); });
        drawCat();
      }
    });
  }

  function openLessonDialog() {
    var u = APP.user(), f = APP.fam(u.layout), s = APP.session();
    var sel = (s && s.mode === 'lesson' && s.fam === f) ? s.n : (u.last[f] || 1);
    var body = document.createElement('div');
    var lvRow = function (k, lbl) {
      var L = APP.LEVELS[k], o = '';
      for (var i = L.from; i <= L.to; i++) {
        var p = u.progress[f + i];
        o += '<option value="' + i + '">' + i + (p && p.passed ? ' ✓' : '') + (APP.isUnlocked(u, f, i) ? '' : ' 🔒') + '</option>';
      }
      return '<div class="lv">' + lbl + ' <select data-lv="' + k + '">' + o + '</select></div>';
    };
    body.innerHTML = '<div class="open-dlg">' +
      '<div class="open-levels">' + lvRow('acemi', 'Acemi düzeyi:') + lvRow('orta', 'Orta düzey:') + lvRow('ileri', 'İleri düzey:') + '</div>' +
      '<div class="open-num">Ders numarasını girin:<br><input type="number" id="ln-num" min="1" max="99">' +
      '<div class="open-arrows"><button class="rbtn" id="ln-prev"><svg><use href="#i-left"/></svg><span class="tip-l">Önceki</span></button><button class="rbtn" id="ln-next"><svg><use href="#i-right"/></svg><span class="tip-l">Sonraki</span></button></div>' +
      '<div class="open-ok"><button class="rbtn" id="ln-ok"><svg><use href="#i-ok"/></svg><span class="tip-l">Yükle</span></button><button class="rbtn" id="ln-cancel"><svg><use href="#i-cancel"/></svg><span class="tip-l">Vazgeç</span></button></div></div>' +
      '<div class="open-status" id="ln-status"></div>' +
      '<div class="lesson-preview" id="ln-prev-box"></div>' +
      '<div class="open-more"><button class="link" id="ln-custom">Serbest metin…</button><button class="link" id="ln-ek">📚 Ek Dersler & Sağlık</button><button class="link" id="ln-drill">🧠 Akıllı Parmak Analizi</button></div>' +
      '</div>';
    function select(n) {
      n = Math.max(1, Math.min(99, n | 0)); sel = n;
      var inp = $('#ln-num', body); if (+inp.value !== n) inp.value = n;
      var lv = APP.levelOf(n);
      $$('select[data-lv]', body).forEach(function (sl) {
        var on = sl.getAttribute('data-lv') === lv;
        sl.disabled = !on; if (on) sl.value = String(n);
      });
      var l = APP.lesson(f, n), p = u.progress[f + n], st = $('#ln-status', body);
      st.className = 'open-status';
      if (!APP.isUnlocked(u, f, n)) { st.classList.add('locked'); st.textContent = (l ? l.t : '') + ' — 🔒 kilitli: önce ' + (n - 1) + '. dersi geçin'; }
      else if (p && p.passed) { st.classList.add('passed'); st.textContent = (l ? l.t : '') + ' — ✓ geçildi, en iyi ' + p.bestNet + ' net'; }
      else st.textContent = (l ? l.t : '') + (p ? ' — ' + p.tries + ' deneme' : '') + ' — hedef: %' + APP.db().settings.passAcc + ', ' + APP.targetNet(n) + ' net';
      $('#ln-prev-box', body).textContent = l ? l.l.slice(0, 3).join('\n') : '';
    }
    function go() {
      if (!APP.isUnlocked(u, f, sel)) { APP.toast('Bu ders kilitli. Önce ' + (sel - 1) + '. dersi geçin.', 3000); return; }
      closeModal(); APP.loadLesson(sel, f);
    }
    modal({
      title: 'Yüklenecek dersi seçin', cls: 'at-open', body: body, focus: false, buttons: [],
      onOpen: function () {
        select(sel);
        $$('select[data-lv]', body).forEach(function (sl) { sl.addEventListener('change', function () { select(+sl.value); }); });
        $('#ln-num', body).addEventListener('input', function (e) { var v = parseInt(e.target.value, 10); if (v >= 1 && v <= 99) select(v); });
        $('#ln-num', body).addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); go(); } });
        $('#ln-prev', body).addEventListener('click', function () { select(sel - 1); });
        $('#ln-next', body).addEventListener('click', function () { select(sel + 1); });
        $('#ln-ok', body).addEventListener('click', go);
        $('#ln-cancel', body).addEventListener('click', function () { closeModal(); });
        $('#ln-custom', body).addEventListener('click', function () { closeModal(); customDialog(); });
        $('#ln-ek', body).addEventListener('click', function () { closeModal(); ekDerslerDialog(); });
        $('#ln-drill', body).addEventListener('click', function () { closeModal(); startDrill(); });
        setTimeout(function () { var i = $('#ln-num', body); i.focus(); i.select(); }, 40);
      }
    });
  }

  // ------------------------------------------------------------------ rapor
  APP.showReport = function (r) {
    var u = APP.user();
    var fa = (u && APP.fingerAnalysis) ? APP.fingerAnalysis(u) : { weakFingers: [], weakKeys: [], confusedPairs: [] };
    var errSorted = Object.keys(r.errKeys || {}).filter(function (k) { return k !== ' ' && k !== '\n'; })
      .sort(function (a, b) { return r.errKeys[b] - r.errKeys[a]; });
    var focusKeys = [];
    errSorted.forEach(function (k) { if (focusKeys.length < 6 && focusKeys.indexOf(k) < 0) focusKeys.push(k); });
    fa.weakKeys.forEach(function (x) { if (focusKeys.length < 6 && focusKeys.indexOf(x.ch) < 0) focusKeys.push(x.ch); });
    if (!focusKeys.length && u) weakKeys(u, 6).forEach(function (k) { if (focusKeys.indexOf(k) < 0) focusKeys.push(k); });

    var verdict;
    if (r.type === 'lesson') {
      if (r.passed) verdict = '<div class="verdict ok">✓ Tebrikler, dersi geçtiniz!' + (r.key && APP.lesson(r.key[0], +r.key.slice(1) + 1) ? ' Sonraki ders açıldı.' : '') + '</div>';
      else if (!r.complete) verdict = '<div class="verdict half">Ders yarıda bırakıldı. Geçmek için dersi sonuna kadar tamamlayın.</div>';
      else {
        var why = [];
        if (r.acc < APP.db().settings.passAcc) why.push('doğruluk %' + APP.db().settings.passAcc + '’in altında');
        if (r.net < r.target) why.push('net hız ' + r.target + '’in altında');
        verdict = '<div class="verdict no">Baraj geçilemedi (' + why.join(', ') + '). Tekrar deneyin.</div>';
      }
    } else verdict = '<div class="verdict ok">' + (r.type === 'test' ? 'Hız testi tamamlandı.' : 'Çalışma tamamlandı.') + '</div>';
    var topKeys = Object.keys(r.errKeys || {}).sort(function (a, b) { return r.errKeys[b] - r.errKeys[a]; }).slice(0, 8);
    var keyHtml = topKeys.length ? '<p style="margin:10px 0 4px">En çok hata yapılan tuşlar:</p><div class="chips">' + topKeys.map(function (k) { return '<span class="chip">' + esc(k === ' ' ? '␣ boşluk' : k === '\n' ? '↵ Enter' : k) + ' × ' + r.errKeys[k] + '</span>'; }).join('') + '</div>' : '';
    var nLesson = (r.type === 'lesson' && r.key) ? +r.key.slice(1) : 0;
    var isCheckpoint = (r.type === 'lesson' && r.passed && nLesson >= 3 && nLesson % 3 === 0);
    var aiHtml = '';
    if (isCheckpoint) {
      aiHtml = '<fieldset style="margin-top:8px;border-color:#10b981"><legend>🎯 3 Derslik Akıllı Pekiştirme (Ders ' + (nLesson - 2) + '–' + nLesson + ')</legend>' +
        '<p style="margin:3px 0">Tebrikler! 3 dersi tamamladınız. Son 3 derste öğrendiğiniz harfler' + (focusKeys.length ? (' ve zayıf tuşlarınız (<b>' + focusKeys.map(function (k) { return esc(k); }).join(' · ') + '</b>)') : '') + ' için özel pekiştirme dersi hazır.</p>' +
        '<p style="margin:3px 0;color:#445;font-size:11px">İsterseniz önce bu pekiştirme dersini yapabilir veya doğrudan sonraki derse geçebilirsiniz.</p></fieldset>';
    } else if (focusKeys.length) {
      var wfTxt = fa.weakFingers.length ? ' (Zayıf parmak: <b>' + fa.weakFingers.slice(0, 2).map(function (x) { return esc(x.name); }).join(', ') + '</b>)' : '';
      aiHtml = '<fieldset style="margin-top:8px"><legend>🧠 Yapay Zeka Zayıf Tuş Analizi</legend>' +
        '<p style="margin:3px 0">Odaklanılması önerilen tuşlar: <b>' + focusKeys.map(function (k) { return esc(k); }).join(' · ') + '</b>' + wfTxt + '</p>' +
        '<p style="margin:3px 0;color:#445;font-size:11px">İsterseniz sonraki derse geçebilir veya bu tuşlara özel yapay zeka destekli pekiştirme dersini başlatabilirsiniz.</p></fieldset>';
    }
    var row = function (lbl, val, max, txt) { return '<div class="report-row"><span>' + lbl + '</span><div class="meter"><div data-w="' + Math.min(100, num(val) / max * 100) + '"></div></div><span>' + txt + '</span></div>'; };
    var html = '<p class="report-title">' + esc(r.title) + '</p>' +
      row('Doğruluk oranı:', r.acc, 100, '%' + r.acc) + row('Brüt hız:', r.gross, 500, r.gross + '/500') + row('Net hız:', r.net, 500, r.net + '/500') +
      '<div class="report-index"><span>Başarı indeksi:</span><div class="index-box">' + r.index + '</div><small>Süre ' + APP.fmtTime(r.sec) + '<br>' + r.errors + ' hata / ' + r.keystrokes + ' vuruş</small></div>' +
      verdict + keyHtml + aiHtml;
    var btns = [{ label: '🖨 Yazdır', onClick: function () { window.print(); return false; } }, { label: '↻ Tekrar', onClick: function () { setTimeout(function () { APP.loadExercise(Object.assign({}, lastCfg())); }, 0); } }];
    if (isCheckpoint) {
      btns.push({ label: '🎯 3 Ders Pekiştirme', cls: 'primary', onClick: function () { setTimeout(function () { startThreeLessonReview(r.key[0], nLesson, focusKeys); }, 0); } });
    } else if (focusKeys.length) {
      btns.push({ label: '🧠 Zayıf tuşları geliştir', cls: (r.type === 'lesson' && r.passed) ? '' : 'primary', onClick: function () { setTimeout(function () { startDrill(focusKeys); }, 0); } });
    }
    if (r.type === 'lesson' && r.passed) {
      var nf = r.key[0], nn = +r.key.slice(1) + 1;
      if (nn <= 99) btns.push({ label: '▶ Sonraki derse geç', cls: isCheckpoint ? '' : 'primary', onClick: function () { setTimeout(function () { APP.loadLesson(nn, nf); }, 0); } });
      else btns.push({ label: '✓ Tamam', cls: 'primary' });
    } else if (!focusKeys.length) btns.push({ label: '✓ Tamam', cls: 'primary' });
    else btns.push({ label: 'Kapat' });
    modal({
      title: r.type === 'lesson' ? 'Ders sonu raporu' : 'Sonuç raporu', body: html, buttons: btns, focus: false,
      onOpen: function (b) { setTimeout(function () { $$('.meter > div', b).forEach(function (d) { d.style.width = d.getAttribute('data-w') + '%'; }); }, 50); }
    });
    function lastCfg() {
      var s = APP.session();
      return { mode: s.mode, title: s.title, fam: s.fam, n: s.n, textId: s.textId, lines: s.origLines || s.lines, limitSec: s.limitSec, refill: s.refill };
    }
  };

  // ------------------------------------------------------------------ hız testi
  function corpus(kind) {
    var out = [], D = window.DERSLER;
    function para(from, to) { for (var i = from; i <= to; i++) { var l = D['q' + i]; if (l) out.push(l.l); } }
    if (kind === 'tr' || kind === 'mix') para(59, 80);
    if (kind === 'en' || kind === 'mix') para(81, 99);
    if (kind === 'mine') APP.user().customTexts.forEach(function (t) { out.push(t.lines); });
    return out;
  }
  function shuffled(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function speedTestDialog() {
    var u = APP.user();
    var tests = u.results.filter(function (r) { return r.type === 'test'; });
    var best = tests.reduce(function (a, r) { return r.net > (a ? a.net : -1) ? r : a; }, null);
    modal({
      title: 'Hız testi',
      body: '<p>Süre bitene kadar ekrandaki metni yazın. Sonuçta brüt/net hız ve doğruluk gösterilir.</p>' +
        '<div class="form-row"><label>Süre</label><select id="st-dur"><option value="60">1 dakika</option><option value="180" selected>3 dakika</option><option value="300">5 dakika</option></select></div>' +
        '<div class="form-row"><label>Metin</label><select id="st-src"><option value="tr">Türkçe metinler</option><option value="en">İngilizce metinler</option><option value="mix">Karışık</option>' + (u.customTexts.length ? '<option value="mine">Kendi metinlerim</option>' : '') + '</select></div>' +
        (best ? '<p>En iyi sonucunuz: <b>' + best.net + ' net</b> kar/dk, %' + best.acc + ' doğruluk (' + APP.fmtDate(best.t) + ')</p>' : '') +
        '<p class="hint" style="font-size:.85em">Test sırasında Esc ile duraklatabilirsiniz; duraklatılan süre hesaba katılmaz.</p>',
      buttons: [{ label: '✗ Vazgeç' }, {
        label: '▶ Teste başla', cls: 'primary', onClick: function () {
          var dur = +$('#st-dur').value, src = $('#st-src').value;
          var paras = corpus(src);
          if (!paras.length) { APP.toast('Metin bulunamadı.'); return false; }
          var refill = function () { return [].concat.apply([], shuffled(paras)); };
          setTimeout(function () {
            APP.loadExercise({ mode: 'test', title: 'Hız testi (' + (dur / 60) + ' dk)', lines: refill(), limitSec: dur, refill: refill });
            APP.toast('Başlamak için Enter tuşuna basın.');
          }, 0);
        }
      }]
    });
  }

  // ------------------------------------------------------------------ serbest metin
  function normalizeText(t) {
    return t.replace(/\r/g, '').replace(/[\u2018\u2019\u201B\u2032]/g, "'").replace(/[\u201C\u201D\u201E\u2033]/g, '"')
      .replace(/[\u2013\u2014\u2212]/g, '-').replace(/\u2026/g, '...').replace(/\t/g, ' ').replace(/\u00A0/g, ' ');
  }
  function wrapText(t, width) {
    width = width || 60;
    var lines = [];
    normalizeText(t).split(/\n+/).forEach(function (p) {
      var words = p.trim().split(/\s+/).filter(Boolean), cur = '';
      words.forEach(function (w) {
        while (w.length > width) { if (cur) { lines.push(cur); cur = ''; } lines.push(w.slice(0, width)); w = w.slice(width); }
        if (!cur) cur = w; else if ((cur + ' ' + w).length <= width) cur += ' ' + w; else { lines.push(cur); cur = w; }
      });
      if (cur) lines.push(cur);
    });
    return lines;
  }
  APP.wrapText = wrapText; APP.weakKeys = weakKeys;
  function customDialog() {
    var u = APP.user();
    var listHtml = function () {
      if (!u.customTexts.length) return '<p class="hint">Kayıtlı metniniz yok.</p>';
      return '<table class="tbl"><tr><th>Başlık</th><th>Satır</th><th></th></tr>' + u.customTexts.map(function (t, i) {
        return '<tr><td>' + esc(t.title) + '</td><td>' + t.lines.length + '</td><td><button class="btn small primary" data-go="' + i + '">▶ Çalış</button> <button class="btn small danger" data-del="' + i + '">Sil</button></td></tr>';
      }).join('') + '</table>';
    };
    var body = document.createElement('div');
    body.innerHTML = '<fieldset><legend>Kayıtlı metinlerim</legend><div id="ct-list"></div></fieldset>' +
      '<fieldset><legend>Yeni metin</legend><div class="form-row"><label>Başlık</label><input type="text" id="ct-title" maxlength="60" placeholder="Örn. Ödev metni"></div>' +
      '<div class="form-row"><label>Metin (buraya yazabilir ya da yapıştırabilirsiniz)</label><textarea id="ct-text"></textarea></div><div class="err" id="ct-err"></div></fieldset>' +
      '<fieldset><legend>Zayıf tuş alıştırması</legend><p style="margin:4px 0">Hata oranınızın en yüksek olduğu tuşları içeren kelimelerden otomatik alıştırma hazırlar.</p><button class="btn" id="ct-drill">⚡ Zayıf tuşlarımla çalış</button></fieldset>';
    function bindList() {
      $('#ct-list', body).innerHTML = listHtml();
      $$('[data-go]', body).forEach(function (b) { b.addEventListener('click', function () { var t = u.customTexts[+b.getAttribute('data-go')]; closeModal(); APP.loadExercise({ mode: 'custom', title: t.title, textId: t.id, lines: t.lines }); }); });
      $$('[data-del]', body).forEach(function (b) { b.addEventListener('click', function () { u.customTexts.splice(+b.getAttribute('data-del'), 1); APP.save(); bindList(); }); });
    }
    modal({
      title: 'Serbest metin ile çalış', wide: true, body: body, focus: false,
      buttons: [{ label: '✗ Kapat' }, {
        label: '💾 Kaydet ve başla', cls: 'primary', onClick: function () {
          var text = $('#ct-text', body).value, title = $('#ct-title', body).value.trim() || ('Metin ' + (u.customTexts.length + 1));
          var lines = wrapText(text, 60);
          if (!lines.length) { $('#ct-err', body).textContent = 'Lütfen bir metin girin.'; return false; }
          if (lines.length > 300) lines = lines.slice(0, 300);
          var t = { id: 't' + Date.now().toString(36), title: title, lines: lines, created: Date.now() };
          u.customTexts.push(t); APP.save();
          setTimeout(function () { APP.loadExercise({ mode: 'custom', title: title, textId: t.id, lines: lines }); }, 0);
        }
      }],
      onOpen: function () { bindList(); $('#ct-drill', body).addEventListener('click', function () { closeModal(); startDrill(); }); }
    });
  }
  function weakKeys(u, n) {
    return Object.keys(u.keyStats).filter(function (k) { var s = u.keyStats[k]; return k !== '\n' && k !== ' ' && s.hit >= 5 && s.err > 0; })
      .sort(function (a, b) { var A = u.keyStats[a], B = u.keyStats[b]; return B.err / B.hit - A.err / A.hit; }).slice(0, n || 5);
  }
  function startThreeLessonReview(f, endN, priorityKeys) {
    var u = APP.user();
    var fa = APP.fingerAnalysis ? APP.fingerAnalysis(u) : { weakFingers: [], weakKeys: [], confusedPairs: [] };
    var known = {}, recentChars = {}, recentTokens = [];
    for (var i = 1; i <= endN; i++) {
      var ls = APP.lesson(f, i);
      if (!ls) continue;
      ls.l.forEach(function (line) {
        for (var j = 0; j < line.length; j++) {
          var ch = line[j];
          if (ch !== ' ') known[ch] = 1;
          if (i >= endN - 2 && ch !== ' ') recentChars[ch] = (recentChars[ch] || 0) + 1;
        }
        if (i >= endN - 2) {
          line.split(/\s+/).forEach(function (tok) { if (tok) recentTokens.push(tok); });
        }
      });
    }
    var weak = [];
    (priorityKeys || []).forEach(function (k) { if (k && k !== ' ' && k !== '\n' && weak.length < 5 && weak.indexOf(k) < 0) weak.push(k); });
    fa.weakKeys.forEach(function (x) { if (weak.length < 5 && weak.indexOf(x.ch) < 0) weak.push(x.ch); });
    var coreChars = Object.keys(recentChars).sort(function (a, b) { return recentChars[b] - recentChars[a]; }).slice(0, 6);
    var focus = weak.concat(coreChars).filter(function (v, idx, arr) { return arr.indexOf(v) === idx; }).slice(0, 6);
    var lines = [];
    // Aşama 1: Son 3 dersin ana harfleri + zayıf tuş kombinasyonları
    for (var r = 0; r < 3; r++) {
      var base = coreChars[(r * 2) % Math.max(1, coreChars.length)] || 'a';
      lines.push(focus.slice(0, 4).map(function (c) { return c + c + ' ' + base + c + base + c; }).join(' '));
    }
    // Aşama 2: Son 3 dersten gelen hece/kelime parçaları (zayıf tuş içerenler öncelikli)
    var tokScored = recentTokens.filter(function (v, idx, arr) { return arr.indexOf(v) === idx; }).map(function (tok) {
      var tl = tok.toLocaleLowerCase('tr'), sc = 1;
      weak.forEach(function (c, idx) { if (tl.indexOf(c.toLocaleLowerCase('tr')) >= 0) sc += (6 - idx); });
      return { t: tok, sc: sc };
    }).sort(function (a, b) { return b.sc - a.sc; }).slice(0, 48).map(function (x) { return x.t; });
    lines = lines.concat(wrapText(shuffled(tokScored).join(' '), 54).slice(0, 4));
    // Aşama 3: Yalnızca 1..endN aralığında öğrenilmiş harflerden oluşan kelimeler (zayıf tuş ağırlıklı)
    var words = {};
    Object.keys(window.DERSLER).forEach(function (k) {
      window.DERSLER[k].l.forEach(function (line) {
        line.split(/\s+/).forEach(function (w) {
          w = w.replace(/^[^\wçğıöşüÇĞİÖŞÜ]+|[^\wçğıöşüÇĞİÖŞÜ]+$/g, '');
          if (w.length < 2) return;
          for (var c = 0; c < w.length; c++) if (!known[w[c]]) return;
          words[w] = 1;
        });
      });
    });
    var wPool = Object.keys(words).map(function (w) {
      var wl = w.toLocaleLowerCase('tr'), sc = 1;
      weak.forEach(function (c, idx) { if (wl.indexOf(c.toLocaleLowerCase('tr')) >= 0) sc += (6 - idx); });
      return { w: w, sc: sc };
    }).sort(function (a, b) { return b.sc - a.sc; }).slice(0, 60).map(function (x) { return x.w; });
    if (wPool.length >= 6) lines = lines.concat(wrapText(shuffled(wPool).join(' '), 54).slice(0, 3));

    var wLabel = weak.length ? (' · Zayıf: ' + weak.join(' ')) : '';
    APP.loadExercise({ mode: 'drill', title: '🎯 ' + (endN - 2) + '–' + endN + '. Ders Pekiştirme' + wLabel, lines: lines });
  }

  function startDrill(priorityKeys) {
    var u = APP.user(), f = APP.fam(u.layout);
    var fa = APP.fingerAnalysis ? APP.fingerAnalysis(u) : { weakFingers: [], weakKeys: [], confusedPairs: [] };
    var weakF = fa.weakFingers.slice(0, 3);

    // Kullanıcının ulaştığı en yüksek derse kadar öğrendiği tuş havuzunu çıkar
    var maxN = u.last[f] || 1;
    Object.keys(u.progress || {}).forEach(function (k) {
      if (k[0] === f) maxN = Math.max(maxN, +k.slice(1) || 1);
    });
    var known = { ' ': 1 }, hasUpper = false;
    for (var ln = 1; ln <= maxN; ln++) {
      var lobj = APP.lesson(f, ln);
      if (!lobj) continue;
      lobj.l.forEach(function (line) {
        for (var j = 0; j < line.length; j++) {
          var ch = line[j];
          known[ch] = 1;
          if (ch !== ch.toLocaleLowerCase('tr')) hasUpper = true;
        }
      });
    }
    var onlyKnown = function (str) {
      for (var j = 0; j < str.length; j++) if (!known[str[j]]) return false;
      return true;
    };

    var weak = [];
    if (Array.isArray(priorityKeys)) {
      priorityKeys.forEach(function (k) {
        if (k && k !== ' ' && k !== '\n' && known[k] && weak.length < 6 && weak.indexOf(k) < 0) weak.push(k);
      });
    }
    fa.weakKeys.forEach(function (x) { if (known[x.ch] && weak.length < 6 && weak.indexOf(x.ch) < 0) weak.push(x.ch); });
    if (weak.length < 6) {
      weakKeys(u, 6).forEach(function (k) { if (known[k] && weak.length < 6 && weak.indexOf(k) < 0) weak.push(k); });
    }
    if (!weak.length) {
      // Henüz veri yoksa yalnızca öğrenilen tuşlarla tanı dersi başlat
      var kList = Object.keys(known).filter(function (c) { return c !== ' ' && c === c.toLocaleLowerCase('tr'); });
      var diag = [];
      for (var dIdx = 0; dIdx < 4; dIdx++) {
        var row = [];
        for (var w = 0; w < 6; w++) {
          var c1 = kList[(dIdx * 3 + w) % kList.length] || 'a';
          var c2 = kList[(dIdx * 3 + w + 1) % kList.length] || 'k';
          row.push(c1 + c2 + c1 + c2);
        }
        diag.push(row.join(' '));
      }
      APP.loadExercise({ mode: 'drill', title: '🧠 Akıllı Parmak Tanı Dersi (Öğrenilen Tuşlar)', lines: diag });
      APP.toast('Henüz yeterli hata/hız verisi olmadığı için öğrendiğiniz tuşlarla tanı dersi yüklendi.', 3500);
      return;
    }

    var words = {}, sentencePool = [];
    Object.keys(window.DERSLER).forEach(function (k) {
      var isSent = +k.slice(1) >= 50;
      window.DERSLER[k].l.forEach(function (line) {
        if (isSent && line.length >= 24 && line.length <= 72 && onlyKnown(line)) sentencePool.push(line);
        line.split(/\s+/).forEach(function (w) {
          w = w.replace(/^[^\wçğıöşüÇĞİÖŞÜ]+|[^\wçğıöşüÇĞİÖŞÜ]+$/g, '');
          if (w.length >= 2 && onlyKnown(w)) words[w] = 1;
        });
      });
    });
    if (window.EK_DERSLER) {
      window.EK_DERSLER.forEach(function (d) {
        d.l.forEach(function (line) {
          if (line.length >= 24 && line.length <= 72 && onlyKnown(line)) sentencePool.push(line);
          line.split(/\s+/).forEach(function (w) {
            w = w.replace(/^[^\wçğıöşüÇĞİÖŞÜ]+|[^\wçğıöşüÇĞİÖŞÜ]+$/g, '');
            if (w.length >= 2 && onlyKnown(w)) words[w] = 1;
          });
        });
      });
    }
    var anchorRaw = f === 'f' ? ['a', 'k', 'e', 'm', 'i', 'l'] : ['a', 's', 'd', 'f', 'j', 'k', 'l'];
    var anchor = anchorRaw.filter(function (c) { return known[c]; });
    if (!anchor.length) anchor = [weak[0]];
    var lines = [];
    // Aşama 1: Zayıf tuşlar + öğrenilmiş çapa tuşları ile kas hafızası
    for (var i = 0; i < 3; i++) {
      lines.push(weak.slice(0, 4).map(function (c, idx) {
        var anc = anchor[(idx + i) % anchor.length];
        return c + c + c + ' ' + anc + c + anc + c + ' ' + c + anc + c;
      }).join(' '));
    }
    // Aşama 2: Yalnızca öğrenilmiş karışan tuş çiftleri (büyük harf öğrenildiyse Shift dahil)
    var conf = (fa.confusedPairs || []).filter(function (x) {
      var a = x.pair.split('→'); return a[0] && a[1] && known[a[0]] && known[a[1]];
    }).slice(0, 4).map(function (x) { var a = x.pair.split('→'); return a[0] + a[1] + ' ' + a[1] + a[0]; });
    if (hasUpper) {
      lines.push(weak.map(function (c) { var uC = c.toLocaleUpperCase('tr'); return (known[uC] ? uC : c) + c + c; }).join(' ') + (conf.length ? ' ' + conf.join(' ') : ''));
    } else if (conf.length) {
      lines.push(conf.join(' ') + ' ' + weak.map(function (c) { return c + anchor[0] + c; }).join(' '));
    }
    // Aşama 3: Yalnızca öğrenilmiş harflerden oluşan Türkçe kelimeler
    var pool = Object.keys(words).map(function (w) {
      var wl = w.toLocaleLowerCase('tr'), sc = 0;
      weak.forEach(function (c, idx) {
        var cl = c.toLocaleLowerCase('tr'), pos = wl.indexOf(cl);
        while (pos >= 0) { sc += (7 - idx); pos = wl.indexOf(cl, pos + 1); }
      });
      return { w: w, sc: sc };
    }).filter(function (x) { return x.sc > 0; }).sort(function (a, b) { return b.sc - a.sc; }).slice(0, 140).map(function (x) { return x.w; });
    pool = shuffled(pool);
    lines = lines.concat(wrapText(pool.join(' '), 56).slice(0, 6));
    // Aşama 4: Yalnızca öğrenilmiş harflerden oluşan cümleler (varsa)
    var sentScored = sentencePool.map(function (s) {
      var sl = s.toLocaleLowerCase('tr'), sc = 0;
      weak.forEach(function (c, idx) {
        var cl = c.toLocaleLowerCase('tr'), pos = sl.indexOf(cl);
        while (pos >= 0) { sc += (7 - idx); pos = sl.indexOf(cl, pos + 1); }
      });
      return { s: s, sc: sc };
    }).filter(function (x) { return x.sc > 0; }).sort(function (a, b) { return b.sc - a.sc; }).slice(0, 24);
    var pickedSent = shuffled(sentScored).slice(0, 4).map(function (x) { return x.s; });
    lines = lines.concat(pickedSent);

    var fInfo = weakF.length ? (' [' + weakF.map(function (x) { return x.name; }).join(', ') + ']') : '';
    APP.loadExercise({ mode: 'drill', title: '🧠 YZ Zayıf Tuş Dersi (1–' + maxN + '. Ders)' + fInfo + ': ' + weak.join(' '), lines: lines });
  }

  // ------------------------------------------------------------------ istatistik
  function summary(u) {
    var R = u.results, totalSec = R.reduce(function (a, r) { return a + (r.sec || 0); }, 0);
    var lessons = R.filter(function (r) { return r.type === 'lesson'; });
    var bestL = lessons.filter(function (r) { return r.complete; }).reduce(function (a, r) { return Math.max(a, r.net); }, 0);
    var bestT = R.filter(function (r) { return r.type === 'test'; }).reduce(function (a, r) { return Math.max(a, r.net); }, 0);
    var last10 = R.slice(-10);
    var avgNet = last10.length ? Math.round(last10.reduce(function (a, r) { return a + r.net; }, 0) / last10.length) : 0;
    var avgAcc = last10.length ? Math.round(last10.reduce(function (a, r) { return a + r.acc; }, 0) / last10.length * 10) / 10 : 0;
    var pf = 0, pq = 0;
    Object.keys(u.progress).forEach(function (k) { if (u.progress[k].passed) { if (k[0] === 'f') pf++; else pq++; } });
    return { totalSec: totalSec, count: R.length, lessonCount: lessons.length, bestL: bestL, bestT: bestT, avgNet: avgNet, avgAcc: avgAcc, pf: pf, pq: pq, last: R.length ? R[R.length - 1].t : null };
  }
  APP.summary = summary;
  var TYPE_NAMES = { lesson: 'Ders', test: 'Hız testi', custom: 'Serbest metin', drill: 'Zayıf tuş' };
  function resultsCSV(users) {
    var rows = [['Kullanıcı', 'Tarih', 'Tür', 'Ders / Metin', 'Klavye', 'Süre (sn)', 'Vuruş', 'Hata', 'Brüt hız', 'Net hız', 'Doğruluk %', 'Başarı indeksi', 'Tamamlandı', 'Geçti']];
    users.forEach(function (u) {
      u.results.forEach(function (r) {
        rows.push([u.name, APP.fmtDate(r.t), TYPE_NAMES[r.type] || r.type, r.title, (r.layout || '').toUpperCase(), r.sec, r.keystrokes, r.errors, r.gross, r.net, String(r.acc).replace('.', ','), r.index, r.complete ? 'Evet' : 'Hayır', r.passed ? 'Evet' : (r.type === 'lesson' ? 'Hayır' : '-')]);
      });
    });
    return '\uFEFF' + rows.map(function (r) { return r.map(function (c) { c = String(c == null ? '' : c); return /[;"\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(';'); }).join('\r\n');
  }
  function drawChart(canvas, R) {
    var dpr = window.devicePixelRatio || 1, W = canvas.clientWidth, H = canvas.clientHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    var c = canvas.getContext('2d'); c.scale(dpr, dpr); c.clearRect(0, 0, W, H);
    var dark = document.body.classList.contains('dark');
    var fg = dark ? '#cfd6e2' : '#333', grid = dark ? 'rgba(255,255,255,.1)' : 'rgba(0,0,0,.1)';
    var L = 44, Rm = 40, T = 14, B = 28, w = W - L - Rm, h = H - T - B;
    var maxNet = Math.max(100, Math.ceil(R.reduce(function (a, r) { return Math.max(a, r.net); }, 0) / 50) * 50);
    c.font = '11px Segoe UI, sans-serif'; c.fillStyle = fg; c.strokeStyle = grid;
    for (var i = 0; i <= 5; i++) {
      var y = T + h - h * i / 5; c.beginPath(); c.moveTo(L, y); c.lineTo(L + w, y); c.stroke();
      c.textAlign = 'right'; c.fillText(Math.round(maxNet * i / 5), L - 6, y + 4);
      c.textAlign = 'left'; c.fillText('%' + (i * 20), L + w + 6, y + 4);
    }
    if (!R.length) { c.textAlign = 'center'; c.fillText('Henüz sonuç yok', L + w / 2, T + h / 2); return; }
    var xs = function (i) { return L + (R.length === 1 ? w / 2 : w * i / (R.length - 1)); };
    function line(get, max, color) {
      c.strokeStyle = color; c.lineWidth = 2; c.beginPath();
      R.forEach(function (r, i) { var y = T + h - h * Math.min(1, get(r) / max); if (i) c.lineTo(xs(i), y); else c.moveTo(xs(i), y); });
      c.stroke();
      c.fillStyle = color; R.forEach(function (r, i) { var y = T + h - h * Math.min(1, get(r) / max); c.beginPath(); c.arc(xs(i), y, 3, 0, 7); c.fill(); });
    }
    line(function (r) { return r.acc; }, 100, '#2e9b46');
    line(function (r) { return r.net; }, maxNet, '#2f6fd6');
    c.fillStyle = fg; c.textAlign = 'center';
    var step = Math.max(1, Math.ceil(R.length / 8));
    R.forEach(function (r, i) { if (i % step === 0 || i === R.length - 1) { var d = new Date(r.t); c.fillText(d.getDate() + '.' + (d.getMonth() + 1), xs(i), T + h + 18); } });
  }
  function statsDialog(u, readOnly) {
    u = u || APP.user();
    var s = summary(u), tab = 'ozet', sortKey = 't', sortDir = -1;
    var body = document.createElement('div');
    body.innerHTML = '<div class="tabs"><button class="tab active" data-t="ozet">Özet</button><button class="tab" data-t="grafik">Gelişim grafiği</button><button class="tab" data-t="gecmis">Geçmiş</button><button class="tab" data-t="hata">Hata ısı haritası</button></div><div id="st-c"></div>';
    function cards() {
      var f = APP.fam(u.layout), lv = Object.keys(APP.LEVELS).map(function (k) {
        var L = APP.LEVELS[k], p = 0; for (var i = L.from; i <= L.to; i++) if (u.progress[f + i] && u.progress[f + i].passed) p++;
        var tot = L.to - L.from + 1;
        return '<div class="report-row"><span>' + L.name + '</span><div class="meter"><div style="width:' + (p / tot * 100) + '%"></div></div><span>' + p + ' / ' + tot + '</span></div>';
      }).join('');
      return '<h3 style="margin:0 0 10px;font-weight:500">' + esc(u.name) + ' • ' + (u.layout === 'f' ? 'F' : 'Q') + ' klavye</h3><div class="stat-cards">' +
        '<div class="card"><small>Toplam çalışma</small><b>' + APP.fmtTime(s.totalSec) + '</b><small>' + s.count + ' çalışma</small></div>' +
        '<div class="card"><small>Geçilen dersler</small><b>' + (f === 'f' ? s.pf : s.pq) + ' / 99</b><small>F: ' + s.pf + ' • Q: ' + s.pq + '</small></div>' +
        '<div class="card"><small>En iyi ders hızı</small><b>' + s.bestL + '</b><small>net kar/dk</small></div>' +
        '<div class="card"><small>En iyi hız testi</small><b>' + s.bestT + '</b><small>net kar/dk</small></div>' +
        '<div class="card"><small>Son 10 ortalaması</small><b>' + s.avgNet + '</b><small>net • %' + s.avgAcc + ' doğruluk</small></div>' +
        '<div class="card"><small>Son çalışma</small><b style="font-size:1em">' + (s.last ? APP.fmtDate(s.last) : '—') + '</b></div></div>' +
        '<h4 style="margin:6px 0">Düzeylere göre ilerleme (' + (f === 'f' ? 'F' : 'Q') + ')</h4>' + lv;
    }
    function history() {
      var R = u.results.slice().sort(function (a, b) { var A = a[sortKey], B = b[sortKey]; return (A > B ? 1 : A < B ? -1 : 0) * sortDir; });
      var th = function (k, l) { return '<th data-k="' + k + '">' + l + (sortKey === k ? (sortDir > 0 ? ' ▲' : ' ▼') : '') + '</th>'; };
      return '<div class="scroll"><table class="tbl"><tr>' + th('t', 'Tarih') + th('type', 'Tür') + th('title', 'Ders / metin') + th('sec', 'Süre') + th('gross', 'Brüt') + th('net', 'Net') + th('acc', 'Doğruluk') + th('errors', 'Hata') + th('index', 'İndeks') + th('passed', 'Sonuç') + '</tr>' +
        (R.length ? R.map(function (r) {
          return '<tr><td>' + APP.fmtDate(r.t) + '</td><td>' + (TYPE_NAMES[r.type] || r.type) + '</td><td>' + esc(r.title) + '</td><td>' + APP.fmtTime(r.sec) + '</td><td>' + r.gross + '</td><td><b>' + r.net + '</b></td><td>%' + r.acc + '</td><td>' + r.errors + '</td><td>' + r.index + '</td><td>' +
            (r.type !== 'lesson' ? '—' : r.passed ? '✓ Geçti' : r.complete ? '✗ Kaldı' : 'Yarım') + '</td></tr>';
        }).join('') : '<tr><td colspan="10">Henüz sonuç yok.</td></tr>') + '</table></div>';
    }
    function heat() {
      var weak = weakKeys(u, 10);
      var fa = APP.fingerAnalysis ? APP.fingerAnalysis(u) : { fingers: [], weakFingers: [] };
      var fHtml = '';
      if (fa.fingers && fa.fingers.length) {
        var activeF = fa.fingers.filter(function (x) { return x.hit > 0 && x.id !== 'L1' && x.id !== 'R1'; });
        if (activeF.length) {
          fHtml = '<h4>Parmak Performans Analizi</h4><div class="chips">' + activeF.map(function (x) {
            var er = Math.round(x.errRate * 100);
            var cls = (er >= 8 || x.avgMs >= 320) ? ' style="border-color:#c22;background:rgba(255,220,220,.8)"' : '';
            return '<span class="chip"' + cls + '>' + esc(x.name) + ': %' + er + ' hata' + (x.avgMs ? ' · ' + x.avgMs + ' ms' : '') + '</span>';
          }).join('') + '</div>';
        }
      }
      var cpHtml = (fa.confusedPairs && fa.confusedPairs.length)
        ? '<h4>En çok karıştırılan tuş çiftleri</h4><div class="chips">' + fa.confusedPairs.map(function (x) { return '<span class="chip">' + esc(x.pair) + ' × ' + x.count + '</span>'; }).join('') + '</div>' : '';
      return '<p>Kırmızı tonu koyulaştıkça o tuştaki hata oranı yüksektir. Tuşun üzerine gelince oranı görürsünüz.</p><div class="keyboard" id="mini-kb"></div>' +
        fHtml + cpHtml +
        '<h4>En çok zorlanılan tuşlar</h4>' + (weak.length ? '<div class="chips">' + weak.map(function (k) { var st = u.keyStats[k]; return '<span class="chip">' + esc(k) + ' • %' + Math.round(st.err / st.hit * 100) + ' (' + st.err + '/' + st.hit + ')' + (st.msN ? ' · ' + Math.round(st.ms / st.msN) + 'ms' : '') + '</span>'; }).join('') + '</div>' : '<p class="hint">Henüz yeterli veri yok.</p>') +
        (readOnly ? '' : '<p class="no-print"><button class="btn" id="heat-main">Ana klavyede göster</button> <button class="btn primary" id="heat-drill">🧠 Zayıf Parmaklara Özel Ders Başlat</button></p>');
    }
    function draw() {
      var c = $('#st-c', body);
      $$('.tab', body).forEach(function (t) { t.classList.toggle('active', t.getAttribute('data-t') === tab); });
      if (tab === 'ozet') c.innerHTML = cards();
      else if (tab === 'grafik') {
        c.innerHTML = '<div class="legend"><span><i style="background:#2f6fd6"></i>Net hız (sol eksen)</span><span><i style="background:#2e9b46"></i>Doğruluk % (sağ eksen)</span><span>Son 40 çalışma</span></div><canvas class="chart" id="st-chart"></canvas>';
        drawChart($('#st-chart', body), u.results.slice(-40));
      } else if (tab === 'gecmis') {
        c.innerHTML = history();
        $$('th[data-k]', c).forEach(function (th) { th.addEventListener('click', function () { var k = th.getAttribute('data-k'); if (sortKey === k) sortDir = -sortDir; else { sortKey = k; sortDir = -1; } draw(); }); });
      } else {
        c.innerHTML = heat();
        var mk = $('#mini-kb', body); APP.renderKeyboard(mk, u.layout, { mini: true }); APP.paintHeat(mk, u, u.layout);
        var hm = $('#heat-main', body);
        if (hm) hm.addEventListener('click', function () { closeModal(); APP.paintHeat($('#keyboard'), u, u.layout); $('#heat-legend').classList.remove('hidden'); });
        var hd = $('#heat-drill', body);
        if (hd) hd.addEventListener('click', function () { closeModal(); startDrill(); });
      }
    }
    var btns = [
      { label: '⬇ Excel (CSV)', onClick: function () { download('10parmak_' + safeName(u.name) + '_' + dateTag() + '.csv', resultsCSV([u]), 'text/csv;charset=utf-8'); return false; } },
      { label: '🖨 Yazdır / PDF', onClick: function () { window.print(); return false; } }
    ];
    if (!readOnly) btns.unshift({ label: 'Sıfırla', cls: 'danger', onClick: function () {
      confirmBox('<b>' + esc(u.name) + '</b> için tüm sonuçlar, ders ilerlemesi ve tuş istatistikleri silinsin mi? Bu işlem geri alınamaz.', '⚠️', 'İstatistikleri sıfırla', 'Sıfırla').then(function (ok) {
        if (ok) { u.results = []; u.progress = {}; u.keyStats = {}; u.confusion = {}; APP.save(); APP.renderAll(); APP.toast('İstatistikler sıfırlandı.'); }
      });
    } });
    btns.push({ label: '✓ Kapat', cls: 'primary' });
    modal({
      title: 'İstatistikler', wide: true, body: body, buttons: btns, focus: false,
      onOpen: function () { $$('.tab', body).forEach(function (t) { t.addEventListener('click', function () { tab = t.getAttribute('data-t'); draw(); }); }); draw(); }
    });
  }

  // ------------------------------------------------------------------ tercihler
  var SYMBOLS = ['♦', '●', '▪', '☺', '☻', '▼', '♥', '×', '▒', '█'];
  function prefsDialog() {
    var u = APP.user(), p = u.prefs, db = APP.db(), st = db.settings;
    var sel = function (id, opts, v) { return '<select id="' + id + '">' + opts.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === v ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>'; };
    var chk = function (id, l, v) { return '<label class="check"><input type="checkbox" id="' + id + '"' + (v ? ' checked' : '') + '> ' + l + '</label>'; };
    var kbOpts = [['obsidian', 'Obsidyen (MX Keys S)'], ['silver', 'Gümüş'], ['navy', 'Gece Mavisi'], ['emerald', 'Zümrüt'], ['cream', 'Klasik Krem']];
    if (p.kbColor && /^#/.test(p.kbColor)) kbOpts.push([p.kbColor, 'Özel (' + p.kbColor + ')']);
    var body = '<div class="form-grid"><fieldset><legend>Görünüm</legend>' +
      '<div class="form-row"><label>Tema</label>' + sel('pf-theme', [['light', 'Açık (klasik mavi-gri)'], ['dark', 'Koyu']], p.theme) + '</div>' +
      '<div class="form-row"><label>Klavye rengi</label>' + sel('pf-kbc', kbOpts, p.kbColor || 'obsidian') + '</div>' +
      '<div class="form-row"><label>Yazı tipi</label>' + sel('pf-ff', [
        ['consolas', 'Consolas (Modern & Net)'],
        ['cascadia', 'Cascadia Mono (Yazılımcı)'],
        ['courier', 'Courier New (Klasik Daktilo)'],
        ['lucida', 'Lucida Console'],
        ['segoe', 'Segoe UI (Modern Düz)'],
        ['calibri', 'Calibri (Yumuşak & Akıcı)'],
        ['cambria', 'Cambria (Zarif Kitap)'],
        ['candara', 'Candara (Modern İnce)'],
        ['corbel', 'Corbel (Temiz & Ferah)'],
        ['georgia', 'Georgia (Sanatsal Serif)'],
        ['palatino', 'Palatino Linotype (Klasik)'],
        ['tahoma', 'Tahoma (Keskin Ekran)'],
        ['trebuchet', 'Trebuchet MS (Dinamik)'],
        ['verdana', 'Verdana (Geniş & Kolay Okunan)']
      ], p.fontFamily || 'consolas') + '</div>' +
      '<div class="form-row"><label>Yazı boyutu</label>' + sel('pf-fs', [['small', 'Küçük'], ['normal', 'Normal'], ['large', 'Büyük'], ['xlarge', 'Çok büyük']], p.fontSize) + '</div>' +
      chk('pf-hands', 'Elleri göster', p.hands) + chk('pf-kb', 'Klavyeyi göster', p.keyboard) + '</fieldset>' +
      '<fieldset><legend>Ses</legend>' + chk('pf-ks', 'Tuş sesi', p.keySound) + chk('pf-es', 'Hata sesi', p.errSound) + chk('pf-ds', 'Ders sonu sesi', p.doneSound) + chk('pf-ap', 'Başarıda alkış ve “Tebrikler!”', p.applause !== false) +
      '<div class="form-row"><label>Tuş sesi profili</label>' + sel('pf-sp', [['daktilo', 'Daktilo (klasik)'], ['mekanik', 'Mekanik klavye'], ['yumusak', 'Yumuşak']], p.soundProfile || 'daktilo') + '</div>' +
      '<div class="form-row"><label>Ses seviyesi: <span id="pf-volv">' + (p.volume == null ? 100 : p.volume) + '</span></label><input type="range" id="pf-vol" min="0" max="200" value="' + (p.volume == null ? 100 : p.volume) + '" style="width:100%"></div>' +
      '<p><button class="btn small" id="pf-test">🔊 Sesi dene</button></p></fieldset></div>' +
      '<fieldset><legend>Çalışma</legend>' + chk('pf-cd', 'Başlamadan önce 3-2-1 geri sayım', p.countdown) +
      '<p style="margin:6px 0">Hataları göstermek için şu sembolü kullan:</p><div class="sym-list">' + SYMBOLS.map(function (s) { return '<label>' + s + '<input type="radio" name="pf-sym" value="' + s + '"' + (s === p.symbol ? ' checked' : '') + '></label>'; }).join('') + '</div></fieldset>' +
      '<fieldset><legend>Şifrem</legend><p style="margin:4px 0">' + (u.pin ? 'Hesabınız şifreli 🔒' : 'Hesabınızda şifre yok.') + '</p><button class="btn small" id="pf-pin">' + (u.pin ? 'Şifreyi değiştir / kaldır' : 'Şifre koy') + '</button> <button class="btn small" id="pf-export">⬇ Verilerimi dışa aktar (öğretmene gönder)</button></fieldset>' +
      '<fieldset><legend>Program ayarları (tüm kullanıcılar)' + (st.teacherPin ? ' 🔒 öğretmen şifresi gerekir' : '') + '</legend>' +
      chk('pf-fsstart', 'Programı tam ekran olarak başlat', st.fullscreenStart) + chk('pf-lock', 'Ders kilidi (bir ders geçilmeden sonraki açılmaz)', st.lessonLock) +
      '<div class="form-grid"><div class="form-row"><label>Geçme barajı: doğruluk %</label><input type="number" id="pf-acc" min="50" max="100" value="' + st.passAcc + '"></div>' +
      '<div class="form-row"><label>Net hız barajı (Acemi / Orta / İleri)</label><div style="display:flex;gap:6px"><input type="number" id="pf-n1" min="10" max="500" value="' + st.passNet.acemi + '" style="width:33%"><input type="number" id="pf-n2" min="10" max="500" value="' + st.passNet.orta + '" style="width:33%"><input type="number" id="pf-n3" min="10" max="500" value="' + st.passNet.ileri + '" style="width:33%"></div></div></div></fieldset>';
    function applyAll() {
      p.theme = $('#pf-theme').value; p.kbColor = $('#pf-kbc').value; p.fontFamily = $('#pf-ff').value; p.fontSize = $('#pf-fs').value; p.hands = $('#pf-hands').checked; p.keyboard = $('#pf-kb').checked;
      p.keySound = $('#pf-ks').checked; p.errSound = $('#pf-es').checked; p.doneSound = $('#pf-ds').checked; p.applause = $('#pf-ap').checked; p.soundProfile = $('#pf-sp').value; p.volume = +$('#pf-vol').value; p.countdown = $('#pf-cd').checked;
      var sym = $('input[name=pf-sym]:checked'); if (sym) p.symbol = sym.value;
      var newSt = { fullscreenStart: $('#pf-fsstart').checked, lessonLock: $('#pf-lock').checked, passAcc: clamp(+$('#pf-acc').value, 50, 100, 90),
        passNet: { acemi: clamp(+$('#pf-n1').value, 10, 500, 60), orta: clamp(+$('#pf-n2').value, 10, 500, 100), ileri: clamp(+$('#pf-n3').value, 10, 500, 120) } };
      var changed = newSt.fullscreenStart !== st.fullscreenStart || newSt.lessonLock !== st.lessonLock || newSt.passAcc !== st.passAcc ||
        newSt.passNet.acemi !== st.passNet.acemi || newSt.passNet.orta !== st.passNet.orta || newSt.passNet.ileri !== st.passNet.ileri;
      var commit = function () { APP.save(); APP.applyPrefs(u); APP.renderAll(); APP.updateButtons(); APP.toast('Tercihler kaydedildi.'); };
      if (changed && st.teacherPin) {
        setTimeout(function () {
          pinBox('Öğretmen şifresi', 'Program ayarlarını değiştirmek için öğretmen şifresini girin.', function (v) { return pinHash('ogretmen', v) === st.teacherPin; }).then(function (ok) {
            if (ok) Object.assign(st, newSt); else APP.toast('Program ayarları değiştirilmedi.');
            commit();
          });
        }, 0);
      } else { if (changed) Object.assign(st, newSt); commit(); }
    }
    modal({
      title: 'Tercihler', wide: true, body: body, focus: false,
      buttons: [{ label: '✗ Vazgeç' }, { label: '✓ Kaydet', cls: 'primary', onClick: applyAll }],
      onOpen: function () {
        $('#pf-vol').addEventListener('input', function (e) { $('#pf-volv').textContent = e.target.value; });
        $('#pf-test').addEventListener('click', function () {
          var old = p.volume, ok = p.keySound, er = p.errSound, osp = p.soundProfile; p.volume = +$('#pf-vol').value; p.soundProfile = $('#pf-sp').value; p.keySound = true; p.errSound = true; APP.audio();
          APP.SND.key(); setTimeout(APP.SND.key, 130); setTimeout(APP.SND.key, 260); setTimeout(APP.SND.err, 520);
          setTimeout(function () { p.volume = old; p.keySound = ok; p.errSound = er; p.soundProfile = osp; }, 800);
        });
        $('#pf-pin').addEventListener('click', function () { closeModal(); pinChangeDialog(u); });
        $('#pf-export').addEventListener('click', function () { exportUser(u); });
      }
    });
  }
  function clamp(v, a, b, d) { v = Math.round(v); return isFinite(v) ? Math.max(a, Math.min(b, v)) : d; }
  function pinChangeDialog(u) {
    var go = function () {
      modal({
        title: 'Şifre', body: '<div class="form-row"><label>Yeni şifre (boş bırakırsanız şifre kaldırılır)</label><input type="password" id="np1" maxlength="12" autocomplete="new-password"></div><div class="form-row"><label>Yeni şifre (tekrar)</label><input type="password" id="np2" maxlength="12" autocomplete="new-password"></div><div class="err" id="np-err"></div>',
        buttons: [{ label: '✗ Vazgeç' }, { label: '✓ Kaydet', cls: 'primary', onClick: function () {
          var a = $('#np1').value, b = $('#np2').value;
          if (a !== b) { $('#np-err').textContent = 'Şifreler aynı değil.'; return false; }
          if (a && a.length < 4) { $('#np-err').textContent = 'Şifre en az 4 karakter olmalı.'; return false; }
          u.pin = a ? pinHash(u.id, a) : null; APP.save(); APP.toast(a ? 'Şifre kaydedildi.' : 'Şifre kaldırıldı.');
        } }]
      });
    };
    if (u.pin) pinBox('Mevcut şifre', 'Önce mevcut şifrenizi girin.', function (v) { return checkUserPin(u, v); }).then(function (ok) { if (ok) go(); });
    else go();
  }

  // ------------------------------------------------------------------ yardım
  function helpDialog() {
    var html = '<div class="scroll" style="max-height:65vh">' +
      '<h4>Başlarken</h4><p>Kullanıcı adınıza tıklayın, klavye türünüzü (F, Q1, Q2, Q3) klavyenin altından seçin. <b>▶ Başlat</b> düğmesine ya da <b>Enter</b> tuşuna basın. Örnek satırdaki metni yazın; satır bitince <b>Enter</b> ile sonraki satıra geçin.</p>' +
      '<h4>Parmak yerleşimi</h4><p>Basmanız gereken tuş klavyede <b style="color:#2e9b46">yeşil</b> yanar, hangi parmağı kullanacağınız ellerde gösterilir. Büyük harf ve sembollerde Shift ya da Alt Gr tuşu da yanar. Siyah dikey çizgiler sol ve sağ elin sınırıdır. Q klavyede işaret parmakları F ve J, F klavyede A ve K tuşlarındaki çıkıntılara konur.</p>' +
      '<h4>Renkler</h4><p>Örnek satırda doğru yazılan harfler yeşil, yanlışlar kırmızı zeminli görünür; sıradaki harf mavi çerçevelidir. ↵ işareti Enter’a basmanız gerektiğini gösterir.</p>' +
      '<h4>Seçenekler</h4><ul><li><b>Yazdığımı maskele:</b> yazdıklarınız * olarak görünür, ekrana bakmadan yazmayı öğretir.</li><li><b>Geri almayı yasakla:</b> Backspace çalışmaz.</li><li><b>Hataları engelle:</b> yanlış tuş yazılmaz, doğrusunu basana kadar beklenir.</li><li><b>Hataları göster:</b> yanlış harflerin yerinde Tercihler’de seçtiğiniz sembol görünür.</li></ul>' +
      '<h4>Hız ve puanlar</h4><ul><li><b>Brüt hız:</b> dakikada yazılan karakter (Enter dahil).</li><li><b>Net hız:</b> dakikada doğru yazılan karakter.</li><li><b>Doğruluk:</b> hatasız vuruşların tüm vuruşlara oranı.</li><li><b>Başarı indeksi (0–100):</b> doğruluk × (net hız ÷ hedef hız); hedefe ulaşınca doğruluk oranına eşit olur.</li><li>Gösterge, ilk 3 saniyeden sonra ortalama net hızı gösterir; 10 saniyeden sonra altında son 10 saniyenin anlık hızı yazar.</li></ul>' +
      '<h4>Ders geçme</h4><p>Bir dersi geçmek için dersi sonuna kadar yazıp doğruluk ve net hız barajını aşmalısınız (varsayılan %90 doğruluk; Acemi 60, Orta 100, İleri 120 net kar/dk). Ders kilidi açıksa bir ders geçilmeden sonrakine geçilemez. Baraj ve kilit Tercihler’den değiştirilebilir.</p>' +
      '<h4>Kısayollar</h4><ul><li><b>Enter:</b> başlat / sonraki satır</li><li><b>Esc:</b> duraklat / devam et (pencereden çıkınca otomatik duraklar)</li><li><b>Yapıştırma</b> yazma alanında kapalıdır.</li></ul>' +
      '<h4>Diğer bölümler</h4><ul><li><b>Hız testi:</b> 1, 3 veya 5 dakikalık süreli test.</li><li><b>Serbest metin:</b> kendi metninizi yazarak çalışın; zayıf tuşlarınıza özel alıştırma oluşturun.</li><li><b>İstatistikler:</b> özet, gelişim grafiği, geçmiş tablosu, hata ısı haritası; Excel (CSV) ve yazdırma.</li><li><b>Oyunlar:</b> beş mini oyun ve hepsinden oluşan Karışık oyun. Her oyunda 99 seviye vardır: acemi 1-58, orta 59-80, ileri 81-99. Seviye yükseldikçe oyun hızlanır, kelimeler uzar, yeni harfler gelir. Bir seviyeyi geçince sonraki açılır. Esc duraklatır, Backspace seçili kelimeyi bırakır.</li><li><b>Piyano:</b> seçtiğiniz şarkı her zaman kendi ritminde çalar. Hedef hızda yazdığınız sürece müzik kesilmez, yavaşlarsanız sizi bekler. Metin bulunduğunuz dersten gelir. “Nota tuşları” seçeneğinde klavye gerçek piyano gibi çalışır; “Serbest çal” ile dilediğinizi çalarsınız. “Kendi şarkını ekle” ile bilgisayarınızdaki bir MIDI dosyasını (.mid) listeye katarsınız; şarkı yalnızca bu bilgisayarda kalır ve yedeklere girmez.</li><li><b>Ağda yarış:</b> aynı ağdaki 2-4 bilgisayar aynı metni yazarak yarışır. Bir kişi “Yarış kur” der, diğerleri listeden katılır. İlk seferde Windows’un izin sorusuna Evet deyin.</li><li><b>Öğretmen:</b> kullanıcı ekranındaki 🎓 düğmesi; tüm öğrencilerin özetini gösterir, öğrenci dosyalarını içe aktarır.</li><li><b>Yedek:</b> tüm verileri dosyaya kaydedin ya da geri yükleyin. Veriler yalnızca bu bilgisayardaki tarayıcıda saklanır; düzenli yedek almanızı öneririz.</li></ul>' +
      '<h4>Hakkında</h4><p>10 Parmak, Türkçe F ve Q klavye için on parmak yazma çalışma programıdır. 198 ders içerir: 194 ders eski HotKey programının ders dosyalarından aktarılmış, eksik olan 4 ders (F 19, Q 46, Orta 75) yeniden yazılmıştır. İnternet bağlantısı gerektirmez.</p></div>';
    modal({ title: 'Yardım', wide: true, body: html, focus: false, buttons: [{ label: '✓ Tamam', cls: 'primary' }] });
  }

  // ------------------------------------------------------------------ yedekleme
  function exportAll() {
    download('10parmak_yedek_' + dateTag() + '.json', JSON.stringify({ app: '10parmak', kind: 'full', version: 1, exported: Date.now(), data: APP.db() }, null, 1), 'application/json');
  }
  function exportUser(u) {
    var copy = JSON.parse(JSON.stringify(u));
    download('10parmak_' + safeName(u.name) + '_' + dateTag() + '.json', JSON.stringify({ app: '10parmak', kind: 'user', version: 1, exported: Date.now(), data: copy }, null, 1), 'application/json');
  }
  function mergeUser(target, src) {
    var seen = {}; target.results.forEach(function (r) { seen[r.t + '|' + r.title] = 1; });
    src.results.forEach(function (r) { if (!seen[r.t + '|' + r.title]) target.results.push(r); });
    target.results.sort(function (a, b) { return a.t - b.t; });
    Object.keys(src.progress || {}).forEach(function (k) {
      var a = target.progress[k], b = src.progress[k];
      if (!a) target.progress[k] = b;
      else { a.tries = Math.max(a.tries, b.tries); a.bestNet = Math.max(a.bestNet, b.bestNet); a.bestAcc = Math.max(a.bestAcc, b.bestAcc); a.passed = a.passed || b.passed; }
    });
    Object.keys(src.keyStats || {}).forEach(function (k) {
      var a = target.keyStats[k], b = src.keyStats[k];
      if (!a || (b.hit > a.hit)) target.keyStats[k] = b;
    });
    if (APP.mergeGames) APP.mergeGames(target, src);
    target.lastActive = Math.max(target.lastActive || 0, src.lastActive || 0) || null;
  }
  function importFiles(files) {
    var db = APP.db(), added = 0, merged = 0, bad = 0, fullData = null;
    files.forEach(function (f) {
      var j; try { j = JSON.parse(f.text); } catch (e) { bad++; return; }
      if (!j || j.app !== '10parmak' || !j.data) { bad++; return; }
      if (j.kind === 'full') { fullData = j.data; return; }
      var u = APP.fixUser(j.data);
      var ex = db.users.filter(function (x) { return x.id === u.id || x.name.toLocaleLowerCase('tr') === u.name.toLocaleLowerCase('tr'); })[0];
      if (ex) { mergeUser(ex, u); merged++; } else { db.users.push(u); added++; }
    });
    var finish = function () {
      APP.save(); renderUsers();
      alertBox((added ? added + ' kullanıcı eklendi. ' : '') + (merged ? merged + ' kullanıcının sonuçları birleştirildi. ' : '') + (bad ? bad + ' dosya okunamadı.' : '') || 'Değişiklik yok.', '💾', 'İçe aktarma');
    };
    if (fullData) {
      confirmBox('Tam yedek dosyası seçtiniz. <b>Mevcut tüm veriler bu yedekle değiştirilsin mi?</b><br><br>“Vazgeç” derseniz yedekteki kullanıcılar mevcut verilere eklenir/birleştirilir.', '💾', 'Yedekten geri yükle', 'Değiştir').then(function (replace) {
        if (replace) { APP.setDB(fullData); APP.db().activeUserId = null; APP.save(); renderUsers(); APP.toast('Yedek geri yüklendi.'); return; }
        (fullData.users || []).forEach(function (u) {
          u = APP.fixUser(u);
          var ex = db.users.filter(function (x) { return x.id === u.id || x.name.toLocaleLowerCase('tr') === u.name.toLocaleLowerCase('tr'); })[0];
          if (ex) { mergeUser(ex, u); merged++; } else { db.users.push(u); added++; }
        });
        finish();
      });
    } else finish();
  }
  function backupDialog() {
    var db = APP.db();
    modal({
      title: 'Yedekleme',
      body: '<p>Veriler bu bilgisayardaki tarayıcıda saklanır. Bilgisayar değiştirirken ya da tarayıcı verileri silinmeden önce yedek alın.</p>' +
        '<p><button class="btn primary" id="bk-all">⬇ Tüm verileri yedekle</button></p>' +
        '<p><button class="btn" id="bk-load">⬆ Yedekten / öğrenci dosyasından yükle</button></p>' +
        (db.users.length ? '<div class="form-row"><label>Tek kullanıcıyı dışa aktar</label><div style="display:flex;gap:8px"><select id="bk-user">' + db.users.map(function (u) { return '<option value="' + esc(u.id) + '">' + esc(u.name) + '</option>'; }).join('') + '</select><button class="btn" id="bk-one">⬇ Dışa aktar</button></div></div>' : '') +
        '<p class="hint" style="font-size:.85em">' + db.users.length + ' kullanıcı, toplam ' + db.users.reduce(function (a, u) { return a + u.results.length; }, 0) + ' sonuç kayıtlı.</p>',
      buttons: [{ label: '✓ Kapat', cls: 'primary' }], focus: false,
      onOpen: function () {
        $('#bk-all').addEventListener('click', exportAll);
        $('#bk-load').addEventListener('click', function () { pickFiles(true).then(function (fs) { if (fs.length) { closeModal(); importFiles(fs); } }); });
        var one = $('#bk-one'); if (one) one.addEventListener('click', function () { exportUser(findUser($('#bk-user').value)); });
      }
    });
  }

  // ------------------------------------------------------------------ öğretmen modu
  function teacherEntry() {
    var st = APP.db().settings;
    if (!st.teacherPin) {
      modal({
        title: 'Öğretmen modu',
        body: '<p>Öğretmen şifresi koyarsanız sınıf görünümü, kullanıcı silme ve program ayarları bu şifreyle korunur. Öğretmen şifresi öğrencilerin şifresi yerine de geçer.</p>' +
          '<div class="form-row"><label>Öğretmen şifresi (en az 4 karakter, boş bırakabilirsiniz)</label><input type="password" id="tp1" maxlength="12" autocomplete="new-password"></div><div class="form-row"><label>Tekrar</label><input type="password" id="tp2" maxlength="12" autocomplete="new-password"></div><div class="err" id="tp-err"></div>',
        buttons: [{ label: '✗ Vazgeç' }, { label: '✓ Devam', cls: 'primary', onClick: function () {
          var a = $('#tp1').value, b = $('#tp2').value;
          if (a !== b) { $('#tp-err').textContent = 'Şifreler aynı değil.'; return false; }
          if (a && a.length < 4) { $('#tp-err').textContent = 'En az 4 karakter.'; return false; }
          if (a) { st.teacherPin = pinHash('ogretmen', a); APP.save(); }
          setTimeout(teacherDialog, 0);
        } }]
      });
    } else pinBox('Öğretmen modu', 'Öğretmen şifresini girin.', function (v) { return pinHash('ogretmen', v) === st.teacherPin; }).then(function (ok) { if (ok) teacherDialog(); });
  }
  function teacherDialog() {
    var db = APP.db(), sortKey = 'name', sortDir = 1;
    var body = document.createElement('div');
    function rows() {
      return db.users.map(function (u) {
        var s = summary(u), lastLesson = u.last[APP.fam(u.layout)] || 1;
        return { u: u, name: u.name, layout: u.layout === 'f' ? 'F' : 'Q', passed: APP.fam(u.layout) === 'f' ? s.pf : s.pq, last: lastLesson, bestL: s.bestL, bestT: s.bestT, avgAcc: s.avgAcc, avgNet: s.avgNet, totalSec: s.totalSec, lastT: s.last || 0 };
      });
    }
    function draw() {
      var R = rows().sort(function (a, b) { var A = a[sortKey], B = b[sortKey]; if (typeof A === 'string') return A.localeCompare(B, 'tr') * sortDir; return (A - B) * sortDir; });
      var th = function (k, l) { return '<th data-k="' + k + '">' + l + (sortKey === k ? (sortDir > 0 ? ' ▲' : ' ▼') : '') + '</th>'; };
      body.innerHTML = '<p>' + db.users.length + ' öğrenci. Ayrıntılı istatistik için satıra tıklayın.</p><div class="scroll"><table class="tbl"><tr>' +
        th('name', 'Ad') + th('layout', 'Klavye') + th('passed', 'Geçilen') + th('last', 'Son ders') + th('bestL', 'En iyi net') + th('bestT', 'En iyi test') + th('avgNet', 'Son 10 net') + th('avgAcc', 'Son 10 doğruluk') + th('totalSec', 'Toplam süre') + th('lastT', 'Son çalışma') + '</tr>' +
        (R.length ? R.map(function (r) {
          return '<tr class="clickable" data-id="' + esc(r.u.id) + '"><td>' + (r.u.pin ? '🔒 ' : '') + esc(r.name) + '</td><td>' + r.layout + '</td><td>' + r.passed + ' / 99</td><td>' + r.last + '</td><td>' + r.bestL + '</td><td>' + r.bestT + '</td><td>' + r.avgNet + '</td><td>%' + r.avgAcc + '</td><td>' + APP.fmtTime(r.totalSec) + '</td><td>' + (r.lastT ? APP.fmtDate(r.lastT) : '—') + '</td></tr>';
        }).join('') : '<tr><td colspan="10">Henüz öğrenci yok.</td></tr>') + '</table></div>' +
        '<p class="hint no-print" style="font-size:.85em">Öğrenciler başka bilgisayarda çalışıyorsa: Tercihler → “Verilerimi dışa aktar” ile aldıkları dosyayı “Öğrenci dosyası içe aktar” düğmesiyle buraya ekleyin. Aynı isimli öğrencinin sonuçları birleştirilir.</p>';
      $$('th[data-k]', body).forEach(function (t) { t.addEventListener('click', function () { var k = t.getAttribute('data-k'); if (sortKey === k) sortDir = -sortDir; else { sortKey = k; sortDir = typeof rows()[0] !== 'undefined' && typeof rows()[0][k] === 'string' ? 1 : -1; } draw(); }); });
      $$('tr[data-id]', body).forEach(function (tr) { tr.addEventListener('click', function () { var u = findUser(tr.getAttribute('data-id')); closeModal(); statsDialog(u, true); }); });
    }
    modal({
      title: '🎓 Öğretmen — sınıf görünümü', wide: true, body: body, focus: false,
      buttons: [
        { label: '⬆ Öğrenci dosyası içe aktar', onClick: function () { pickFiles(true).then(function (fs) { if (fs.length) { importFiles(fs); } }); } },
        { label: '⬇ Sınıf listesi (CSV)', onClick: function () { classCSV(); return false; } },
        { label: '⬇ Tüm sonuçlar (CSV)', onClick: function () { download('10parmak_tum_sonuclar_' + dateTag() + '.csv', resultsCSV(db.users), 'text/csv;charset=utf-8'); return false; } },
        { label: '🖨 Yazdır', onClick: function () { window.print(); return false; } },
        { label: '🔑 Şifre', onClick: function () { setTimeout(teacherPinChange, 0); } },
        { label: '✓ Kapat', cls: 'primary' }
      ],
      onOpen: draw
    });
    function classCSV() {
      var R = rows();
      var lines = [['Ad', 'Klavye', 'Geçilen ders', 'Son ders', 'En iyi ders hızı', 'En iyi test', 'Son 10 net', 'Son 10 doğruluk %', 'Toplam süre', 'Son çalışma']].concat(R.map(function (r) {
        return [r.name, r.layout, r.passed, r.last, r.bestL, r.bestT, r.avgNet, String(r.avgAcc).replace('.', ','), APP.fmtTime(r.totalSec), r.lastT ? APP.fmtDate(r.lastT) : ''];
      }));
      download('10parmak_sinif_' + dateTag() + '.csv', '\uFEFF' + lines.map(function (l) { return l.map(function (c) { c = String(c); return /[;"\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(';'); }).join('\r\n'), 'text/csv;charset=utf-8');
    }
  }
  function teacherPinChange() {
    var st = APP.db().settings;
    modal({
      title: 'Öğretmen şifresi', body: '<div class="form-row"><label>Yeni şifre (boş bırakırsanız kaldırılır)</label><input type="password" id="tq1" maxlength="12" autocomplete="new-password"></div><div class="form-row"><label>Tekrar</label><input type="password" id="tq2" maxlength="12" autocomplete="new-password"></div><div class="err" id="tq-err"></div>',
      buttons: [{ label: '✗ Vazgeç' }, { label: '✓ Kaydet', cls: 'primary', onClick: function () {
        var a = $('#tq1').value, b = $('#tq2').value;
        if (a !== b) { $('#tq-err').textContent = 'Şifreler aynı değil.'; return false; }
        if (a && a.length < 4) { $('#tq-err').textContent = 'En az 4 karakter.'; return false; }
        st.teacherPin = a ? pinHash('ogretmen', a) : null; APP.save(); APP.toast(a ? 'Öğretmen şifresi kaydedildi.' : 'Öğretmen şifresi kaldırıldı.');
      } }]
    });
  }

  // ------------------------------------------------------------------ tam ekran / çıkış
  function toggleFullscreen() {
    var d = document;
    if (!d.fullscreenElement) { var el = d.documentElement; if (el.requestFullscreen) el.requestFullscreen().catch(function () { APP.toast('Tam ekran açılamadı (F11 tuşunu deneyin).'); }); }
    else if (d.exitFullscreen) d.exitFullscreen();
  }
  function exitApp() {
    confirmBox('Programdan çıkmak istiyor musunuz?', '⚠️', 'Çıkış').then(function (ok) {
      if (!ok) return;
      var s = APP.session(); if (s && (s.state === 'running' || s.state === 'paused')) APP.stopRun(true);
      APP.db().activeUserId = null; APP.save();
      if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen();
      window.close();
      setTimeout(function () { APP.applyPrefs(null); APP.show('screen-splash'); APP.toast('Pencereyi kapatabilirsiniz.', 3000); }, 150);
    });
  }

  // ------------------------------------------------------------------ olay bağlama
  function bind() {
    $('#splash-go').addEventListener('click', function () {
      APP.audio();
      if (APP.stopSplashMusic) APP.stopSplashMusic();
      if (APP.db().settings.fullscreenStart && !document.fullscreenElement) toggleFullscreen();
      deleting = false; renderUsers(); APP.show('screen-users');
    });
    var kickSplashAudio = function () {
      if ($('#screen-splash').classList.contains('active') && APP.startSplashMusic) APP.startSplashMusic();
    };
    $('#screen-splash').addEventListener('pointerdown', kickSplashAudio, { once: true });
    $('#screen-splash').addEventListener('mousemove', kickSplashAudio, { once: true });
    $('#screen-splash').addEventListener('keydown', function (e) { kickSplashAudio(); if (e.key === 'Enter' || e.key === ' ') $('#splash-go').click(); });
    $('#modal-x').addEventListener('click', function () { closeModal(true); });
    $('#modal-root').addEventListener('mousedown', function (e) { if (e.target === e.currentTarget) closeModal(true); });
    $('#user-del-cancel').addEventListener('click', function () { deleting = false; renderUsers(); });
    var acts = {
      'user-add': addUserDialog,
      'user-del': function () { if (!APP.db().users.length) return; deleting = !deleting; renderUsers(); },
      teacher: teacherEntry, backup: backupDialog, fullscreen: toggleFullscreen, help: helpDialog,
      open: openLessonDialog, speedtest: speedTestDialog, custom: customDialog, stats: function () { statsDialog(); }, games: function () { APP.openGames(); }, piano: function () { APP.openPiano(); }, prefs: prefsDialog,
      'next-lesson': function () {
        var u = APP.user(); if (!u) return;
        var s = APP.session(), f = APP.fam(u.layout);
        if (s && (s.state === 'running' || s.state === 'paused' || s.state === 'countdown')) APP.stopRun(true);
        var curN = (s && s.mode === 'lesson' && s.n) ? s.n : (u.last[f] || 1);
        if (curN >= 99) { APP.toast('Zaten son derstesiniz (Ders 99).'); return; }
        APP.loadLesson(curN + 1, f);
      },
      logoff: function () {
        var s = APP.session(); if (s && (s.state === 'running' || s.state === 'paused')) APP.stopRun(false);
        APP.db().activeUserId = null; APP.save(); APP.applyPrefs(null); deleting = false; renderUsers(); APP.show('screen-users');
      },
      exit: exitApp
    };
    $$('[data-act]').forEach(function (b) { b.addEventListener('click', function () { var f = acts[b.getAttribute('data-act')]; if (f) f(); }); });
    var setKbCol = function (val) {
      var u = APP.user(); if (u) { u.prefs.kbColor = val; APP.save(); }
      if (APP.applyKeyboardColor) APP.applyKeyboardColor(val);
    };
    $$('#kb-colors .kbc').forEach(function (b) {
      b.addEventListener('click', function () { setKbCol(b.getAttribute('data-kbc')); });
    });
    var cp = $('#kb-color-pick');
    if (cp) {
      cp.addEventListener('input', function () { setKbCol(cp.value); });
      cp.addEventListener('change', function () { setKbCol(cp.value); });
    }
    var dbadge = $('#dev-badge');
    if (dbadge) {
      dbadge.addEventListener('click', function () {
        var mail = 'sabribeyaz@gmail.com';
        modal({
          title: 'Tasarım & Geliştirme — Dr. Jivago',
          body: '<p style="margin:6px 0">İletişim ve geri bildirim için e-posta adresi:</p>' +
            '<p style="margin:8px 0;padding:8px 10px;background:rgba(255,255,255,.75);border:1px solid #8a99ad;border-radius:6px;text-align:center;font-size:15px;font-weight:bold;user-select:all">' + mail + '</p>',
          buttons: [
            { label: '📋 Kopyala', onClick: function () {
              if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(mail);
              APP.toast('Kopyalandı: ' + mail);
              return false;
            } },
            { label: '✉ Mail Gönder', onClick: function () { window.location.href = 'mailto:' + mail; return false; } },
            { label: '✓ Kapat', cls: 'primary' }
          ],
          focus: false
        });
      });
    }
  }

  // ------------------------------------------------------------------ açılış
  document.addEventListener('DOMContentLoaded', function () {
    APP.initCore();
    bind();
    APP.applyPrefs(null);
    APP.show('screen-splash');
    if (APP.startSplashMusic) APP.startSplashMusic();
  });
})();
