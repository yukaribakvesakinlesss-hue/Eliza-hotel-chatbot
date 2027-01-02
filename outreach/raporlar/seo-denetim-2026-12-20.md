# AXON SEO denetimi ve büyüme planı

**Tarih:** 20 Aralık 2026 · **Site:** https://axonaisystems.com
**Hedef:** nitelikli organik trafik ve **demo talebi**; ziyaretçi sayısı tek başına hedef değil.

## Okuma rehberi

- **[DOĞRULANDI]:** bu denetimde ölçüldü ya da görüldü (komut çıktısı, Lighthouse, canlı HTML).
- **[HİPOTEZ]:** mantıklı bir tahmin ama veriyle doğrulanmadı.
- **Rakamlar:** arama hacmi, sıralama, trafik ve backlink rakamı **yoktur**. Bu verileri gösteren bir aracımız henüz bağlı değil; uydurulmadı.
- **Öncelik:** P1 = bu hafta, yüksek etki · P2 = bu ay · P3 = sırası gelince.
- **Onay:** sitenin geneline dokunan her değişiklik önce önizlemede gösterilir, onayınla canlıya alınır.

## 1. Özet

| Alan | Durum | Not |
|---|---|---|
| Taranabilirlik ve dizine ekleme | İyi | 200 durum kodları, canonical, sitemap (15 URL), robots doğru. Ana sayfa Google'da. |
| Teknik SEO puanı (Lighthouse, mobil) | 100 / 100 | Ana sayfa ve fiyat rehberi [DOĞRULANDI] |
| Hız | Rehberler çok iyi, ana sayfa orta | Ana sayfa performans 67, rehber 98 [DOĞRULANDI, laboratuvar ölçümü] |
| Dönüşüm | **Zayıf nokta** | Ana sayfadaki demo sohbeti hata veriyordu (düzeltildi, canlıya alınmayı bekliyor). Ölçüm aracı yok. |
| Türkçe görünürlük | **En büyük fırsat** | Ana sayfanın Türkçesi Google'a görünmüyor (madde P1-2) |
| Güven (E-E-A-T) | Zayıf | Hakkımızda sayfası, kurucu bilgisi ve şirket bilgisi yok |
| Backlink | Bilinmiyor | Ölçüm aracı yok; tahmin yapılmadı |

## 2. Öncelikli öneriler

### P1-1 · Ana sayfadaki demo sohbeti çalışmıyor
- **URL:** https://axonaisystems.com/ ("Canlı demo" bölümü)
- **Sorun:** Sohbet açılınca JavaScript hatası çıkıyor ve ilk mesaj görünmüyor. Ziyaretçi demoyu deneyemiyor.
- **Kanıt [DOĞRULANDI]:** Lighthouse konsol hatası `ReferenceError: bubble is not defined (app.js:376)`. Hata, 20 Aralık'taki hero değişikliğimde bir yardımcı fonksiyonun silinmesinden kaynaklandı.
- **Uygulama:**
  1. Fonksiyon geri eklendi (yapıldı, kodda).
  2. Önizlemede test edildi: mesaj gönderildi, cevap geldi, hata yok.
  3. **Canlıya alma: onayını bekliyor.**
- **Beklenen etki:** demo deneyen ziyaretçinin demo talebine dönmesi. Doğrudan dönüşüm etkisi.
- **Doğrulama:** canlıda konsol hatası kalmamalı; sohbete mesaj yazınca cevap gelmeli.

### P1-2 · Ana sayfanın Türkçesi Google'a görünmüyor
- **URL:** https://axonaisystems.com/
- **Sorun:** Sayfa İngilizce yükleniyor (`<html lang="en">`). Türkçe metin, tarayıcı dili Türkçe olan ziyaretçide JavaScript ile sonradan değiştiriliyor. Google çoğunlukla ABD'den, İngilizce ayarla tarar; Türkçe içeriği görmez. Türkçe aramalarda ana sayfa yerine yalnızca rehber sayfaları yarışıyor.
- **Kanıt:**
  - [DOĞRULANDI] Canlı HTML `lang="en"`. Türkçe metin yalnızca `data-tr` özelliklerinde duruyor. `app.js` dili `localStorage` ya da `navigator.language` ile seçiyor.
  - [DOĞRULANDI, Google Search Central] "Yerel ayara uyarlanan sayfalar" belgesine göre Googlebot dil başlığı göndermez; her dil için ayrı URL ve `hreflang` önerilir.
