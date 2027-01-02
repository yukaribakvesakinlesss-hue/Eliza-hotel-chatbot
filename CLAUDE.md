# AXON Systems projesi

Bu depo AXON Systems'in işi: butik oteller için AXON PMS otel yönetim sistemi, tanıtım sitesi ve otel tanıtım (outreach) çalışması.
Kullanıcı teknik değil: her zaman Türkçe, kısa ve adım adım anlat; komutları sen yaz ve ne yaptığını açıkla.

## Klasörler
- `pms/`: AXON PMS (Next.js 15 + Supabase). Demo: https://axon-pms-demo.vercel.app
- `axon/` ve `tools/axon-site/`: tanıtım sitesi. Canlı: https://axon-systems-three.vercel.app
- `outreach/`: otel listesi (`leads.csv`), mail şablonları, sunum PDF'leri. Kurallar `outreach/README.md`'de.
- `brand/`: logolar.

## Ajan
Satış ve otel tanıtım işleri için `venus` ajanını kullan (`.claude/agents/venus.md`). Fiyatlar ve kurallar orada.

## Her zaman geçerli kurallar
- Kullanıcı açıkça "gönder" demeden mail veya mesaj gönderme; yalnızca taslak hazırla.
- E-posta adresleri yalnızca otelin kendi sitesinden alınır; `outreach/leads.csv`'deki bir adrese tekrar yazılmaz.
- Şifre, API anahtarı veya token isteme.
- Mevcut tasarımı değiştirme; çalışan bileşenleri silme veya baştan yazma.
- Başarısız testleri gizleme.
- Gerçek veritabanı doğrulaması olmadan başarılı rezervasyon gösterme.
- Çalışma dalı: `claude/gracious-feynman-x1k6a3`. İşe başlamadan `git pull`, iş bitince commit + push.
