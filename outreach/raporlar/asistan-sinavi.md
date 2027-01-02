# Asistan Sınavı: Dolunay Bey'in yöntemi ve AXON için plan (24.12.2026)

Kaynak: Mac'te hazırlanan AXON_RAPOR.md ve oturumun okuduğu dosyalar (Instagram_Asistan, Whatsapp_Asistan, _asistan_ortak, LLM_TEST_DELTA). Kodun kendisini doğrudan okumadım; bu not raporun anlattığına dayanır.

## Ne?
Yapay zekâ asistanı için otomatik sınav (regresyon testi / "eval"): sabit bir soru bankası, her sorunun doğru cevap kuralları, bota sorup puanlayan bir program.

## Hangi sorunu çözüyor?
Bot talimatında bir şeyi düzeltince başka bir şeyin bozulması. LLM'ler aynı soruya farklı cevap verebilir; elle kontrol yavaş ve eksik kalır. Sınav her değişiklikten sonra hepsini tekrar ölçer. Raporda başarı %23,1'den %80,8'e çıkmış (onların ölçümü, bizim ölçümümüz değil).

## AXON'da bugün olan
- pms/supabase/tests/assistant_scenarios.json: 6 senaryo.
- pms/tests/assistant-parity.test.ts: demo ile veritabanı asistanı aynı cevabı mı veriyor, onu kontrol ediyor.
- Eksik: gerçek misafir cümlelerini (yazım hatalı, karışık dilli) yapay zekâya verip cevabın doğruluğunu kurallara göre puanlayan bir sınav yok.

## Plan
1. Soru bankası (~60-100 soru, TR/EN/EL/DE/RU): müsaitlik, fiyat, kahvaltı, transfer, iptal, evcil hayvan, olmayan tarih, dolu oda, kaba mesaj, alakasız soru, fiyat pazarlığı, "kimlik numaramı yazayım mı".
2. Her soruya kural: "fiyat veritabanındakiyle aynı", "dolu odaya evet deme", "uydurma olanak yok", "misafirin dilinde cevap", "rezervasyonu onaylandı deme, ekibe devret", "kimlik/pasaport numarası isteme".
3. Puanlama: kesin kurallar kodla (fiyat, tarih, dil), yorum isteyenler ikinci bir yapay zekâ hakemiyle; hakem kararlarından örnekleri elle kontrol.
4. Her talimat/model değişikliğinde çalıştır, skor ve bozulan sorular rapora yazılsın; skor düşerse yayına alınmasın.
5. Satış: "Asistanımız her güncellemede N soruluk sınavdan geçiyor" (gerçek skor ölçüldükten sonra, uydurmadan).

## Dikkat
- Test için sahte/deneme oteli verisi; gerçek misafir verisi kullanılmaz.
- Sınav geçti diye "rezervasyon yapıldı" gösterilmez; gerçek veritabanı doğrulaması ayrı kalır.
