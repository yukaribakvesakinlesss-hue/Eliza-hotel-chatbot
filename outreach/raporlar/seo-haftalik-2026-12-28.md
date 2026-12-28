# AXON · Haftalık SEO raporu · 28 Aralık 2026

Site: axonaisystems.com · Plan: `seo-denetim-2026-12-20.md` · Önceki rapor: `seo-haftalik-2026-12-21.md`

**İşaretler:** ✅ doğrulandı (bu hafta ölçüldü) · 🔎 hipotez (ölçülmedi, tahmin)

## 1. Kısa özet

- ✅ **Search Console verisi ilk kez geldi.** Google sitemizi aramalarda göstermeye başladı: son 7 günde 69 gösterim, 0 tıklama.
- ✅ Gösterimlerin neredeyse hepsi İngilizce ve Yunanca sayfalardan geliyor. **Türkçe sayfalar Google'da henüz hiç görünmedi.**
- ✅ Teknik altyapı sağlam: sitemap'teki 20 sayfanın hepsi açılıyor (200), canonical adresleri doğru, konsol hatası yok.
- ✅ Geçen hafta önerilen iki iş yapılmış ve canlıda: özel 404 sayfası ve Vercel ziyaretçi sayacı. Ana sayfa mobil hız puanı 67'den **89**'a çıktı.
- ✅ Bu hafta gerçek demo talebi: **0**.

## 2. Teknik kontrol

| Kontrol | Bu hafta | 21 Aralık |
|---|---|---|
| Sitemap URL'leri | 20/20 sayfa 200, canonical doğru ✅ (5 Yunanca sayfa eklendi) | 15/15 |
| robots.txt | /api, /drop, /panel kapalı; sitemap tanımlı ✅ | aynı |
| 404 sayfası | Gerçek 404 kodu + sitenin kendi tasarımında "Sayfa bulunamadı" sayfası ✅ | Vercel'in boş sayfası |
| Ziyaretçi sayacı | Vercel Web Analytics betiği ana sayfada ✅ | yoktu |
| Konsol hataları (/, /el, /otel-programi-fiyatlari) | 0 ✅ | 0 |

### Lighthouse (mobil, yerel ölçüm)

| Sayfa | Performans | Erişilebilirlik | En iyi uyg. | SEO | LCP | TBT |
|---|---|---|---|---|---|---|
| Ana sayfa | **89** (önce 67) | 100 | 100 | 100 | 3,0 sn | **0 ms** (önce 5.420) |
| /otel-programi-fiyatlari | 98 | 95 | 100 | 100 | 1,9 sn | 0 ms |
| /en/hotel-management-software | 99 | 95 | 100 | 100 | 1,6 sn | 0 ms |
| /el (yeni) | 91 | 95 | 100 | 100 | 3,4 sn | 0 ms |

Yorum: 3D animasyonun sonradan yüklenmesi işe yaradı; işlemciyi kilitleme sorunu (TBT) tamamen kalktı. Ana sayfanın en büyük görseli artık 3 saniyede çıkıyor (önce 2 sn), yani kabul edilebilir bir takas.

## 3. Search Console (Supermetrics üzerinden)

Not: Supermetrics deneme süresi bitti; ücretsiz sorgu yalnızca **14 Aralık'tan bu yana** veri veriyor. "28 gün" tablosu bu yüzden aslında 14–27 Aralık'tır.

**Son 7 gün:** 69 gösterim · 0 tıklama · ortalama pozisyon 45,6 ✅

**Sayfalara göre (14–27 Aralık):**

| Sayfa | Gösterim | Tıklama | Ort. pozisyon |
|---|---|---|---|
| /en/what-is-a-pms | 49 | 0 | 39,7 |
| /el/ti-einai-pms | 11 | 0 | 90,5 |
| / (ana sayfa) | 4 | 0 | 7,3 |
| /el/pms-xenodocheiou | 3 | 0 | 50,7 |
| /en/hotel-management-software | 1 | 0 | 22 |
| /privacy | 1 | 0 | 6 |

**En çok gösterim alan aramalar:**

| Arama | Gösterim | Ort. pozisyon |
|---|---|---|
| pms ξενοδοχείου (Yunanca "otel PMS") | 20 | 44,5 |
| pms system | 6 | 41,2 |
| pms | 4 | 34,5 |
| pms hotels | 4 | 63,8 |
| what is hotel pms | 4 | **8,8** |
| hotel pms | 3 | 65,7 |
| προγραμμα ξενοδοχειου (Yunanca "otel programı") | 1 | 15 |