- **Uygulama:**
  1. Aynı tasarımla, sunucuda Türkçe üretilen bir `/tr` sayfası oluştur (`lang="tr"`). Derleme sırasında `data-tr` metinleri HTML'e yazılır; yeni tasarım yapılmaz.
  2. `/` ve `/tr` sayfalarına karşılıklı `hreflang` (`en`, `tr`, `x-default` → `/`) ekle.
  3. Dil düğmesini `/tr` ↔ `/` geçişi yapacak şekilde bağla.
  4. Türkçe rehberlerdeki "Ana sayfa" bağlantılarını `/tr`'ye çevir.
  5. Sitemap'e `/tr` ekle, Search Console'da dizine eklenmesini iste.
- **Öncelik:** P1 · **Efor:** orta (1 gün) · **Onay gerekir** (sitenin geneline dokunur).
- **Beklenen etki [HİPOTEZ]:** "otel yönetim sistemi", "butik otel programı" gibi Türkçe genel aramalarda ana sayfanın da yarışabilmesi.
- **Doğrulama:** Search Console → URL denetimi → `/tr` → "Taranan sayfayı göster" ile Türkçe HTML görünmeli. 2–4 hafta sonra Performans'ta `/tr` gösterimleri izlenir.

### P1-3 · Dönüşümler ölçülmüyor
- **URL:** sitenin tamamı
- **Sorun:** Sitede analiz aracı yok. Formdan gelen demo talebinde ziyaretçinin hangi sayfadan ve hangi kaynaktan (Google, mail, WhatsApp) geldiği kaydedilmiyor. SEO'nun para getirip getirmediğini göremeyiz.
- **Kanıt [DOĞRULANDI]:**
  - Canlı HTML'de gtag, GA4 ya da Vercel Analytics betiği yok (`AXON_GA4` boş).
  - `api/contact.js` formda yalnızca dil alanını saklıyor; giriş sayfası ve yönlendiren (referrer) bilgisi yok.
- **Uygulama:**
  1. Forma gizli alanlar ekle: ilk giriş sayfası, yönlendiren site, `utm_source`. CRM'e ve bildirim mailine yazılsın. Kişisel veri değildir.
  2. Ölçüm aracı seçimi:
     - **(a) Vercel Web Analytics:** çerezsiz, kurulumu kolay.
     - **(b) GA4:** mevcut çerez onay bandıyla çalışır, senden bir ölçüm kimliği (G-XXXX) gerekir. Bu kimlik gizli değildir.
  3. Search Console'u rapora bağla:
     - **Seçenek 1:** Supermetrics bağlantısı. Senin tıklaman gerekir; ücretli olabilir, ücretini kontrol et.
     - **Seçenek 2:** her pazartesi Performans ekranının görüntüsünü göndermen.
- **Öncelik:** P1 · **Efor:** düşük · **Onay gerekir.**
- **Beklenen etki:** hangi sayfanın demo getirdiğini görmek; kararları veriye dayandırmak.
- **Doğrulama:** bir test formu gönderilir; bildirim mailinde "Giriş sayfası: /otel-programi-fiyatlari, Kaynak: google" gibi satırlar görünmeli.

### P1-4 · Ana sayfadan yeni rehberlere bağlantı yok
- **URL:** https://axonaisystems.com/ → /pms-nedir, /otel-programi-fiyatlari, /ucretsiz-otel-programi, /en/guides
- **Sorun:** Sitenin en güçlü sayfası rehberlere yalnızca altbilgideki tek bir `/rehber` bağlantısıyla bağlanıyor. Yeni fiyat ve "PMS nedir" sayfaları ana sayfadan hiç bağlantı almıyor. İngilizce rehberlere İngilizce ana sayfadan bağlantı yok.
- **Kanıt [DOĞRULANDI]:** canlı ana sayfa HTML'inde rehber bağlantısı sayısı 1 (`/rehber`).
- **Uygulama:**
  1. Paketler bölümünün altına küçük bir "Otel yönetimi rehberleri / Guides" şeridi ekle: 3 bağlantı, dil seçimine göre TR ya da EN. Mevcut kart stiliyle yapılır, yeni tasarım yok.
  2. SSS'deki fiyat cevabına `/otel-programi-fiyatlari` bağlantısı ekle.
- **Öncelik:** P1 · **Efor:** düşük · **Onay gerekir** (ana sayfa).
- **Beklenen etki [HİPOTEZ]:** yeni sayfaların daha hızlı taranması ve daha güçlü görünmesi; ziyaretçinin fiyat sorusuna tek tıkla ulaşması.
- **Doğrulama:** canlı HTML'de bağlantılar görünür; Search Console → Bağlantılar → "İç bağlantılar" raporunda sayfalar listelenir.

