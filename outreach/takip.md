# Gönderim ve cevap takibi

Her gönderilen mail `takip.csv`'ye bir satır olarak yazılır.

| Sütun | Ne yazılır |
|---|---|
| ilk_gonderim | Birincil mailin gönderildiği tarih |
| takip_plani | İlk gönderimden 5 iş günü sonrası |
| takip_gonderim | İkincil (takip) mailin gönderildiği tarih; cevap geldiyse boş kalır |
| cevap | evet / hayır |
| cevap_tarihi | Cevabın geldiği tarih |
| sonuc | ilgili, demo, ilgisiz, çıkar |

Kurallar:
- Takip maili yalnızca cevap gelmediyse, 5 iş günü sonra, aynı konuşmanın (thread) içine **bir kez** gönderilir.
- "Çıkar" ya da "unsubscribe" yazan otel `leads.csv`'de `optout` olur, bir daha yazılmaz.
- Her gün sonunda Venüs gelen kutusunu kontrol eder ve `cevap` sütununu günceller.

## Takip maili (ikincil) şablonu

**Türkçe**

```
Merhaba {Otel} ekibi,

Geçen hafta AXON PMS hakkında kısa bir sunum göndermiştim; yoğunluk arasında gözden kaçmış olabilir.

Kendi odalarınızla 15 dakikalık bir ekran paylaşımı için bu hafta uygun bir saatiniz var mı? Uygun değilse kısa bir "şimdilik değil" de yeterli, bir daha yazmam.

Saygılarımla,
Gülcan
AXON Systems
```

**English**

```
Hello {Hotel} team,

I sent a short note about AXON PMS last week; it may have got lost in a busy inbox.

Would a 15-minute screen share with your own rooms suit you this week? If not, a quick "not now" is fine and I won't write again.

Kind regards,
Gülcan
AXON Systems
```