Yorum:
- ✅ "what is hotel pms" aramasında ilk sayfadayız (ortalama 8,8). Gösterim az ama sıra iyi.
- ✅ Yunanca sayfalar yayına girdikten birkaç gün sonra gösterim almaya başladı. En çok gösterim alan arama Yunanca.
- ✅ Türkçe sayfaların (/otel-programi, /pansiyon-programi, /kbs-misafir-listesi vb.) hiçbiri listede yok.
- 🔎 Türkçe sayfaların görünmemesinin olası nedenleri: Google'ın bu sayfaları henüz dizine almamış olması veya Türkçe aramalarda 100. sıranın gerisinde kalmaları. Search Console > Sayfalar ekranından dizin durumu kontrol edilmeli.
- 0 tıklama normal: ortalama pozisyon 45, yani çoğu gösterim 4.–5. sayfada.

## 4. Demo talepleri (dönüşüm)

| Dönem | Gerçek talep | Test | Kaynak bilgisi |
|---|---|---|---|
| 21–28 Aralık | 0 | 0 | — |

## 5. Plan durumu (P1/P2)

| Madde | Konu | Durum |
|---|---|---|
| P1-1 | Ana sayfadaki demo sohbeti | ✅ Yapıldı, canlıda |
| P1-2 | Türkçe ana sayfa (/tr) Google'a görünsün | ⏳ Onay bekliyor (bu hafta tekrar öneriliyor) |
| P1-3 | Demo taleplerinin kaynağını ölçmek | ✅ Yapıldı, canlıda |
| P1-3b | Ziyaretçi sayacı (Vercel Web Analytics) | ✅ Yapıldı, canlıda |
| P1-4 | Ana sayfadan rehberlere bağlantı | ✅ Yapıldı, canlıda |
| P2-1 | 3D animasyonun yükü | ✅ Yapıldı (TBT 5.420 → 0 ms) |
| P2-2 | Hakkımızda sayfası, güven sinyalleri | ⏳ Bilgi bekleniyor (kurucu adı/fotoğrafı, şirket unvanı) |
| P2-3 | Yeni içerikler | 📋 Sırada (artık Search Console verisi var) |
| P2-4 | Özel 404 sayfası | ✅ Yapıldı, canlıda |
| P2-5 | Google İşletme Profili | 📋 Sırada |
| P3-1…4 | robots/noindex, link alt çizgisi, lastmod, backlink | 📋 Sırada |
| Ek | Yunanca sayfalar (/el) | ✅ Canlıda, gösterim almaya başladı |

## 6. Bu haftanın önerileri (onay gerekir)

### Öneri 1 · Türkçe ana sayfayı Google'a açmak (P1-2)
- Etkilenen URL: https://axonaisystems.com/tr (şu an 404 ve noindex)
- Sorun: Türkçe ana sayfa yok; Türkçe metin yalnızca tarayıcı dili Türkçe olanlara JavaScript ile gösteriliyor.
- Kanıt: ✅ Search Console'da 2 haftada Türkçe sayfaların hiçbiri gösterim almadı; /tr adresi bu hafta 404 döndü.
- Öncelik: Yüksek (asıl pazarımız Türkiye)
- Uygulama: Ana sayfanın Türkçe kopyası /tr adresinde, `lang="tr"`, hreflang bağlantıları ve sitemap kaydıyla; önce önizleme, sonra canlı.
- Beklenen etki: 🔎 "otel programı", "pansiyon programı" gibi Türkçe aramalarda ana sayfanın da yarışması.
- Doğrulama: /tr 200 dönmeli; Search Console'da birkaç hafta içinde Türkçe sorgular görünmeli.

### Öneri 2 · "What is a PMS" sayfasını güçlendirmek (P2-3)
- Etkilenen URL: https://axonaisystems.com/en/what-is-a-pms
- Sorun: Sitenin en çok gösterim alan sayfası (49), ama "pms system", "hotel pms" gibi genel aramalarda 40–65. sırada.
- Kanıt: ✅ Bu haftaki Search Console verisi (bölüm 3).
- Öncelik: Orta
- Uygulama: Başlık ve ilk paragrafa "hotel PMS system" ifadesini eklemek, kısa bir "PMS nasıl seçilir" bölümü ve rehberlere iç bağlantılar; önizleme, sonra canlı. Mevcut tasarım değişmez.
- Beklenen etki: 🔎 Bu aramalarda sıranın yükselmesi ve ilk tıklamaların gelmesi.
- Doğrulama: 2–4 hafta sonra aynı sorgularda ortalama pozisyon.

## 7. Bu raporun sınırları

- Search Console verisi yalnızca 14 Aralık'tan beri var (Supermetrics ücretsiz sürüm sınırı). Gösterim sayıları çok küçük; tek haftalık değişimler anlamlı değil.
- Arama hacmi ve backlink rakamı bu raporda yok, çünkü doğrulanmış kaynağımız yok. Hiçbir rakam tahminle yazılmadı.
- Lighthouse ölçümü tek bir yerel çalıştırmadır; puanlar birkaç puan oynayabilir.
- Aylık strateji bölümü ayın ilk pazartesisinde (4 Ocak 2027) eklenecek.
