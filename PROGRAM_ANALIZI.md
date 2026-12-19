# HotKey v0.95 Beta — Program Analizi ve Teknik Dokümantasyon

Bu belge, `hotkey_10_parmak-` klasöründeki **HotKey v0.95 Beta** (10 parmak klavye çalışma ve hız testi) uygulamasının statik dosya analizi, gömülü SWF bayt kodu incelemesi ve Windows üzerindeki canlı ekran gözlemlerinden elde edilen tüm bulguları içerir.

---

## 1. Klasör ve Dosya Yapısı

- `hotkey_10_parmak-/HotKey.exe` (`1.083.988` bayt): Ana çalıştırılabilir dosya.
- `hotkey_10_parmak-/Dersler/`: Toplam **194** adet `.drs` uzantılı ders dosyası.
  - **F Klavye (`f*.drs`):** `97` dosya (`f1`–`f99` aralığı; `f19.drs` ve `f75.drs` mevcut değil).
    - `F Klavye`: 57 ders
    - `Orta Düzey`: 21 ders
    - `İleri Düzey`: 19 ders
  - **Q Klavye (`q*.drs`):** `97` dosya (`q1`–`q99` aralığı; `q46.drs` ve `q75.drs` mevcut değil).
    - `F Klavye` karşılığı `Q Klavye`: 57 ders
    - `Orta Düzey`: 21 ders
    - `İleri Düzey`: 19 ders

---

## 2. `HotKey.exe` Teknik Mimarisi

- **PE32 Başlığı:** 32-bit Windows PE (`machine=0x14c`), derleme zaman damgası `2002-08-06 17:25:59 UTC`.
- **Sürüm Bilgisi (`VersionInfo`):**
  - `ProductName`: `HotKey`
  - `FileDescription` / `InternalName`: `HotKey v0.95 Beta`
  - `FileVersion` / `ProductVersion`: `0.95` (`6.0.50.0`)
  - `CompanyName`: `7Seven`
  - `LegalCopyright`: `Copyright © 2002-2005 7Seven`
- **Gömülü Flash Projector Yapısı:**
  - İlk `802.816` bayt standart Macromedia Flash Player 6 Standalone Projector kabuğudur.
  - `802.816` bayt ofsetinden itibaren `281.164` bayt boyutunda sıkıştırılmamış bir **Flash 6 SWF (`FWS\x06`)** gömülüdür (son 8 bayt `0xFA123456` imzası + SWF boyutu).
- **SWF Sahne ve Kaynak Özeti:**
  - **Sahne Boyutu:** `800 x 600` px, `30.00 FPS`, ana zaman çizelgesi `1` kare.
  - **Arka Plan Rengi (`SetBackgroundColor`):** `#596780`.
  - **Etiket Sayıları (Sprite içleri dahil):** `180` `DefineSprite`, `198` `DefineShape`/`2`/`3`, `132` `DefineText`/`2`, `27` `DefineEditText`, `35` `DefineButton2` (32'si aksiyonlu), `1208` `PlaceObject2` (95'i klip aksiyonlu), `1` `DefineBitsJPEG3` (`#285`, `50.160` bayt), `64` `ExportAssets`, `526` `DoAction`, `13` `DoInitAction`. Ses etiketi (`DefineSound`) yoktur.
  - **Fontlar:** `_sans`, `Courier New Tur`, `Tr Lucida Sans`, `Courier New`.
  - **UI Bileşenleri:** Standart Macromedia Flash MX UI Components (`FUIComponentClass`, `FScrollBarClass`, `FPushButtonClass`, `FCheckBoxClass`, `FRadioButtonClass`, `FComboBoxClass`, `FScrollPaneClass`, `DataProvider`).

---

## 3. Ders Dosyalarının Formatı (`Dersler/*.drs`)

