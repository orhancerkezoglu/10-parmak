// Piyano modunun şarkıları: telif süresi dolmuş besteler ve anonim halk ezgileri (sadeleştirilmiş).
// Yazım: nota:süre (süre dörtlük vuruş, yazılmazsa 1, t = üçte bir), -:süre önceki notayı uzatır, [Am] eşlik akoru, | ölçü çizgisi.
// olcu: ölçüdeki vuruş sayısı, giris: eksik ilk ölçünün vuruş sayısı. Kolaydan zora sıralıdır.
(function () {
  'use strict';
  function tekrar(a, n) { return new Array(n + 1).join(a + ' | ').slice(0, -3); }

  var yildizA = '[C]C4 C4 G4 G4 | [F]A4 A4 [C]G4:2 | [F]F4 F4 [C]E4 E4 | [G]D4 D4 [C]C4:2';
  var yildizB = '[C]G4 G4 [F]F4 F4 | [C]E4 E4 [G]D4:2';

  var nese1 = '[C]E4 E4 F4 G4 | [G]G4 F4 E4 D4 | [C]C4 C4 D4 E4 | ';
  var neseA = nese1 + '[G]E4:1.5 D4:.5 D4:2', neseB = nese1 + '[G]D4:1.5 C4:.5 [C]C4:2';
  var neseC = '[G]D4 D4 E4 C4 | [G]D4 E4:.5 F4:.5 E4 C4 | [G]D4 E4:.5 F4:.5 E4 D4 | [Am]C4 D4 [G]G4:2';

  var menuet = '[G]D5 G4:.5 A4:.5 B4:.5 C5:.5 | D5 G4 G4 | [C]E5 C5:.5 D5:.5 E5:.5 F#5:.5 | [G]G5 G4 G4 | [Am]C5 D5:.5 C5:.5 B4:.5 A4:.5 | [G]B4 C5:.5 B4:.5 A4:.5 G4:.5 | ';

  var kanon1 = '[D]F#5:2 [A]E5:2 | [Bm]D5:2 [F#m]C#5:2 | [G]B4:2 [D]A4:2 | [G]B4:2 [A]C#5:2';
  var kanon2 = '[D]D5 F#5 [A]A5 G5 | [Bm]F#5 D5 [F#m]F#5 E5 | [G]D5 B4 [D]D5 A5 | [G]G5 B5 [A]A5 G5';
  var kanon3 = '[D]A5:.5 F#5:.25 G5:.25 A5:.5 F#5:.25 G5:.25 [A]A5:.25 A4:.25 B4:.25 C#5:.25 D5:.25 E5:.25 F#5:.25 G5:.25 | ' +
    '[Bm]F#5:.5 D5:.25 E5:.25 F#5:.5 F#4:.25 G4:.25 [F#m]A4:.25 B4:.25 A4:.25 G4:.25 A4:.25 F#4:.25 G4:.25 A4:.25 | ' +
    '[G]G4:.5 B4:.25 A4:.25 G4:.5 F#4:.25 E4:.25 [D]F#4:.25 E4:.25 D4:.25 E4:.25 F#4:.25 G4:.25 A4:.25 B4:.25 | ' +
    '[G]G4:.5 B4:.25 A4:.25 B4:.5 C#5:.25 D5:.25 [A]A4:.25 B4:.25 C#5:.25 D5:.25 E5:.25 F#5:.25 G5:.25 A5:.25';

  // Ay Işığı: üçlemeler (t = vuruşun üçte biri), bir oktav yukarıdan
  function uc(a, n) { return tekrar(a.split(' ').map(function (x) { return x + ':t'; }).join(' '), n).replace(/ \| /g, ' '); }
  var ay1 = '[C#m]' + uc('G#4 C#5 E5', 4), ay2 = '[A]' + uc('A4 C#5 E5', 2) + ' [D]' + uc('A4 D5 F#5', 2);
  var ay3 = '[G#]' + uc('G#4 C5 F#5', 1) + ' [C#m]' + uc('G#4 C#5 E5', 1) + ' [G#]' + uc('G#4 C#5 D#5', 1) + ' ' + uc('F#4 C5 D#5', 1);

  var yesil1 = '[Am]C5 D5:.5 E5:.75 F5:.25 E5:.5 | [G]D5 B4:.5 G4:.75 A4:.25 B4:.5 | ';
  var yesilSon = '[Am]C5:.75 B4:.25 A4:.5 [E]G#4:.75 F#4:.25 G#4:.5 | ';
  var yesil2 = '[C]G5:1.5 G5:.75 F#5:.25 E5:.5 | [G]D5 B4:.5 G4:.75 A4:.25 B4:.5 | ';

  var kugu = '[Bm]F#5:2 B4:.5 C#5:.5 D5:.5 E5:.5 | F#5:1.5 D5:.5 F#5:1.5 D5:.5 | [G]F#5:1.5 B4:.5 D5:.5 B4:.5 G4:.5 D5:.5 | ';

  var elise1 = 'E5:.25 D#5:.25 E5:.25 B4:.25 D5:.25 C5:.25 | [Am]A4:.75 C4:.25 E4:.25 A4:.25 | ';
  var eliseA = elise1 + '[E]B4:.75 E4:.25 G#4:.25 B4:.25 | [Am]C5:.75 E4:.25 E5:.25 D#5:.25 | ' + elise1 + '[E]B4:.75 E4:.25 C5:.25 B4:.25 | ';

  var koroA = '[E]E5 B4:.5 C5:.5 D5 C5:.5 B4:.5 | [Am]A4 A4:.5 C5:.5 E5 D5:.5 C5:.5 | [E]B4:1.5 C5:.5 D5 E5 | [Am]C5 A4 A4:2 | [Dm]D5:1.5 F5:.5 A5 G5:.5 F5:.5 | [C]E5:1.5 C5:.5 E5 D5:.5 C5:.5 | [E]B4 B4:.5 C5:.5 D5 E5 | [Am]C5 A4 A4:2';

  var marsBas = '[Am]C5 D5:.25 C5:.25 B4:.25 C5:.25 | E5 F5:.25 E5:.25 D#5:.25 E5:.25 | B5:.25 A5:.25 G#5:.25 A5:.25 B5:.25 A5:.25 G#5:.25 A5:.25 | ';
  var marsGec = '[Em]B5:.5 A5:.5 G5:.5 A5:.5 | ';

  var ninniA = '[F]C5:2 A4:.5 F4:.5 | [C]G4:2 E4:.5 C4:.5 | ';
  var largo1 = '[C]E4:1.5 G4:.5 G4:2 | E4:1.5 D4:.5 C4:2 | ', largo2 = '[F]A4:1.5 C5:.5 C5:2 | [C]B4 G4 [F]A4:2 | [F]A4 C5 [C]B4 G4 | [F]A4:4 | ';
  var largoSon = '[G]D4:1.5 E4:.5 D4:1.5 C4:.5 | [C]C4:4';
  var bahar1 = '[C]E4 E4 E4 D4:.5 C4:.5 | G4:3 G4:.5 F4:.5 | ', bahar2 = '[C]G4 F4:.5 E4:.5 [F]F4 [C]G4 | [F]A4 [C]G4:2 C4 | ';
  function sekiz(a) { return a.split(' ').map(function (x) { return x + ':.5'; }).join(' '); }
  var sabahDo = '[C]' + sekiz('G5 E5 D5 C5 D5 E5') + ' | ' + sekiz('G5 E5 D5 C5') + ' D5:.25 E5:.25 D5:.25 E5:.25 | ' + sekiz('G5 E5 G5') + ' [Am]' + sekiz('A5 E5 A5') + ' | [C]' + sekiz('G5 E5 D5') + ' C5:1.5';
  var sabahMi = '[E]' + sekiz('B5 G#5 F#5 E5 F#5 G#5') + ' | ' + sekiz('B5 G#5 F#5 E5') + ' F#5:.25 G#5:.25 F#5:.25 G#5:.25 | ' + sekiz('B5 G#5 B5') + ' [C#m]' + sekiz('C#6 G#5 C#6') + ' | [E]' + sekiz('B5 G#5 F#5') + ' E5:1.5';
  var senfoni = '[Gm]D5 Eb5:.5 D5:.5 D5 Eb5:.5 D5:.5 | D5 Bb5:2 Bb5:.5 A5:.5 | G5 G5:.5 F5:.5 [Cm]Eb5 Eb5:.5 D5:.5 | C5 C5:2 D5:.5 C5:.5 | [D]C5 D5:.5 C5:.5 C5 D5:.5 C5:.5 | C5 A5:2 A5:.5 G5:.5 | F#5 F#5:.5 Eb5:.5 D5 D5:.5 C5:.5 | ';
  var dag1 = '[Bm]' + sekiz('B4 C#5 D5 E5 F#5 D5') + ' F#5 | [C#]F5:.5 C#5:.5 F5 [C]E5:.5 C5:.5 E5 | [Bm]' + sekiz('B4 C#5 D5 E5 F#5 D5 F#5 B5') + ' | [D]' + sekiz('A5 F#5 D5 F#5');
  var dag2 = '[F#]' + sekiz('F#5 G#5 A#5 B5 C#6 A#5') + ' C#6 | D6:.5 A#5:.5 D6 C#6:.5 A#5:.5 C#6 | ' + sekiz('F#5 G#5 A#5 B5 C#6 A#5') + ' C#6 | D6:.5 A#5:.5 D6 C#6:2';
  function kirik(akor, a) { // prelüd kalıbı: 1 2 3 4 5 3 4 5, ölçüde iki kez
    var n = a.split(' '); return '[' + akor + ']' + tekrar([0, 1, 2, 3, 4, 2, 3, 4].map(function (i) { return n[i] + ':.25'; }).join(' '), 2).replace(' | ', ' ');
  }
  var jimno = '[G]G5 F#5 C#5 | [D]B4 C#5 D5 | [G]A4:3 | [D]F#4:3';
  var rag1 = '[C]E4:.5 C5 E4:.5 C5 E4:.5 C5:.5 | ', rag2 = '-:2.5 C5:.5 D5:.5 D#5:.5 | [G]E5:.5 C5:.5 D5:.5 E5 B4:.5 D5 | ', ragKos = '[C]E5:.5 C5:.5 D5:.5 E5 C5:.5 D5:.5 C5:.5 | ';

  var katip1 = '[Dm]D4:.75 A4:.25 A4:.5 A4:.5 | [Gm]Bb4:.25 A4:.25 Bb4:.25 C5:.25 [Dm]A4:.5 A4:.5 | [Gm]G4:.5 G4:.25 G4:.25 F4:.5 G4:.5 | [Dm]A4:2';
  var katip2 = '[Dm]D4:.75 E4:.25 F4:.5 G4:.5 | A4:.25 Bb4:.25 A4:.25 G4:.25 F4:.25 E4:.25 D4:.5 | [Gm]G4:.25 F4:.25 F4:.25 E4:.25 [A]E4:.25 D4:.25 D4:.25 C#4:.25 | ';

  // Acem Kızı: 15/8 (ölçü 7,5 dörtlük); aradaki susmalar önceki notanın uzamasıyla geçilir
  var acem1 = '[F]F5:.25 F5:.25 F5:.5 G5:.375 A5:.125 G5:.25 F5:.25 [C]E5:.5 F5:.375 G5:.125 F5:.25 E5:.25 ' +
    '[Dm]D5:.5 D5:.125 C5:.125 D5:.25 E5:.125 F5:.125 E5:.125 F5:.125 E5:.25 D5:.25 [F]C5:.25 D5:.25 C5:1 | ';
  var acem2 = ' D5:.5 Eb5:.125 F5:.125 Eb5:.125 F5:.125 D5:.25 C5:.25 [Cm]C5:.5 Eb5:.25 D5:.25 C5:.25 Bb4:.25 ' +
    '[Dm]A4:.5 D5:.25 C5:.25 [Gm]Bb4:.125 C5:.125 Bb4:.125 C5:.125 Bb4:.25 A4:.25 [Am]A4:.25 A4:1.25';
  var acemNak = acem1 + '[Bb]F5:.5 F5:.25 D5:.25' + acem2;
  var acemSoz = '[F]A5:.25 A5:.25 A5:.5 Bb5:.5 C6:.25 A5:.25 A5:.5 A5:.75 F5:.25 [C]G5:.5 A5:.5 [Gm]G5:.25 A5:.125 Bb5:.125 A5:.25 G5:.25 [F]F5:.25 E5:.25 F5:1 | ' +
    '[F]A5:.5 A5:.25 G5:.25 G5:.25 F5:.25 A5:.75 G5:.25 [C]G5:.25 E5:.25 F5:.125 E5:.125 F5:.125 G5:.125 F5:.25 E5:.25 ' +
    '[Bb]D5:.25 D5:.25 Eb5:.25 C5:.25 D5:.5 Eb5:.25 C5:.25 [F]C5:.25 C5:1.25';

  window.SARKILAR = [
    { id: 'acem', ad: 'Acem Kızı', kim: 'Kırşehir türküsü', bpm: 54, olcu: 7.5, giris: 7, zor: 3, renk: '#9f1239',
      n: acem1 + '[Bb]F5:.25 F5:.25 D5:.5' + acem2 + ' | -:.5 ' + acemSoz + ' | -:.5 ' + acemNak + ' | -:.5 ' + acemNak },
    { id: 'uskudar', ad: 'Üsküdar’a Gider İken', kim: 'İstanbul türküsü (Kâtibim)', bpm: 72, olcu: 2, giris: 0, zor: 2, renk: '#dc2626',
      n: tekrar(katip1, 2) + ' | ' + katip2 + '[A]E4:2 | ' + katip2 + '[Dm]D4:2' },
    { id: 'jacques', ad: 'Frère Jacques', kim: 'Fransız çocuk ezgisi', bpm: 116, olcu: 4, giris: 0, zor: 1, renk: '#0891b2',
      n: tekrar('[F]F4 G4 A4 F4', 2) + ' | ' + tekrar('[F]A4 Bb4 C5:2', 2) + ' | ' + tekrar('[F]C5:.5 D5:.5 C5:.5 Bb4:.5 A4 F4', 2) + ' | ' + tekrar('[F]F4 [C]C4 [F]F4:2', 2) },
    { id: 'ninni', ad: 'Ninni', kim: 'Brahms', bpm: 84, olcu: 3, giris: 1, zor: 1, renk: '#db2777',
      n: 'E4:.5 E4:.5 | [C]G4:1.5 E4:.5 E4 | G4:2 E4:.5 G4:.5 | C5 B4:1.5 A4:.5 | A4 G4 D4:.5 E4:.5 | [G]F4 D4 D4:.5 E4:.5 | F4:2 D4:.5 F4:.5 | B4:.5 A4:.5 G4 B4 | [C]C5:2 C4:.5 C4:.5 | ' +
        ninniA + '[F]F4 G4 A4 | [C]G4:2 C4:.5 C4:.5 | ' + ninniA + '[G]F4 E4 D4 | [C]C4:2' },
    { id: 'largo', ad: 'Yeni Dünya, Largo', kim: 'Dvořák, 9. Senfoni', bpm: 92, olcu: 4, giris: 0, zor: 1, renk: '#b45309',
      n: largo1 + '[G]D4:1.5 E4:.5 G4:1.5 E4:.5 | D4:4 | ' + largo1 + largoSon + ' | ' + largo2 + largo1 + largoSon },
    { id: 'bahar', ad: 'İlkbahar', kim: 'Vivaldi, Dört Mevsim', bpm: 116, olcu: 4, giris: 1, zor: 1, renk: '#16a34a',
      n: 'C4 | ' + bahar1 + bahar1 + '[C]E4 F4:.5 G4:.5 [F]F4 [C]E4 | [G]D4:3 C4 | ' + bahar2 + bahar2 + '[F]A4 [C]G4 [F]F4 [C]E4 | [G]D4:.5 C4:.5 D4 [C]C4' },
    { id: 'jimno', ad: 'Gymnopédie No. 1', kim: 'Satie, giriş teması', bpm: 80, olcu: 3, giris: 2, zor: 1, renk: '#7c3aed',
      n: 'F#5 A5 | ' + jimno + ' | [G]F#4 F#5 A5 | ' + jimno },
    { id: 'sabah', ad: 'Sabah', kim: 'Grieg, Peer Gynt', bpm: 88, olcu: 3, giris: 0, zor: 2, renk: '#ea580c',
      n: sabahDo + ' | ' + sabahMi + ' | ' + sabahDo },
    { id: 'senfoni40', ad: '40. Senfoni', kim: 'Mozart, 1. bölüm', bpm: 184, olcu: 4, giris: 1, zor: 2, renk: '#be123c',
      n: 'Eb5:.5 D5:.5 | ' + senfoni + '[Gm]Bb4 Bb4:2 Eb5:.5 D5:.5 | ' + senfoni + '[Gm]Bb4 Bb4:2' },
    { id: 'dag', ad: 'Dağ Kralının Salonunda', kim: 'Grieg, Peer Gynt', bpm: 126, olcu: 4, giris: 0, zor: 3, renk: '#15803d',
      n: dag1 + ' A5:2 | ' + dag2 + ' | ' + dag1 + ' [Bm]B4:2' },
    { id: 'prelud', ad: 'Prelüd No. 1', kim: 'Bach, Eşit Düzenli Klavye (Re’ye aktarıldı)', bpm: 66, olcu: 4, giris: 0, zor: 3, renk: '#1d4ed8',
      n: [['D', 'D4 F#4 A4 D5 F#5'], ['Em', 'D4 E4 B4 E5 G5'], ['A', 'C#4 E4 A4 E5 G5'], ['D', 'D4 F#4 A4 D5 F#5'], ['Bm', 'D4 F#4 B4 F#5 B5'], ['E', 'D4 E4 G#4 B4 E5'], ['A', 'C#4 E4 A4 E5 A5'], ['A', 'C#4 E4 A4 E5 G5']]
        .map(function (x) { return kirik(x[0], x[1]); }).join(' | ') + ' | [D]D5:4' },
    { id: 'entertainer', ad: 'The Entertainer', kim: 'Scott Joplin, ragtime', bpm: 150, olcu: 4, giris: 1, zor: 3, renk: '#a16207',
      n: 'D4:.5 D#4:.5 | ' + rag1 + rag2 + '[C]C5:3 D4:.5 D#4:.5 | ' + rag1 + '-:3 A4:.5 G4:.5 | [D]F#4:.5 A4:.5 C5:.5 E5 D5:.5 C5:.5 A4:.5 | [G]D5:3 D4:.5 D#4:.5 | ' +
        rag1 + rag2 + '[C]C5:3 C5:.5 D5:.5 | ' + ragKos + ragKos + '[G]E5:.5 C5:.5 D5:.5 E5 B4:.5 D5 | [C]C5:3' },
    { id: 'yildiz', ad: 'Küçük Yıldız', kim: 'Mozart’ın çeşitlemeleriyle (Twinkle Twinkle)', bpm: 108, olcu: 4, giris: 0, zor: 1, renk: '#0ea5e9',
      n: yildizA + ' | ' + tekrar(yildizB, 2) + ' | ' + yildizA },
    { id: 'nese', ad: 'Neşeye Övgü', kim: 'Beethoven, 9. Senfoni', bpm: 116, olcu: 4, giris: 0, zor: 1, renk: '#f59e0b',
      n: neseA + ' | ' + neseB + ' | ' + neseC + ' | ' + neseB },
    { id: 'menuet', ad: 'Menuet, Sol Majör', kim: 'Petzold (Bach’ın nota defterinden)', bpm: 116, olcu: 3, giris: 0, zor: 1, renk: '#ec4899',
      n: menuet + '[D]F#4 G4:.5 A4:.5 B4:.5 G4:.5 | A4:3 | ' + menuet + '[D]A4 B4:.5 A4:.5 G4:.5 F#4:.5 | [G]G4:3' },
    { id: 'kanon', ad: 'Canon', kim: 'Pachelbel, Re majör', bpm: 80, olcu: 4, giris: 0, zor: 2, renk: '#10b981',
      n: kanon1 + ' | ' + kanon2 + ' | ' + kanon3 + ' | [D]D5:4' },
    { id: 'ay', ad: 'Ay Işığı Sonatı', kim: 'Beethoven, 1. bölüm', bpm: 56, olcu: 4, giris: 0, zor: 2, renk: '#64748b',
      n: tekrar(ay1, 2) + ' | ' + ay2 + ' | ' + ay3 + ' | ' + ay1 + ' | ' + ay2 + ' | ' + ay3 + ' | [C#m]C#5:4' },
    { id: 'yesil', ad: 'Greensleeves', kim: 'İngiliz halk ezgisi, 16. yüzyıl', bpm: 84, olcu: 3, giris: 0.5, zor: 2, renk: '#65a30d',
      n: 'A4:.5 | ' + yesil1 + '[Am]C5 A4:.5 A4:.75 G#4:.25 A4:.5 | [E]B4 G#4:.5 E4 A4:.5 | ' + yesil1 + yesilSon + '[Am]A4:1.5 A4:1.5 | ' +
        yesil2 + '[Am]C5 A4:.5 A4:.75 G#4:.25 A4:.5 | [E]B4 G#4:.5 E4:1.5 | ' + yesil2 + yesilSon + '[Am]A4:3' },
    { id: 'kugu', ad: 'Kuğu Gölü', kim: 'Çaykovski, bale teması', bpm: 88, olcu: 4, giris: 0, zor: 2, renk: '#6366f1',
      n: kugu + '[Bm]B4:2.5 E5:.5 D5:.5 C#5:.5 | ' + kugu + '[Bm]B4:4' },
    { id: 'elise', ad: 'Für Elise', kim: 'Beethoven', bpm: 66, olcu: 1.5, giris: 0.5, zor: 3, renk: '#8b5cf6',
      n: 'E5:.25 D#5:.25 | ' + eliseA + '[Am]A4:.75 B4:.25 C5:.25 D5:.25 | [C]E5:.75 G4:.25 F5:.25 E5:.25 | [G]D5:.75 F4:.25 E5:.25 D5:.25 | [Am]C5:.75 E4:.25 D5:.25 C5:.25 | [E]B4:.75 E4:.25 E5:.25 D#5:.25 | ' + eliseA + '[Am]A4:1.5' },
    { id: 'koro', ad: 'Korobeyniki', kim: 'Rus halk ezgisi, Tetris’ten tanıdık', bpm: 144, olcu: 4, giris: 0, zor: 3, renk: '#0d9488',
      n: koroA + ' | [Am]E5:2 C5:2 | [E]D5:2 B4:2 | [Am]C5:2 A4:2 | [E]G#4:2 B4:2 | [Am]E5:2 C5:2 | [E]D5:2 B4:2 | [Am]C5 E5 A5:2 | [E]G#5:4 | ' + koroA },
    { id: 'mars', ad: 'Türk Marşı', kim: 'Mozart, Rondo alla Turca', bpm: 112, olcu: 2, giris: 1, zor: 3, renk: '#e11d48',
      n: 'B4:.25 A4:.25 G#4:.25 A4:.25 | ' + marsBas + '[Am]C6 A5:.5 C6:.5 | ' + marsGec + marsGec + '[Em]B5:.5 A5:.5 G5:.5 F#5:.5 | [Em]E5 E5:.5 F5:.5 | ' +
        '[C]G5:.5 G5:.5 A5:.25 G5:.25 F5:.25 E5:.25 | [G]D5 E5:.5 F5:.5 | [C]G5:.5 G5:.5 A5:.25 G5:.25 F5:.25 E5:.25 | [G]D5 C5:.5 D5:.5 | ' +
        '[Am]E5:.5 E5:.5 F5:.25 E5:.25 D5:.25 C5:.25 | [E]B4 C5:.5 D5:.5 | [Am]E5:.5 E5:.5 F5:.25 E5:.25 D5:.25 C5:.25 | [E]B4 B4:.25 A4:.25 G#4:.25 A4:.25 | ' +
        marsBas + '[Am]C6 A5:.5 B5:.5 | C6:.5 B5:.5 A5:.5 G#5:.5 | [Dm]A5:.5 E5:.5 F5:.5 D5:.5 | [E]C5 B4:.75 A4:.25 | [Am]A4:2' }
  ].sort(function (a, b) { return a.zor - b.zor; });

  var YARIM = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  function kok(s) { return YARIM[s[0]] + (s[1] === '#' ? 1 : s[1] === 'b' ? -1 : 0); }
  // Metni çalınabilir hale getirir: [{ m: midi, s: başlangıç vuruşu, d: süre, bar: ölçü başı, ch: akor }]
  window.sarkiCoz = function (sarki) {
    var out = [], t = 0, bar = true, ch = null, chNew = false;
    sarki.n.replace(/\[/g, ' [').replace(/\]/g, '] ').split(/\s+/).forEach(function (x) {
      if (!x) return;
      if (x === '|') { bar = true; return; }
      if (x[0] === '[') {
        var ad = x.slice(1, -1), k = kok(ad), minor = /m$/.test(ad);
        ch = { bas: 36 + (k + 12) % 12, ses: [0, minor ? 3 : 4, 7].map(function (a) { return 48 + (k + 12 + a) % 12; }) }; chNew = true; return;
      }
      if (x[0] === '-') { var bag = parseFloat(x.slice(2)); out[out.length - 1].d += bag; t += bag; bar = false; return; }
      var p = x.split(':'), d = p[1] === 't' ? 1 / 3 : p[1] ? parseFloat(p[1]) : 1;
      out.push({ m: 12 * (+p[0].slice(-1) + 1) + kok(p[0]), s: t, d: d, bar: bar, ch: ch, chNew: !!ch && (chNew || bar) });
      t += d; bar = false; chNew = false;
    });
    return out;
  };
})();
