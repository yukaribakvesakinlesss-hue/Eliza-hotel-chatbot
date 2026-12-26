# Otel kampanyası (Aşama 1, Channex'siz)

> İç not: "kurucu otel" yalnızca bu dosyadaki iç çalışma adıdır; dışarıda kullanılmaz.

Karar (10 Aralık 2026): Channex'e geçmeden önce 3–5 "kurucu otel" ile anlaşılır.
Hedef: **kanal yöneticisi kullanmayan küçük oteller ve pansiyonlar.**
Satılan ürün: AXON PMS. Booking/Expedia bağlantısı "yakında" olarak anlatılır, "var" denmez.

## Kime yazıyoruz (A: doğru otel)

Uygun otel:
- 5–25 oda, sahibi veya ailesi tarafından işletiliyor.
- Sitesinde kendi rezervasyon motoru yok. Ya Booking.com linki veriyor ya da "WhatsApp / telefon ile rezervasyon" diyor.
- Rezervasyonun önemli kısmı telefon, WhatsApp, Instagram ya da acenteden geliyor.
- Türkiye. Kurulumu ve eğitimi Türkçe, telefonla ya da yerinde yapabiliyoruz.

Uygun olmayan otel (şimdilik):
- Sitesinde HotelRunner, Reseliva, istbooking, rezervasyonal, SiteMinder, SabeeApp, SynXis gibi bir motor var.
  Bunlar zaten bir kanal yöneticisine para ödüyor. Aşama 2'de (Channex ile) yazılır.
- Zaten bir PMS kullanıyor (örn. Hanedan Hotel: TroyPMS).

## Mevcut 50 otelin taraması

Yöntem: Her otelin ana sayfası indirildi, bilinen rezervasyon motoru ve kanal yöneticisi adları
ile dış rezervasyon linkleri arandı. Sadece ana sayfaya bakıldı. JavaScript ile yüklenen motorlar
görünmeyebilir, bu yüzden "aday" listesi ilk telefonda doğrulanmalı.

### Türkiye: aday (motor bulunamadı)

| Otel | Yer | Bulgu | Not |
|---|---|---|---|
| Alaçatı Taş Otel | Alaçatı | Sadece Booking.com ve Hotels.com linki var, WhatsApp var | **En güçlü aday** |
| Taşkonaklar | Uçhisar | Motor yok, WhatsApp var | Aday |
| Nişanyan Otel | Şirince | Motor yok, WhatsApp var | Aday |
| Assos Alarga | Assos | Motor yok | Aday |
| Biber Evi | Assos | Site okunamadı | Telefonda doğrula |
| Kelebek Cave Hotel | Göreme | Motor görünmüyor, kardeş otellere link var | Grup olabilir (birden fazla otel = fırsat) |
| Sultan Cave Suites | Göreme | Motor görünmüyor, aynı kardeş otel linkleri | Kelebek ile aynı grup olabilir |
| Alavya | Alaçatı | Motor görünmüyor | Üst segment, büyük ihtimalle bir sistemi var |
| Ottoman Cave Suites | Kapadokya | Site okunamadı | Telefonda doğrula |

### Türkiye: şimdilik değil (motor/kanal yöneticisi var)

| Otel | Bulunan sistem |
|---|---|
| Hotel Amira, Kybele Hotel | istbooking |
| Hotel Nena | rezervasyonal.com |
| Hanedan Hotel | TroyPMS (zaten PMS var) |
| Kaş Aphrodite, Anatolian Houses, Sacred House | HotelRunner |
| Hotel Ibrahim Pasha | HotelRunner + iHotelier |
| Kayakapı, Gamirasu, Kısmet Cave, Kale Konak, Hezen, Cappadocia Cave House | Reseliva |
| Ariana Lodge | SiteMinder (TheBookingButton) |
| Villa Mahal, Hotel Empress Zoe | SabeeApp |
| Museum Hotel | SynXis |

### Yurt dışı (Aşama 1'de öncelik değil)

Yunanistan ve Portekiz otellerinin çoğunda WebHotelier, RezDirect, GuestCentric, D-EDGE gibi
motorlar var. Motor bulunmayanlar (Ionian Blue, Hotel Kalypso) sonraya bırakıldı: kurulum ve
destek uzaktan ve İngilizce olacağı için kurucu otel aşamasına uygun değil.