- Tüm `194` dosya `.drs` uzantısına rağmen **zlib ile sıkıştırılmış Flash 6 SWF (`CWS\x06`)** formatındadır (ilk 8 bayt SWF başlığı, devamı zlib gövdesi).
- Sıkıştırması açıldığında ActionScript içinde şu alanları tanımlar:
  - `lessoninfo`: Ders başlığı ve seviyesi (ör. `"F Klavye, Ders 1"`, `"Q Klavye, Ders 1"`, `"Orta Düzey, Ders 59"`, `"İleri Düzey, Ders 98"`).
  - `content`: Alıştırma satırlarını içeren `Array` (ders başına min `6`, maks `40`, ortalama `16.0` satır).
  - `currentline`: Aktif satır takibi.

---

## 4. ActionScript İş Mantığı ve Veri Modeli

- **Ders Yükleme (`root@f1`):**
  - `Dersler/<name>.drs` dosyası `_level1` üzerine `loadMovie` / `unloadMovie` ile yüklenir.
  - `Sprite#370` içinde `_level1.lessoninfo` değeri üstteki `lessoninfo` metin alanına yazılır.
- **Yazım Kontrolü (`testsuccess`):**
  - `sampletext.text` ile `inputtext.text` karakter bazında (`charAt`, `substr`) karşılaştırılır.
  - İzlenen metrikler: `successcount`, `samplelength`, `success`, `missed`, `successofline`, `realsuccess`, `successpool`, `totallength`, `overalltotallength`, `lastlength`.
- **Anlık Hız Ölçümü (`Sprite#192`):**
  - `starttime`, `currenttime`, `diff` üzerinden dakikadaki karakter/vuruş hızı (`cpm`) hesaplanır.
  - `speedometer` içindeki `ibre` ve `armshadow` nesnelerinin `_rotation` açısı ile `speedtext` güncellenir.
- **Ders Sonu Raporu (`postlessonreport` / `Sprite#470`):**
  - `successtext` (doğruluk/başarı), `brutspeedtext` (brüt hız), `netspeedtext` (net hız), `successindextext` alanlarını doldurur (`movspeed`, `movnetspeed`, `movsuccess` animasyonları ile).
- **Çalışma Seçenekleri ve Kontroller:**
  - `togglebackspace` (`backspacehandler`), `toggleallowmiss` (`allowmisshandler`), `toggleshowmiss` (`showmisshandler`), `hidetext` (`hideinput`, `password` modu).
  - `capswarning`: Caps Lock uyarısı.
  - `countdown`: Başlangıç geri sayımı.
- **Tercihler (`preferences` / `Sprite#454`):**
  - `fullscrcb` (tam ekran tercihi), `averagewordlength` (ortalama kelime uzunluğu).
  - `showmisssymbol` için 10 adet hata sembolü: `♦`, `●`, `▪`, `☺`, `☻`, `▼`, `♥`, `×`, `▒`, `█`.
- **Kullanıcı Yönetimi ve Yerel Kayıt (`SharedObject`):**
  - `SharedObject.getLocal("hotkey_ayarlari")` ile yerel diske (`disk.flush()`) kaydedilir.
  - Genel alanlar: `usedbefore`, `fsflag`, `fullscr`, `usercount`.
  - Kullanıcı nesnesi (`_root.disk.data.user[i]`): `username`, `isactive`, `keyboard` (`"f"` veya `"q"`), `lastlesson`, `togglebackspace`, `toggleallowmiss`, `toggleshowmiss`, `showmisssymbol`.
  - Kullanıcı adı kısıtı (`Sprite#544`): `"A-Z a-z0-9İıöçşğüÖÇŞĞÜ_:.,;?*()-+*/!'$%&="`.
- **Sistem Komutları ve Bağlantılar:**
  - `FSCommand:trapallkeys` (`true`), `FSCommand:fullscreen` (`true`), `FSCommand:quit`.
  - Bağlantı: `http://muratsalma.cjb.net`.

---

## 5. Arayüz Düzeni ve `800x600` Sahne Koordinatları

