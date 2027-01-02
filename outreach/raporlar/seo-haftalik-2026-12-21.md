# AXON · Haftalık SEO raporu · 21 Aralık 2026

Site: axonaisystems.com · Plan: `seo-denetim-2026-12-20.md`
İlk haftalık rapor olduğu için karşılaştırma, 20 Aralık denetimiyle yapılmıştır.

**İşaretler:** ✅ doğrulandı (bu hafta ölçüldü) · 🔎 hipotez (ölçülmedi, tahmin)

## 1. Kısa özet

- ✅ Teknik altyapı sağlam: sitemap'teki 15 sayfanın hepsi açılıyor (200) ve hepsinin canonical adresi doğru.
- ✅ Demo sohbeti düzeldi. Ana sayfada konsol hatası artık 0.
- ✅ Demo talebi kaynak takibi canlıda. Bundan sonraki her talepte giriş sayfası ve geldiği site görünecek.
- ✅ Bu hafta gerçek demo talebi: **0**. Gelen 1 talep bizim test talebimizdi.
- Search Console verisi yok, çünkü Supermetrics bağlı değil. Sayfalar 20 Aralık'ta dizine eklenmesi için gönderildi, verinin oluşması birkaç gün sürer.

## 2. Teknik kontrol

| Kontrol | Sonuç | 20 Aralık |
|---|---|---|
| Sitemap URL'leri | 15/15 sayfa 200, canonical doğru ✅ | 15/15 |
| robots.txt | /api, /drop, /panel kapalı; sitemap tanımlı ✅ | aynı |
| 404 sayfası | Gerçek 404 kodu dönüyor, ama Vercel'in hazır sayfası (79 B) | aynı (P2-4) |
| Konsol hataları (ana sayfa) | 0 ✅ | 1 (sohbet hatası) |

### Lighthouse (mobil, yerel ölçüm)

| Sayfa | Performans | Erişilebilirlik | En iyi uyg. | SEO | LCP | TBT |
|---|---|---|---|---|---|---|
| Ana sayfa | 67 | 100 | **100** (önce 96) | 100 | 2,0 sn | 5.420 ms |
| /otel-programi-fiyatlari | 98 | 95 | 100 | 100 | 1,9 sn | 0 ms |
| /en/hotel-management-software | 99 | 95 | 100 | 100 | 1,7 sn | 0 ms |

Yorum: Ana sayfadaki tek ciddi sorun, işlemciyi meşgul eden 3D animasyon (TBT 5,4 sn). Rehber sayfaları çok hızlı.
🔎 Performans düşüklüğü ana sayfada mobil hemen çıkma oranını artırıyor olabilir. Analitik kurulunca ölçülecek.

## 3. Search Console

- Durum: Supermetrics'teki Google Search Console bağlantısı **bağlı değil**. Bu yüzden gösterim, tıklama, CTR ve pozisyon verisi bu raporda yok.
- Yapılacak (iki yoldan biri):
    1. Supermetrics bağlantısını açmak (ücretli olabilir).
    2. Her pazartesi Search Console > Performans ekranının görüntüsünü bana göndermek.
- Sitenin 20 Aralık'ta dizine eklenmesi istendi. Google'ın 1 haftalık veriyi göstermesi genellikle 2–3 gün gecikmeli olur.

## 4. Demo talepleri (dönüşüm)

| Dönem | Gerçek talep | Test | Kaynak bilgisi |
|---|---|---|---|
| 14–21 Aralık | 0 | 1 (19 Aralık, kurulum kontrolü) | Kaynak takibi 20 Aralık'ta canlıya alındı |

## 5. Plan durumu (P1/P2)

| Madde | Konu | Durum |
|---|---|---|
| P1-1 | Ana sayfadaki demo sohbeti | ✅ Yapıldı, canlıda |
| P1-2 | Türkçe ana sayfa (/tr) Google'a görünsün | ⏳ Onay bekliyor |
| P1-3 | Demo taleplerinin kaynağını ölçmek | ✅ Yapıldı, canlıda |
| P1-3b | Ziyaretçi sayacı (Vercel Analytics veya GA4) | ⏳ Kullanıcının seçimi bekleniyor |
| P1-4 | Ana sayfadan rehberlere bağlantı | ✅ Yapıldı, canlıda |
| P2-1 | 3D animasyonun yükü (TBT 5,4 sn) | 📋 Sırada |
| P2-2 | Hakkımızda sayfası, güven sinyalleri | ⏳ Bilgi bekleniyor (kurucu adı/fotoğrafı, şirket unvanı) |
| P2-3 | Yeni içerikler | 📋 Sırada (Search Console verisi gelince) |
| P2-4 | Özel 404 sayfası | 📋 Sırada (bu hafta önerilen) |
| P2-5 | Google İşletme Profili | 📋 Uygunluk kontrolü sırada |
| P3-1…4 | robots/noindex, link alt çizgisi, lastmod, backlink | 📋 Sırada |

## 6. Bu haftanın önerileri (onay gerekir)

### Öneri 1 · Ziyaretçi sayacı: Vercel Web Analytics (P1-3b)
- Etkilenen URL: bütün site
- Sorun: Kaç kişinin geldiği ve hangi sayfaların okunduğu bilinmiyor.
- Kanıt: Sitede hiçbir analitik kodu yok (20 Aralık denetimi, bu hafta tekrar doğrulandı).
- Öncelik: Yüksek
- Uygulama: Vercel projesinde Web Analytics'i açmak, sayfalara Vercel'in küçük betiğini eklemek, önizlemede kontrol, sonra canlı.
- Beklenen etki: Hangi sayfanın ziyaretçi ve demo getirdiğini görerek içerik kararlarını veriye dayandırmak.
- Doğrulama: Vercel panelinde ziyaret sayısının görünmesi.

### Öneri 2 · Özel 404 sayfası (P2-4)
- Etkilenen URL: bulunamayan bütün adresler
- Sorun: Yanlış bir linke gelen ziyaretçi, Vercel'in boş "NOT_FOUND" sayfasını görüyor ve siteden çıkıyor.
- Kanıt: /olmayan-sayfa-xyz → 404, 79 bayt Vercel sayfası (bu hafta ölçüldü).
- Öncelik: Orta
- Uygulama: Sitenin tasarımında, rehberlere ve demo formuna link veren bir 404.html sayfası; önizleme, sonra canlı.
- Beklenen etki: Kaybolan ziyaretçinin sitede kalması.
- Doğrulama: Olmayan bir adreste 404 kodu dönmeye devam etmeli ve yeni sayfa görünmeli.

## 7. Bu raporun sınırları

- Arama hacmi, sıralama, trafik ve backlink rakamı bu raporda yok, çünkü doğrulanmış kaynağımız henüz yok. Hiçbir rakam tahminle yazılmadı.
- Lighthouse ölçümü tek bir yerel çalıştırmadır. Puanlar her ölçümde birkaç puan oynayabilir.
- Aylık strateji bölümü ayın ilk pazartesisinde (4 Ocak 2027) eklenecek.