**Sonuç:** Mevcut listeden 4–9 Türk aday çıkıyor. Kurucu otel için yeterli, ama yedek gerekli.
Bir sonraki adım: kanal yöneticisi olmayan küçük Türk otelleri ve pansiyonlarından (Ayvalık,
Bozcaada, Assos, Şirince, Kaş, Kapadokya, Datça) 20–30 yeni aday toplamak.

## Genişletilmiş tarama (11 Aralık 2026)

12 bölgede (Bozcaada, Cunda, Ayvalık, Şirince, Datça, Kaş, Akyaka, Kaleiçi, Safranbolu, Gökçeada,
Çıralı, Selimiye/Bozburun, Assos, Kayaköy, Mustafapaşa, Gümüşlük) ~115 küçük otel adı toplandı.
Kendi sitesi bulunan 32 otel tarandı.

- **Uygun (A):** 13 yeni otel + eski listeden 6 = **19 aday** → `leads-kurucu.csv`
- **Şimdilik değil:** Reseliva (Bezirhane, Pietra, Sinasos, Bouti, Kaleiçi Otel, Kekik), HotelRunner
  (Ali Barış, Meymune Valide, Liman Gümüşlük), HMS (Şirin Ev, Kaşhan), SabeeApp (Cunda Rooms),
  rezervasyonal (Miamai). Bunlar Aşama 2 (Channex) listesi.
- **Elenen:** Siteleri ele geçirilmiş ya da başka firmaya ait çıkanlar (Dantel Pansiyon, Sun Shine, Yüksel, Akasya).

Bulgu: Küçük Türk otellerinin önemli kısmı zaten Reseliva veya HotelRunner kullanıyor. Kanal
yöneticisi olmayan oteller daha küçük, çoğu e-posta yerine WhatsApp ile çalışıyor. Bu yüzden
A3 otellere ilk temas WhatsApp/telefonla yapılmalı.

## Otele göre fiyat

Aynı fiyat herkese pahalı ya da ucuz gelir. Fiyat **oda sayısına** ve **sezona** göre belirlenir.

Oda sayısına göre kademe yok; tek fiyat listesi, üç paket (sunumda tek sayfa):

| Paket | İçerik | Kurulum (bir kez) | Lisans | Bakım ve destek | Aylık toplam |
|---|---|---|---|---|---|
| Başlangıç | PMS: rezervasyon, oda panosu, check-in/out, housekeeping, misafir hesabı, raporlar (asistan yok) | 100 $ | 59 $ | 20 $ | **79 $** |
| **AXON PMS Otel Yönetim Paketi** (önerilen) | PMS'in tamamı + kişisel WhatsApp asistanı (7/24, misafirin dilinde) + e-posta otomatik cevap + tek gelen kutusu + CRM | 100 $ | 109 $ | 20 $ | **129 $** |
| Kurumsal | Otel Yönetim Paketi + birden fazla tesis, özel entegrasyonlar, öncelikli destek; Booking.com/Expedia (Channex) kanallar onaylayınca | yazılı teklif | 330 $ | 20 $ | **350 $** |

**Ek paket · Reklam (her pakete eklenebilir):** 30 $/ay yönetim + 100 $ kurulum; reklam bütçesi (Google/Meta) otelden.
Google ve Instagram reklamıyla misafir doğrudan otelin sitesinden rezervasyon yapar; Booking/Expedia komisyonu ödenmez
(ödeme altyapısı ücreti olabilir).

Tahmini otel başına aylık maliyet: Başlangıç ~10 $, Otel Yönetim ~25 $ (WhatsApp + yapay zekâ ölçülmedi), Kurumsal ~58 $ ve üzeri (5 Channex otelinde; entegrasyonlara göre artar).
Tahmini kâr: ~59 $, ~94 $, ~131 $. Piyasa: yerli PMS 23–35 $, yabancı PMS 15–110 $, PMS + kanal 109–220 $,
yapay zekâlı WhatsApp asistanı tek başına 100–360 $.

