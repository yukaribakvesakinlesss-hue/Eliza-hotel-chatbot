# Booking.com / Expedia açığı: Yunanistan için karar notu (24 Aralık 2026)

## Sorun
Yunanistan'daki küçük otellerin çoğu Booking.com'a bağımlı. Rakip sistemler (WebHotelier, RezDirect vb.)
Booking/Expedia bağlantısını hazır sunuyor. AXON'da bu bağlantı **canlı değil** (kodda demo adaptörler var,
sertifikalı değil). Bu, satışta en büyük itiraz.

## Bugün yaptığımız (siteye eklendi, hepsi dürüst)
1. Yunanca sayfalarda açıkça yazıyor: "otomatik bağlantı henüz aktif değil".
2. Bugünkü değer anlatılıyor: tüm rezervasyonlar (Booking, Expedia, telefon, WhatsApp) tek takvimde,
   kanal ve komisyon kayıtlı, çift rezervasyon engelli; müsaitlik extranet'ten elle kapatılıyor.
3. Asıl satış argümanı: Suite paketindeki yapay zekâ asistanı **komisyonsuz doğrudan rezervasyon** getirir
   (örnek: %15 komisyonla 400 €'luk konaklamada 60 € otelde kalır; sayı vaadi yok).
4. Kime uygun değil açıkça yazıldı: zaten kanal yöneticisi kullanan, çok kanallı oteller.
   Bu, `kurucu-otel.md` kararıyla aynı: önce kanal yöneticisi olmayan oteller.

## Kalıcı çözüm: Channex (Aşama 2)
Channex, PMS firmalarına satılan sertifikalı bağlantı altyapısı. Booking.com ve Expedia dahil.
Fiyatlar resmi sayfadan doğrulandı (channex.io/pricing, 24.12.2026 okundu, KDV hariç):

| Kalem | Fiyat |
|---|---|
| Platform ücreti | 130 $ / ay (sabit) |
| Otel başına | 7 $ / ay (500+ otelde 6 $, 1.000+ 5 $, 2.000+ 4 $) |
| Kurulum, sertifika ücreti, minimum | Yok |
| Test ortamı (staging) | Ücretsiz, kart gerekmez |
| Sözleşme | Aylık, 30 gün önceden iptal |

Sadece en az bir aktif kanal bağlantısı olan oteller ücretlendirilir.

### Hesap (AXON PMS 79 $ üzerinden)
- 2 otel: Channex 144 $/ay, AXON geliri 158 $/ay → başabaş.
- 5 otel: Channex 165 $/ay, AXON geliri 395 $/ay.
- 20 otel: Channex 270 $/ay, AXON geliri 1.580 $/ay.
Sonuç: **2. bağlı otelden itibaren** maliyet karşılanıyor.

### Gerekli iş (teknik, tarih vermiyoruz)
1. Channex staging hesabı açmak (ücretsiz).
2. PMS'e fiyat planı ve kısıtlama (min. gece, kapalı tarih) eklemek. Şu an yok (`PRODUCTION_READINESS.md`).
3. AXON → Channex: müsaitlik ve fiyat gönderimi. Channex → AXON: rezervasyon alımı (mevcut imzalı webhook temel olabilir).
4. Channex sertifika testi, sonra otelin Booking/Expedia hesabından yetki.
Bu bitene kadar sitede ve maillerde "bağlantı var" denmez.

## Önerim
1. Şimdi: Yunanistan'da kanal yöneticisi kullanmayan otellere odaklan (sitede motor yok, sadece Booking linki / WhatsApp).
2. İlk 2 ücretli otel imzalanınca Channex staging'e başla (riski yok, ücretsiz).
3. Sertifika tamamlanınca Enterprise'daki "bağlantı" satırı ve Yunanca sayfalar güncellenir.

**Karar sizin:** Channex staging çalışmasına şimdi mi, ilk 2 ücretli otelden sonra mı başlayalım?
