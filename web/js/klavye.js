// Klavye düzenleri ve parmak haritası.
// Parmak kodları: L5 sol serçe, L4 sol yüzük, L3 sol orta, L2 sol işaret, L1 sol başparmak
//                 R1 sağ başparmak, R2 sağ işaret, R3 sağ orta, R4 sağ yüzük, R5 sağ serçe
(function () {
  'use strict';

  // k(alt, üst(shift), altgr, parmak, genişlik)
  function k(lo, up, ag, f, w) { return { lo: lo, up: up || '', ag: ag || '', f: f, w: w || 1 }; }
  // özel tuş
  function s(id, label, f, w, extra) { return Object.assign({ id: id, label: label, f: f, w: w, special: true }, extra || {}); }
  function gap(w) { return { gap: true, w: w }; }

  // ---- Türkçe Q ----
  function qRows(variant) {
    var r0 = [k('"', 'é', '<', 'L5'), k('1', '!', '>', 'L5'), k('2', "'", '£', 'L4'), k('3', '^', '#', 'L3'),
      k('4', '+', '$', 'L2'), k('5', '%', '½', 'L2'), k('6', '&', '', 'R2'), k('7', '/', '{', 'R2'),
      k('8', '(', '[', 'R3'), k('9', ')', ']', 'R4'), k('0', '=', '}', 'R5'), k('*', '?', '\\', 'R5'),
      k('-', '_', '|', 'R5')];
    var r1 = [s('tab', '⭾', 'L5', 1.5), k('q', 'Q', '@', 'L5'), k('w', 'W', '', 'L4'), k('e', 'E', '€', 'L3'),
      k('r', 'R', '', 'L2'), k('t', 'T', '₺', 'L2'), k('y', 'Y', '', 'R2'), k('u', 'U', '', 'R2'),
      k('ı', 'I', '', 'R3'), k('o', 'O', '', 'R4'), k('p', 'P', '', 'R5'), k('ğ', 'Ğ', '¨', 'R5'),
      k('ü', 'Ü', '~', 'R5')];
    var r2 = [s('caps', 'Caps Lock', 'L5', 1.75), k('a', 'A', 'æ', 'L5'), k('s', 'S', 'ß', 'L4'), k('d', 'D', '', 'L3'),
      k('f', 'F', '', 'L2'), k('g', 'G', '', 'L2'), k('h', 'H', '', 'R2'), k('j', 'J', '', 'R2'),
      k('k', 'K', '', 'R3'), k('l', 'L', '', 'R4'), k('ş', 'Ş', '´', 'R5'), k('i', 'İ', '', 'R5')];
    var r3 = [s('lshift', '⇧', 'L5', 1.25), k('<', '>', '|', 'L5'), k('z', 'Z', '', 'L5'), k('x', 'X', '', 'L4'),
      k('c', 'C', '', 'L3'), k('v', 'V', '', 'L2'), k('b', 'B', '', 'L2'), k('n', 'N', '', 'R2'),
      k('m', 'M', '', 'R2'), k('ö', 'Ö', '', 'R3'), k('ç', 'Ç', '', 'R4'), k('.', ':', '', 'R5')];
    var comma = k(',', ';', '`', 'R5');
    r2[4].bump = true; r2[7].bump = true; // F ve J tuşlarındaki çıkıntı
    if (variant === 'q2') {
      r0.push(comma); r0.push(s('bksp', '⟵', 'R5', 1));
      r1.push(gap(1.5));
      r2.push(s('enter', '↵', 'R5', 2.25));
      r3.push(s('rshift', '⇧', 'R5', 2.75));
    } else if (variant === 'q3') {
      r0.push(s('bksp', '⟵', 'R5', 2));
      r1.push(s('enter', '↵', 'R5', 1.5, { top: true }));
      r2.push(s('enter', '', 'R5', 2.25, { bottom: true }));
      r3.push(s('rshift', '⇧', 'R5', 1.75)); r3.push(comma);
    } else { // q1
      r0.push(s('bksp', '⟵', 'R5', 2));
      r1.push(s('enter', '↵', 'R5', 1.5, { top: true }));
      r2.push(comma); r2.push(s('enter', '', 'R5', 1.25, { bottom: true }));
      r3.push(s('rshift', '⇧', 'R5', 2.75));
    }
    return [r0, r1, r2, r3, bottomRow()];
  }

  // ---- Türkçe F ----
  function fRows() {
    var r0 = [k('+', '*', '¬', 'L5'), k('1', '!', '¹', 'L5'), k('2', '"', '²', 'L4'), k('3', '^', '#', 'L3'),
      k('4', '$', '¼', 'L2'), k('5', '%', '½', 'L2'), k('6', '&', '¾', 'R2'), k('7', "'", '{', 'R2'),
      k('8', '(', '[', 'R3'), k('9', ')', ']', 'R4'), k('0', '=', '}', 'R5'), k('/', '?', '\\', 'R5'),
      k('-', '_', '|', 'R5'), s('bksp', '⟵', 'R5', 2)];
    var r1 = [s('tab', '⭾', 'L5', 1.5), k('f', 'F', '@', 'L5'), k('g', 'G', '', 'L4'), k('ğ', 'Ğ', '', 'L3'),
      k('ı', 'I', '¶', 'L2'), k('o', 'O', '', 'L2'), k('d', 'D', '¥', 'R2'), k('r', 'R', '', 'R2'),
      k('n', 'N', '', 'R3'), k('h', 'H', 'ø', 'R4'), k('p', 'P', '£', 'R5'), k('q', 'Q', '¨', 'R5'),
      k('w', 'W', '~', 'R5'), s('enter', '↵', 'R5', 1.5, { top: true })];
    var r2 = [s('caps', 'Caps Lock', 'L5', 1.75), k('u', 'U', 'æ', 'L5'), k('i', 'İ', 'ß', 'L4'), k('e', 'E', '€', 'L3'),
      k('a', 'A', '', 'L2'), k('ü', 'Ü', '', 'L2'), k('t', 'T', '₺', 'R2'), k('k', 'K', '', 'R2'),
      k('m', 'M', '', 'R3'), k('l', 'L', '', 'R4'), k('y', 'Y', '´', 'R5'), k('ş', 'Ş', '', 'R5'),
      k('x', 'X', '`', 'R5'), s('enter', '', 'R5', 1.25, { bottom: true })];
    r2[4].bump = true; r2[7].bump = true; // A ve K
    var r3 = [s('lshift', '⇧', 'L5', 1.25), k('<', '>', '|', 'L5'), k('j', 'J', '«', 'L5'), k('ö', 'Ö', '»', 'L4'),
      k('v', 'V', '¢', 'L3'), k('c', 'C', '', 'L2'), k('ç', 'Ç', '', 'L2'), k('z', 'Z', '', 'R2'),
      k('s', 'S', 'µ', 'R2'), k('b', 'B', '×', 'R3'), k('.', ':', '÷', 'R4'), k(',', ';', '', 'R5'),
      s('rshift', '⇧', 'R5', 2.75)];
    return [r0, r1, r2, r3, bottomRow()];
  }

  function bottomRow() {
    return [gap(3.75), s('space', '', 'T', 6.25), s('altgr', 'Alt Gr', 'R1', 1.25), gap(3.75)];
  }

  // El ayrım çizgisinin hangi tuşun SOLUNDA olduğu (her satırda)
  var DIVIDERS = {
    q: ['6', 'y', 'h', 'n'],
    f: ['6', 'd', 't', 'z']
  };

  var LAYOUTS = {};
  function build(name, rows, family) {
    var map = {}; // karakter -> {key, shift, altgr}
    var keys = {};
    var idx = 0;
    rows.forEach(function (row, ri) {
      row.forEach(function (key) {
        if (key.gap) return;
        if (!key.special) {
          key.id = 'k' + (idx++);
          key.row = ri;
          if (!(key.lo in map)) map[key.lo] = { key: key.id, shift: false, altgr: false };
          if (key.up && !(key.up in map)) map[key.up] = { key: key.id, shift: true, altgr: false };
          if (key.ag && !(key.ag in map)) map[key.ag] = { key: key.id, shift: false, altgr: true };
          if (DIVIDERS[family][ri] === key.lo) key.divider = true;
        }
        keys[key.id] = key;
      });
    });
    map[' '] = { key: 'space', shift: false, altgr: false };
    map['\n'] = { key: 'enter', shift: false, altgr: false };
    LAYOUTS[name] = { name: name, family: family, rows: rows, map: map, keys: keys };
  }
  build('q1', qRows('q1'), 'q');
  build('q2', qRows('q2'), 'q');
  build('q3', qRows('q3'), 'q');
  build('f', fRows(), 'f');

  // Bir karakter için basılacak tuşlar ve parmaklar
  function keysFor(layoutName, ch) {
    var L = LAYOUTS[layoutName];
    var m = L.map[ch];
    if (!m) {
      // büyük/küçük harf varyasyonlarını dene
      var alt = L.map[ch.toLocaleLowerCase('tr')];
      if (!alt) return null;
      m = { key: alt.key, shift: true, altgr: false };
    }
    var key = L.keys[m.key];
    var res = { keys: [m.key], fingers: [] };
    if (m.key === 'space') res.fingers.push('L1', 'R1');
    else res.fingers.push(key.f);
    if (m.shift) {
      var left = key && key.f && key.f.charAt(0) === 'L';
      var sh = left ? 'rshift' : 'lshift';
      res.keys.push(sh);
      res.fingers.push(left ? 'R5' : 'L5');
    }
    if (m.altgr) { res.keys.push('altgr'); res.fingers.push('R1'); }
    return res;
  }

  window.KLAVYE = { LAYOUTS: LAYOUTS, keysFor: keysFor };
})();