**Sezonluk otel kuralı:** Kışın kapanan otel (Bozcaada, Datça, Çıralı, Assos'ta çok yaygın) kapalı
aylarda sadece **10 $/ay** "bekleme" ücreti öder, lisans dondurulur, veriler korunur. Böylece otel
çalışmadığı aylar için para ödediğini düşünmez.

**Yıllık peşin ödeme:** 12 ay yerine 10 ay ücreti.

Neden bu fiyatlar mantıklı:
- Sabit giderimiz ayda ~60 $. Karışık 5 otel (2 pansiyon + 3 butik) ayda ~285 $ getirir.
- Otel başına ek maliyetimiz Aşama 1'de neredeyse sıfır. Aşama 2'de otel başına 7 $ (Channex).
- 8 odalı bir pansiyon için 39 $, gecelik bir oda fiyatından az. Satışta bu karşılaştırma kullanılır.

## Görüşmede pazarlık payı (yalnızca gerekirse)

Dışarıya hiçbir yerde "ilk 5 otel", "kurucu otel" ya da "yeni başladık" izlenimi veren ifade kullanılmaz
(e-posta, WhatsApp, sunum, telefon). Otel fiyatı pahalı bulursa telefonda şunlar teklif edilebilir:
- Kurulum ücretinde indirim (kurulum her otelde 100 $; en fazla yarı fiyat, 50 $).
- Aylık ücret 12 ay boyunca sabit (kur artışı yansıtılmaz).
- Yıllık peşin ödemede 12 ay yerine 10 ay ücret.

E-postada rakam ve "ücretsiz" kelimesi yazılmaz (spam filtresi ve ısındırma kuralları).
Rakamlar telefonda veya demoda söylenir.

## E-posta şablonu (Türkçe)

**Konu:** {Otel adı} – rezervasyon defteri

```
Merhaba {Otel adı} ekibi,

{Otele özgü doğru bir cümle: ör. "Alaçatı'daki 130 yıllık taş konağınızın sitesini inceledim, misafirlerin size WhatsApp'tan ve Booking üzerinden ulaştığını gördüm."}

Bir sorum var: telefondan, WhatsApp'tan ve Booking'den gelen rezervasyonları şu an nerede takip ediyorsunuz? Defter, Excel ya da birkaç ayrı ekran mı?

AXON PMS, küçük ve butik oteller için sade bir otel yönetim sistemidir. Tüm rezervasyonlar tek bir oda panosunda görünüyor, aynı oda iki kez satılamıyor, misafir çıkınca oda otomatik "temizlenecek" olarak kat görevlisine düşüyor. Odalarınızı ve fiyatlarınızı sisteme biz giriyoruz.

Kendi odalarınızla 15 dakikalık bir ekran paylaşımı yapabilir miyim? Bu hafta size uygun bir saat var mı?

Saygılarımla,
Gülcan
AXON Systems
https://axonaisystems.com

Bu e-postayı otelinizin sitesinde yayınlanan adrese gönderdim. Tekrar yazmamı istemezseniz "çıkar" yazmanız yeterli.
```

## İlk telefon / demo görüşmesinde sorulacaklar

1. Kaç odanız var? Yılın kaç ayı açıksınız?
2. Rezervasyonlarınız nereden geliyor? (Booking, telefon, WhatsApp, acente, yüzde olarak kabaca)
3. Booking'deki müsaitliği nasıl güncelliyorsunuz? (extranet'ten elle mi, bir sistem mi?)
4. Bugün bir kanal yöneticisine ya da programa ayda ne ödüyorsunuz?
5. Son bir yılda aynı odayı iki kez sattığınız oldu mu?
6. Temizlik ve oda durumu resepsiyona nasıl bildiriliyor?
7. Kaç kişi sistemi kullanacak? (resepsiyon, kat görevlisi, sahip)

Bu cevaplar hem satışı hem de Aşama 2 (Channex) fiyatını belirler.

## Gönderim

- Gönderen: venus@axonaisystems.com. Isındırma kuralları `warmup.md` ile aynı.
- Önce tanıdıklara 3–5 normal mail, sonra günde en fazla 5 otel, 15–20 dakika arayla.
- Hiçbir mail kullanıcı açıkça "gönder" demeden gönderilmez.
- İmza: "Gülcan · AXON Systems".