### P2-1 · Ana sayfada JavaScript yükü yüksek (3D animasyon)
- **URL:** https://axonaisystems.com/
- **Sorun:** Mobil laboratuvar ölçümünde ana iş parçacığı uzun süre meşgul. Telefonlarda dokunmaya geç tepki (INP) riski var.
- **Kanıt [DOĞRULANDI, laboratuvar]:**
  - Lighthouse mobil: performans 67, TBT 5.610 ms, LCP 2,2 sn, CLS 0.
  - JS açılış süresinin büyük kısmı `synapse.js` (3D sahne, three.js 135 KB, jsDelivr'den) kaynaklı.
  - **[HİPOTEZ]** Ölçüm ekran kartı olmayan bir sunucuda yapıldı; gerçek telefonlarda süre daha kısa olabilir. Gerçek kullanıcı verisi (CrUX) için site henüz yeterli trafiğe sahip değil.
- **Uygulama:**
  1. 3D sahneyi sayfa yüklendikten ve tarayıcı boşa çıktıktan sonra başlat (`requestIdleCallback`).
  2. Düşük güçlü cihazlarda (`deviceMemory` < 4, `prefers-reduced-motion`, `saveData`) 3D yerine aynı görünümde sabit bir görsel göster.
  3. three.js'i kendi sunucumuzdan ver (üçüncü taraf bağlantısını kaldırır).
- **Öncelik:** P2 · **Efor:** orta · **Onay gerekir** (görsel davranış değişir; tasarım aynı kalır).
- **Beklenen etki:** daha hızlı tepki veren ana sayfa; Core Web Vitals'ta "İyi" sınıfında kalmak.
- **Doğrulama:** Lighthouse mobil TBT < 300 ms. 28 gün sonra Search Console → Önemli Web Verileri raporu.

### P2-2 · Güven sinyalleri (E-E-A-T) eksik
- **URL:** yeni `/hakkimizda` ve `/en/about`; rehberlerin tamamı
- **Sorun:** Ziyaretçi ve Google, AXON'un arkasında kimin olduğunu göremiyor: kurucu adı, şirket bilgisi, adres ya da ekip yok. Rehberlerde yazar ve güncelleme tarihi yok. Bir yazılım satın alırken güven belirleyicidir.
- **Kanıt [DOĞRULANDI]:**
  - Sitede hakkımızda sayfası yok. Organizasyon bilgisinde yalnızca "İstanbul" ve e-posta/telefon var.
  - Tek bir müşteri yorumu (Hotel Eliza) var.
- **Uygulama:**
  1. `/hakkimizda` sayfası: kim olduğumuz, kurucu (gerçek ad ve fotoğraf, **senden**), şirket unvanı ve vergi bilgisi (varsa), veri güvenliği özeti (Frankfurt, günlük yedek), Booking/Expedia konusundaki dürüst durum, iletişim.
  2. Rehberlere "Hazırlayan: AXON ekibi · Son güncelleme: tarih" satırı ve JSON-LD'de `dateModified` ekle.
  3. Hotel Eliza ile kısa bir vaka yazısı: ne değişti, gerçek ifadelerle. **Uydurma rakam yok; yalnızca otelin onayladığı bilgiler.**
- **Öncelik:** P2 · **Efor:** düşük (bilgi senden gelince) · **Onay gerekir.**
- **Beklenen etki:** daha yüksek dönüşüm oranı; Google'ın kalite değerlendirmesinde güven.
- **Doğrulama:** sayfa canlıda; Zengin Sonuçlar Testi'nde Organization ve Article verisi hatasız.

### P2-3 · İçerik boşlukları (arama niyetine göre)
- **Kanıt [DOĞRULANDI]:** Google Türkiye otomatik tamamlama önerileri (20 Aralık).
  - "otel programı" → "ücretsiz, excel, elektra, opera, adonis, hms, fidelio, rmos, amonra"
  - "kbs bildirimi" → "nedir, nasıl yapılır, yapmama cezası, jandarma kbs bildirimi"
  - "otel yönetim" → "sistemi, programları, yazılımı"
  - "pms otel" → "programı, nedir, yönetim sistemi"
  - Bunlar arandığını gösterir, **ne kadar arandığını göstermez.**
- **[HİPOTEZ]** "otel programı" aramalarında büyük ve bilinen markalar öne çıkıyor; doğrudan yarışmak zor. Bizim alanımız: küçük ve butik tesis, açık fiyat, telefondan kullanım.
- **Uygulama (haftada en fazla 1–2 sayfa; her biri özgün bilgi taşımalı, toplu yapay içerik yok):**
  1. `/otel-programi` başlığına "otel yönetim sistemi" ifadesini doğal biçimde ekle (başlık ve ilk paragraf). Efor çok düşük.
  2. "Booking'de oda nasıl kapatılır? Çift satışı önlemek için adım adım". Gerçek panel adımları ve ekran görüntüsüyle; ekran görüntülerini birlikte çekeriz.
  3. "Channel manager nedir? Küçük otel için gerekli mi?" (TR). Dürüst cevap: bazen gerekmez.
  4. "KBS bildirimi yapmama cezası" konusu **yalnızca resmî kaynaktan (1774 sayılı Kanun ve ilgili yönetmelik) alıntıyla** yazılır. Doğrulanmamış ceza rakamı yazılmaz. Hukuki konu olduğu için önce senin onayın.
  5. İngilizce: "guesthouse management software" ve "villa management software" (Bali ziyaretlerine destek). Yalnızca gerçek farklılıklar varsa ayrı sayfa; yoksa mevcut sayfaya bölüm.
- **Öncelik:** P2 · **Efor:** sayfa başına orta.
- **Beklenen etki [HİPOTEZ]:** uzun kuyruklu, satın almaya yakın aramalarda görünürlük.
- **Doğrulama:** Search Console → Performans → Sorgular; sayfa bazında gösterim, tıklama ve demo talebi.

### P2-4 · Özel 404 sayfası yok
- **URL:** var olmayan her adres (ör. /olmayan-sayfa)
- **Sorun:** Ziyaretçi düz bir "NOT_FOUND" yazısı görüyor ve siteden çıkıyor.
- **Kanıt [DOĞRULANDI]:** `curl` → 404, 79 bayt, Vercel'in varsayılan metni.
- **Uygulama:** sitenin tasarımında `404.html`: "Sayfa bulunamadı" + Ana sayfa, Rehber ve Demo bağlantıları. Durum kodu 404 kalır.
- **Öncelik:** P2 · **Efor:** çok düşük · **Onay gerekir.**
- **Doğrulama:** `curl` 404 kodu ve AXON tasarımlı sayfa.

### P2-5 · Google İşletme Profili
- **Sorun [HİPOTEZ]:** profil olup olmadığı bilinmiyor.
- **Uyarı [DOĞRULANDI, Google kuralları]:** İşletme Profili, müşteriyle yüz yüze görüşülen gerçek bir adres ya da hizmet bölgesi gerektirir. Yalnızca çevrimiçi hizmet veren işletmeler uygun olmayabilir. **Sahte adres kullanılmamalı.**
- **Uygulama:** gerçek bir ofis ya da hizmet bölgesi varsa profil açılır, siteye bağlanır. Yoksa bu adım atlanır.
- **Öncelik:** P2 · **Efor:** düşük (senin hesabınla).

### P3-1 · Engellenmiş ama "noindex" taşıyan sayfalar
- **URL:** /panel, /drop
- **Sorun:** İki sayfada da `noindex` var, ama robots.txt bu sayfaları engellediği için Google `noindex` etiketini göremez. Dışarıdan bağlantı alırlarsa adresleri içeriksiz olarak dizine girebilir.
- **Kanıt [DOĞRULANDI]:**
  - robots.txt `Disallow: /drop`, `/panel`.
  - Sayfalarda `meta robots noindex`.
  - Google'ın belgesine göre engellenen sayfada `noindex` okunmaz.
- **Uygulama:** robots.txt'ten bu iki satırı kaldır, `noindex` kalsın. `/panel` zaten giriş istiyorsa risk yok.
- **Öncelik:** P3 · **Efor:** çok düşük · **Onay gerekir** (robots değişikliği).

### P3-2 · Bağlantıların ayırt edilmesi (erişilebilirlik)
- **URL:** rehberlerdeki fiyat kutusu ve "İlgili rehberler" bağlantıları
- **Kanıt [DOĞRULANDI]:** Lighthouse erişilebilirlik 95, "Links rely on color".
- **Uygulama:** bu bağlantılara alt çizgi ekle.
- **Öncelik:** P3 · **Efor:** çok düşük.

### P3-3 · Sitemap'te `lastmod` her derlemede değişiyor
- **Sorun:** Bütün sayfaların tarihi her derlemede bugüne çekiliyor. Google, güvenilmeyen `lastmod` değerini yok sayar.
- **Kanıt [DOĞRULANDI]:** `build.py` tüm URL'lere derleme tarihini yazıyor.
- **Uygulama:** her sayfanın tarihi içeriği gerçekten değiştiğinde güncellensin (içerik özetine göre).
- **Öncelik:** P3 · **Efor:** düşük.

### P3-4 · Backlink (doğal bağlantı) çalışması
- **Durum:** backlink verisi yok (Ahrefs ve Similarweb bağlı değil). **Rakam verilmedi.**
- **Sürdürülebilir yollar (satın alınmış ya da spam bağlantı yok):**
  1. Yazılım dizinlerinde ücretsiz üretici profili (ör. Capterra, GetApp, G2). Gerçek bilgilerle.
  2. Müşteri otellerin sitesinde, **onay alarak**, "Rezervasyon sistemi: AXON PMS" bağlantısı.
  3. Turizm ve otelcilik dernekleri ile yerel girişimcilik topluluklarında gerçek katkı (rehber paylaşımı).
  4. Bali'de konuştuğun işletmelerle ortak içerik (ör. "Canggu'da küçük villa işletmek").
- **Öncelik:** P3, sürekli.

## 3. Ölçmemiz gereken asıl göstergeler (KPI)

| Gösterge | Neden | Kaynak |
|---|---|---|
| Organik kaynaklı demo talebi | Asıl hedef: para | Form + giriş sayfası alanı (P1-3) |
| Rehberlerden WhatsApp ve demo tıklaması | Satın alma niyeti | Analiz aracı (P1-3) |
| Markasız sorgularda gösterim ve tıklama | Görünürlüğün büyümesi | Search Console |
| Dizine eklenen sayfa sayısı | Taranabilirlik sağlığı | Search Console → Sayfa sayısı |
| Önemli Web Verileri | Hız ve deneyim | Search Console + Lighthouse |

Toplam ziyaretçi sayısı tek başına başarı ölçüsü değildir.

## 4. Çalışma düzeni

### Günlük (senin için 5 dakika)
1. Formdan ya da WhatsApp'tan gelen her demo talebine **1 saat içinde** cevap ver. En değerli SEO işi budur.
2. Search Console'dan "sorun bulundu" e-postası geldiyse bana ilet.
3. Bali ziyaretinde konuştuğun her otelin adını ve sorusunu bana yaz. Bunlar yeni rehber konuları olur.

SEO'da günlük sıralama takibi gereksizdir; günlük değişimler gürültüdür.

### Haftalık (her pazartesi, benim)
1. Teknik kontrol: bütün URL'lerin durum kodları, sitemap, konsol hataları, 3 sayfada Lighthouse.
2. Search Console verisi (bağlantı ya da senin ekran görüntün): sorgular, sayfalar, tıklama oranı.
3. Kısa Türkçe rapor: ne değişti, ne işe yaradı, bu haftanın 1–2 işi.
4. Önerilen içerik ya da düzeltme önizlemede hazırlanır, onayınla canlıya alınır.

### Aylık (ayın ilk pazartesi)
1. Sorgu ve sayfa bazında 28 günlük karşılaştırma.
2. Hangi rehber demo getirdi, hangisi getirmedi; zayıf sayfayı ya güçlendirmek ya da birleştirmek.
3. Gelecek ayın içerik planı (en fazla 4–6 sayfa).
4. Önemli Web Verileri ve dizine ekleme sağlığı.

## 5. İlk 30 gün planı

| Hafta | İş |
|---|---|
| 21–27 Aralık | P1-1 sohbet düzeltmesi canlıya · P1-3 ölçüm ve form kaynak alanı · P1-4 ana sayfa bağlantıları · P2-4 404 sayfası |
| 28 Aralık–3 Ocak | P1-2 `/tr` Türkçe ana sayfa · ilk Search Console verisinin okunması |
| 4–10 Ocak | P2-2 Hakkımızda sayfası · P2-3 ilk yeni rehber (Booking'de oda kapatma) |
| 11–20 Ocak | P2-1 3D animasyon optimizasyonu · ilk aylık strateji raporu |

## 6. Bu denetimde neler yapılmadı (dürüst sınırlar)
- **Arama hacmi, sıralama, trafik ve backlink rakamları:** araç yok, verilmedi.
- **Rakip analizi:** yalnızca otomatik tamamlamada görünen marka adlarıyla sınırlı. Rakip sitelerin trafiği tahmin edilmedi.
- **Gerçek kullanıcı hız verisi (CrUX):** yok. Hız ölçümleri laboratuvar ölçümüdür.
- **Google PageSpeed API:** günlük kotası dolu olduğu için Lighthouse yerelde çalıştırıldı.
