# Dolunay Bey'in sistemini AXON PMS'e uyarlama planı (24.12.2026)

## Onların kurgusu (Mac raporuna göre)
ManyChat (Instagram, Facebook, WhatsApp) -> yapay zekâ -> HotelRunner'dan fiyat/müsaitlik -> cevap. Asistan Sınavı ile kalite ölçümü.

## AXON'da bugün olan (kodda doğrulandı)
- pms/src/lib/inbox/adapters.ts: WhatsApp Cloud API, Instagram ve web sohbet bağlantıları doğrudan Meta'ya (ManyChat yok). Anahtar girilmeden DEMO modunda, mesaj göndermez.
- Fiyat ve müsaitlik kendi veritabanımızda (HotelRunner'a gerek yok).
- 6 senaryoluk asistan testi var; gerçek misafir cümleleriyle sınav yok.

## Karar
- Otel (AXON PMS kullanan): ManyChat yerine doğrudan Meta bağlantısı. HotelRunner yerine kendi veritabanı.
- HotelRunner kullanan ve PMS'e geçmek istemeyen oteller: HotelRunner bağlantısı ileride (iş ortaklığı/API izni gerekir, doğrulanmadı).
- Lovers Clinic (PMS yok): ManyChat mantıklı olabilir. Proje dosyaları bu depoda yok.
- Önce Asistan Sınavı, sonra kanallar.

## Giderler (otel başına, aylık; doğrulanmış/tahmin ayrımı)
- ManyChat Pro: 39 $/ay (yıllık 29 $), 2.500 aktif kişi; 2026 Mart fiyatı (help.manychat.com). AXON'da gerekmiyor.
- WhatsApp: Meta mesaj başına ücret; servis mesajlarında ayda 1.000 ücretsiz ve Ekim 2026 sonrası yapay zekâ sağlayıcı kuralları var; Türkiye/Yunanistan oranı Meta tablosundan teyit edilmeli.
- Instagram/Messenger mesajları: Meta ücret almıyor (bilinen durum, teyit edilecek).
- Yapay zekâ (gpt-4o-mini): TAHMİN ayda birkaç $ - ~15 $ (ayda ~20.000 mesajlı bir otel için). Sınavla ölçülecek.

## Demo isteyen otelin kurulum akışı
1. Görüşme (15 dk): oda tipleri, fiyatlar, kurallar, SSS.
2. AXON PMS'e otel açılır, odalar/fiyatlar girilir (kurulum ücretine dahil).
3. Bilgi bankası: otelin SSS, kahvaltı, transfer, iptal, evcil hayvan vb.
4. Otele özel sınav (soru bankası + kurallar) çalıştırılır; skor yeterliyse devam.
5. Önce web sohbet (sitesine bir satır kod) -> sonra Instagram -> sonra WhatsApp (otelin Meta Business hesabı + doğrulama; otel kendi hesabından yetki verir, anahtarı biz istemeyiz, Meta'nın bağlama ekranıyla).
6. 1-2 hafta "onaylı mod": asistan taslak yazar, otel onaylar. Sonra otomatik.
7. Haftalık: sınav tekrar, otele kısa rapor.

## Açık konular
- Dolunay Bey'in kodu/dosyaları ticari kullanım için izni.
- Lovers Clinic dosyaları nerede.