### Canlı Gözlemlenen Ekranlar (Windows Üzerinde)
- **Açılış Ekranı (`splash`):** Tam ekranda 4:3 oranında ortalanmış (`#596780` kenarlıklı) açık mavi-gri degrade zemin, sağ tarafta eğik klavye illüstrasyonu, ortada `7Seven` logosu ve `HOTKEY_`, sağ altta *"Geçmek için tıklayın"*.
- **Kullanıcı Seçim Ekranı (`users`):** Sol üstte 5 dairesel parlak gri buton (`+` Kullanıcı ekle, `-` Kullanıcı sil, Tam ekran, `?` Yardım, `X` Çıkış); ortada *"Başlamak için kullanıcı adınıza tıklayın"* ve altında degrade mavi-gri kullanıcı çubukları (ör. `sabri`); sağda `7Seven HOTKEY v0.95 Beta`.
- **Diyaloglar (`dialogs`):** Açık mavi-gri degrade kart, solda ikon (kırmızı `X` veya sarı ünlem), ortada mesaj metni, altta yeşil onay (`✓`) ve kırmızı iptal (`✗`) butonları.

### Ana Çalışma Ekranı Eleman Konumları (`PlaceObject2` Koordinatları)
| Bölge | Örnek Adı (`name`) | Konum (`x, y`) | Açıklama |
| :--- | :--- | :--- | :--- |
| Üst Araç Çubuğu | `openbut` | `27.8, 27.8` | Ders aç |
| Üst Araç Çubuğu | `speedtestbut` | `84.2, 27.8` | Hız testi |
| Üst Araç Çubuğu | `statbut` | `140.7, 27.8` | İstatistikler |
| Üst Araç Çubuğu | `prefbut` | `197.2, 27.8` | Tercihler |
| Üst Araç Çubuğu | `fullscrbut` | `253.6, 27.8` | Tam ekran |
| Üst Araç Çubuğu | `helpbut` | `310.1, 27.8` | Yardım |
| Üst Araç Çubuğu | `logoffbut` | `366.5, 27.8` | Kullanıcı değiştir / oturum kapat |
| Üst Araç Çubuğu | `exitbut` | `422.9, 27.8` | Çıkış |
| Üst Bilgi | `lessoninfo` | `11.3, 73.9` | Aktif ders başlığı |
| Üst Bilgi | `sessionusername` | `420.9, 72.3` | Aktif kullanıcı adı |
| Yazım Alanı | `startbut` | `36.5, 140.2` | Başlat butonu |
| Yazım Alanı | `stopbut` | `36.5, 197.2` | Durdur butonu |
| Yazım Alanı | `sampletext` | `72.4, 132.3` | Örnek metin satırı |
| Yazım Alanı | `inputtext` | `72.4, 179.6` | Kullanıcı giriş alanı |
| Yazım Alanı | `countdown` | `394.6, 164.9` | Geri sayım |
| Yazım Alanı | `capswarning` | `400.0, 221.7` | Caps Lock uyarısı |
| Alt Seçenekler | `hidetext` | `71.5, 213.8` | Yazıyı gizle |
| Alt Seçenekler | `togglebackspace` | `217.4, 213.8` | Backspace aç/kapa |
| Alt Seçenekler | `toggleallowmiss` | `366.8, 213.8` | Hataya izin ver |
| Alt Seçenekler | `toggleshowmiss` | `494.9, 213.8` | Hatayı göster |
| Alt Bölüm | `speedometer` | `127.3, 351.6` | İbreli hız göstergesi |
| Alt Bölüm | `keyboard` | `249.2, 256.5` | F/Q sanal klavye |
| Modaller | `preferences` | `400.0, 300.0` | Tercihler penceresi |
| Modaller | `postlessonreport` | `400.0, 300.0` | Ders sonu raporu |
| Modaller | `opendialog` | `29.9, 30.2` | Ders seçme penceresi |

---

## 6. Henüz Görsel Olarak İncelenemeyen Kısımlar

- `sabri` kullanıcısı seçildikten sonraki **ana çalışma ekranı**, **ders açma penceresi**, **tercihler penceresi**, **hız testi** ve **ders sonu raporu** ekranları canlı olarak görüntülenememiştir (komut ortamı ile masaüstü oturumu izole olduğu için).
- Bu ekranların görsel stilleri, renk tonları ve ikon detayları için ekran görüntüsü paylaşılması veya yeni arayüzde yukarıdaki koordinat ve bileşen haritasının referans alınması gerekir.
