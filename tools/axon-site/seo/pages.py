"""Turkish SEO guide pages for the AXON site.

Each page is plain data; build.py renders them with seo/template.html into axon/<slug>.html.
Rules: no prices, no em dashes, KBS = guest list only (AXON PMS does not send the KBS report itself).
Body HTML may use: h2, h3, p, ul/ol/li, table, strong, a. Classes come from template.html styles (.prose-axon).
"""

PAGES = [
    {
        'slug': 'pansiyon-programi',
        'title': 'Pansiyon Programı: Rezervasyon, Oda ve Misafir Takibi | AXON PMS',
        'description': 'Pansiyonlar için rezervasyon, oda durumu, misafir hesabı ve KBS misafir listesi tek ekranda. Tarayıcıdan çalışır, kurulumu biz yaparız. Ücretsiz demo isteyin.',
        'eyebrow': 'Pansiyon programı',
        'h1': 'Pansiyon programı: defter ve Excel yerine tek ekran',
        'lead': 'Beş ya da on beş odalı bir pansiyonda rezervasyonlar telefondan, WhatsApp\'tan ve Booking\'den gelir. Hepsini bir deftere ya da Excel\'e elle yazmak hem zaman alır hem de hataya açıktır. Bu sayfada iyi bir pansiyon programının ne yapması gerektiğini anlatıyoruz.',
        'body': '''
<h2>Pansiyonlarda en sık yaşanan sorunlar</h2>
<ul>
<li><strong>Aynı oda iki kez satılıyor.</strong> Telefonda verilen oda deftere yazılmadan Booking'den de satılabiliyor.</li>
<li><strong>Kim ne zaman geliyor, belli değil.</strong> Bilgi bir defterde, birkaç WhatsApp sohbetinde ve e-postada dağınık duruyor.</li>
<li><strong>Misafirin hesabı sonradan hesaplanıyor.</strong> Ekstra kahvaltı, transfer ya da minibar çıkışta hatırlanmaya çalışılıyor.</li>
<li><strong>Temizlik için ayrıca konuşmak gerekiyor.</strong> Hangi odanın boşaldığı, hangisinin hazır olduğu sözlü olarak aktarılıyor.</li>
<li><strong>KBS için liste her gün yeniden hazırlanıyor.</strong> Gelen ve ayrılan misafirler elle toplanıyor.</li>
</ul>

<h2>Bir pansiyon programında olması gerekenler</h2>
<ol>
<li><strong>Tek rezervasyon takvimi:</strong> telefon, WhatsApp, e-posta ve Booking rezervasyonları aynı takvimde görünmeli.</li>
<li><strong>Oda durumu:</strong> dolu, boş, temizlenecek ve hazır odalar bir bakışta anlaşılmalı.</li>
<li><strong>Check-in ve check-out:</strong> misafir bilgisi bir kez girilmeli, sonra her yerde kullanılmalı.</li>
<li><strong>Misafir hesabı:</strong> konaklama ve ekstralar konaklama boyunca hesaba işlenmeli.</li>
<li><strong>KBS misafir listesi:</strong> günün gelen ve ayrılan misafirleri hazır bir liste olarak alınabilmeli.</li>
<li><strong>Telefondan kullanım:</strong> küçük işletmede resepsiyon çoğu zaman cebinizdir; program telefonda da rahat açılmalı.</li>
<li><strong>Kurulum desteği:</strong> odaları ve fiyatları sisteme girmek sizin işiniz olmamalı.</li>
</ol>

<h2>Defter, Excel ve pansiyon programı</h2>
<table>
<thead><tr><th></th><th>Defter</th><th>Excel</th><th>Pansiyon programı</th></tr></thead>
<tbody>
<tr><td>Çift rezervasyonu fark etmek</td><td>Elle kontrol</td><td>Elle kontrol</td><td>Dolu oda tekrar satılamaz</td></tr>
<tr><td>Telefondan erişim</td><td>Yok</td><td>Zor</td><td>Tarayıcıdan açılır</td></tr>
<tr><td>Oda temizlik durumu</td><td>Sözlü</td><td>Ayrı tablo</td><td>Aynı ekranda</td></tr>
<tr><td>KBS misafir listesi</td><td>Elle yazılır</td><td>Elle derlenir</td><td>Hazır liste</td></tr>
<tr><td>Birden fazla kişi kullanımı</td><td>Tek defter</td><td>Dosya karışır</td><td>Herkes kendi yetkisiyle</td></tr>
</tbody>
</table>

<h2>AXON PMS ile bir pansiyonda bir gün</h2>
<p>Sabah telefonu açtığınızda günün gelen ve ayrılan misafirlerini görürsünüz. Telefonla, WhatsApp'tan ve Booking'den gelen rezervasyonlar aynı takvimdedir. Temizlik ekibi boşalan odayı "hazır" olarak işaretler; siz yeni gelen misafiri o odaya yerleştirirsiniz. Akşam KBS için gereken misafir listesi hazırdır. Misafir çıkarken hesabı zaten oluşmuştur.</p>
''',
        'faq': [
            ('Pansiyon programı için bilgisayar gerekir mi?', 'Hayır. AXON PMS tarayıcıdan çalışır; telefon, tablet ya da bilgisayardan açabilirsiniz. Bir şey yüklemeniz gerekmez.'),
            ('Kaç odalı işletmeler için uygun?', 'AXON PMS küçük ve butik işletmeler için tasarlandı: birkaç odalı pansiyonlardan otuz kırk odalı butik otellere kadar.'),
            ('Kurulumu kim yapıyor?', 'Biz yapıyoruz. Odalarınızı, oda tiplerinizi ve fiyatlarınızı sisteme biz girer, ekibinize kısa bir eğitim veririz.'),
            ('KBS bildirimini program mı gönderiyor?', 'Hayır. AXON PMS günün gelen ve ayrılan misafir listesini hazırlar; bildirimi KBS üzerinden siz yaparsınız. Böylece listeyi her gün elle toplamanız gerekmez.'),
        ],
    },
    {
        'slug': 'otel-programi',
        'title': 'Küçük ve Butik Otel Programı (PMS) | AXON PMS',
        'description': 'Küçük ve butik oteller için otel yönetim programı: rezervasyon, check-in, oda durumu, housekeeping, misafir hesabı ve KBS misafir listesi. Kurulum dahil, ücretsiz demo.',
        'eyebrow': 'Otel programı',
        'h1': 'Küçük ve butik oteller için otel programı (PMS)',
        'lead': 'Büyük zincirler için yapılmış otel programları küçük bir otele ağır gelir: kurulumu uzun, ekranları kalabalık, eğitimi zordur. Butik otelin ihtiyacı daha sadedir ama önemlidir. Bu sayfada butik bir otel programından neler beklemeniz gerektiğini anlatıyoruz.',
        'body': '''
<h2>Otel programı (PMS) nedir?</h2>
<p>PMS (Property Management System), otelin günlük işini yürüten programdır. Hangi oda dolu, kim ne zaman geliyor, hangi oda temizlenecek, misafirin hesabı ne kadar: defter, Excel ve telefon trafiği yerine hepsi tek ekranda görünür.</p>

<h2>Büyük otel programları neden küçük otele uymaz?</h2>
<ul>
<li><strong>Gereksiz modüller:</strong> yüzlerce odalı otel için yapılmış ekranlar küçük bir ekibin işini kolaylaştırmak yerine zorlaştırır.</li>
<li><strong>Uzun kurulum:</strong> haftalar süren kurulum ve eğitim, sezonun ortasında yapılamaz.</li>
<li><strong>Masa başı kullanım:</strong> küçük otelde aynı kişi hem resepsiyonda hem bahçededir; programın telefondan rahat açılması gerekir.</li>
</ul>

<h2>Butik bir otel programında olması gerekenler</h2>
<ul>
<li><strong>Rezervasyon:</strong> telefon, WhatsApp, e-posta ve Booking rezervasyonları tek takvimde.</li>
<li><strong>Check-in / check-out:</strong> misafir bilgisi bir kez girilir, her yerde kullanılır.</li>
<li><strong>Oda durumu ve housekeeping:</strong> hangi oda boş, hangisi temizlenecek, hangisi hazır, anlık görünür.</li>
<li><strong>Misafir hesabı:</strong> konaklama ve ekstralar konaklama boyunca hesaba işlenir.</li>
<li><strong>KBS misafir listesi:</strong> günün gelen ve ayrılan misafirleri bildirim için hazır.</li>
<li><strong>Personel ve yetkiler:</strong> her çalışan yalnızca kendi işini gördüğü ekranları kullanır.</li>
</ul>

<h2>Otel programı seçerken sorulacak 6 soru</h2>
<ol>
<li>Telefondan rahatça kullanılabiliyor mu?</li>
<li>Booking ve diğer kanallardan gelen rezervasyonlar aynı takvime düşüyor mu?</li>
<li>Odaları ve fiyatları sisteme kim giriyor?</li>
<li>Temizlik ekibi oda durumunu kendisi güncelleyebiliyor mu?</li>
<li>KBS için misafir listesi hazır alınabiliyor mu?</li>
<li>Sorun olduğunda Türkçe destek alabiliyor musunuz?</li>
</ol>

<h2>AXON PMS kimler için?</h2>
<p>AXON PMS, birkaç odalı pansiyonlardan otuz kırk odalı butik otellere kadar küçük işletmeler için tasarlandı. Kurulumu ve eğitimi biz yapıyoruz; siz sezona hazır bir sistemle başlıyorsunuz.</p>
''',
        'faq': [
            ('Otel programını yüklemem gerekiyor mu?', 'Hayır. AXON PMS tarayıcıdan çalışır; telefon, tablet ya da bilgisayardan açılır.'),
            ('Mevcut rezervasyonlarım ne olacak?', 'Kurulum sırasında elinizdeki gelecek rezervasyonları sisteme birlikte aktarırız.'),
            ('Ekibim nasıl öğrenecek?', 'Kurulumdan sonra ekibinize kısa bir eğitim veriyoruz. Ekranlar sade olduğu için günlük kullanım hızlı öğrenilir.'),
            ('Demo nasıl oluyor?', 'Sizin odalarınızla hazırlanmış bir ekranı 15 dakikalık bir görüntülü görüşmede gösteriyoruz. Sayfanın altındaki formdan talep bırakabilirsiniz.'),
        ],
    },
    {
        'slug': 'otel-rezervasyon-takibi',
        'title': 'Booking, WhatsApp ve Telefon Rezervasyonlarını Tek Takvimde Toplama | AXON PMS',
        'description': 'Telefon, WhatsApp, e-posta ve Booking rezervasyonlarını tek takvimde takip edin. Dağınık rezervasyon takibinin riskleri ve küçük oteller için pratik çözüm.',
        'eyebrow': 'Rezervasyon takibi',
        'h1': 'Booking, WhatsApp ve telefon rezervasyonlarını tek takvimde toplamak',
        'lead': 'Küçük bir otelde rezervasyon dört farklı yerden gelir: telefon, WhatsApp, e-posta ve Booking gibi siteler. Her biri ayrı bir yerde durduğunda doluluğu görmek için hepsine tek tek bakmanız gerekir. Bu sayfada bu dağınıklığın neye mal olduğunu ve nasıl toparlanacağını anlatıyoruz.',
        'body': '''
<h2>Dağınık rezervasyon takibi neye mal olur?</h2>
<ul>
<li><strong>Çift rezervasyon:</strong> bir kanalda satılan oda diğerinde boş görünür.</li>
<li><strong>Kaçan talepler:</strong> gece gelen bir WhatsApp mesajı sabah unutulabilir.</li>
<li><strong>Yanlış bilgi:</strong> misafire verilen tarih, kişi sayısı ya da fiyat bir yere yazılmadığında sonradan anlaşmazlık çıkar.</li>
<li><strong>Zaman kaybı:</strong> "o tarihte boş oda var mı?" sorusuna cevap vermek için defter, Excel ve Booking paneli ayrı ayrı açılır.</li>
</ul>

<h2>Tek takvimin 4 kuralı</h2>
<ol>
<li><strong>Her rezervasyon tek bir yere yazılır.</strong> Kanal ne olursa olsun kayıt aynı takvimde tutulur.</li>
<li><strong>Kaynak not edilir.</strong> Rezervasyonun telefondan mı, WhatsApp'tan mı, Booking'den mi geldiği kayıtta görünür.</li>
<li><strong>Dolu oda tekrar satılamaz.</strong> Sistem aynı odaya aynı tarihte ikinci rezervasyonu kabul etmez.</li>
<li><strong>Herkes aynı ekrana bakar.</strong> Resepsiyon, işletme sahibi ve temizlik ekibi aynı bilgiyi görür.</li>
</ol>

<h2>WhatsApp rezervasyonları nasıl kaybolmaz?</h2>
<p>WhatsApp küçük oteller için en hızlı satış kanalıdır, ama sohbetler arasında kaybolan talepler de en çok burada olur. Talep geldiğinde tarih, kişi sayısı, oda tipi ve iletişim bilgisi alınıp hemen takvime işlenmelidir. AXON'un misafir asistanı WhatsApp ve e-postaya misafirin dilinde cevap verir ve bu bilgileri toplar; ekibinize fiyat vermeye ve onaylamaya hazır bir talep ulaşır.</p>

<h2>AXON PMS ile tek takvim</h2>
<p>AXON PMS'te telefon, WhatsApp, e-posta ve Booking rezervasyonları aynı takvimde tutulur. Bir oda satıldığında o tarihler doludur; aynı oda ikinci kez satılamaz. Takvimi telefondan da açabilirsiniz.</p>
''',
        'faq': [
            ('Booking rezervasyonları takvime nasıl geliyor?', 'Booking\'den gelen rezervasyonu aynı takvime kaydedersiniz; o oda o tarihlerde artık dolu görünür ve ikinci kez satılamaz. Booking ile otomatik bağlantı için Booking\'in iş ortağı erişimi gerekir; demo görüşmesinde sizin durumunuza göre konuşuruz.'),
            ('Telefonla gelen rezervasyonu kim giriyor?', 'Telefonu açan kişi rezervasyonu birkaç alanla takvime girer: tarih, oda, misafir adı ve telefon.'),
            ('Excel dosyamdaki rezervasyonlar ne olacak?', 'Kurulum sırasında gelecek tarihli rezervasyonlarınızı sisteme birlikte aktarırız.'),
        ],
    },
    {
        'slug': 'cift-rezervasyon-onleme',
        'title': 'Çift Rezervasyon (Overbooking) Nasıl Önlenir? Küçük Oteller İçin Rehber | AXON PMS',
        'description': 'Aynı odayı iki kez satmak küçük otellerde neden olur, nasıl önlenir? Pratik kurallar, kontrol listesi ve otel programının sağladığı koruma.',
        'eyebrow': 'Çift rezervasyon',
        'h1': 'Aynı odayı iki kez satmak (çift rezervasyon) nasıl önlenir?',
        'lead': 'Çift rezervasyon, aynı odanın aynı tarihler için iki farklı misafire satılmasıdır. Büyük otellerde bazen bilinçli yapılır; küçük bir otelde ise neredeyse her zaman bir takip hatasıdır ve misafir kaybına, kötü yoruma ve telafi masrafına yol açar.',
        'body': '''
<h2>Küçük otellerde çift rezervasyon neden olur?</h2>
<ul>
<li>Rezervasyonlar birden fazla yerde tutulur: defter, Excel, WhatsApp ve Booking paneli.</li>
<li>Telefonda verilen oda hemen yazılmaz; o arada aynı oda başka bir kanaldan satılır.</li>
<li>Booking'de müsaitlik kapatılmayı unutulur.</li>
<li>Birden fazla kişi rezervasyon alır ve birbirinden habersiz olur.</li>
</ul>

<h2>Çift rezervasyonu önlemek için 5 kural</h2>
<ol>
<li><strong>Tek kayıt yeri:</strong> bütün rezervasyonlar tek bir takvimde tutulsun.</li>
<li><strong>Anında kayıt:</strong> rezervasyon, misafirle konuşma biter bitmez yazılsın.</li>
<li><strong>Kanalların güncel tutulması:</strong> bir oda satıldığında diğer kanallardaki müsaitlik de kapansın.</li>
<li><strong>Tek yetkili ya da ortak ekran:</strong> rezervasyon alan herkes aynı takvime baksın.</li>
<li><strong>Günlük kontrol:</strong> her sabah günün ve ertesi günün gelişleri kontrol edilsin.</li>
</ol>

<h2>Çift rezervasyon olursa ne yapmalı?</h2>
<p>Önce sonradan gelen rezervasyonu tespit edin ve misafiri hemen arayın. Size yakın, aynı seviyede bir tesiste konaklama ayarlamak ve farkı karşılamak çoğu zaman en az zararlı yoldur. Misafire durumu dürüstçe anlatmak, kötü yorum riskini azaltır.</p>

<h2>Otel programı nasıl korur?</h2>
<p>AXON PMS'te bir oda belirli tarihler için satıldığında o tarihler doludur ve aynı odaya ikinci rezervasyon girilemez; bu kural doğrudan veritabanında uygulanır. Telefon, WhatsApp, e-posta ve Booking rezervasyonları aynı takvimde tutulduğu için doluluğu tek ekrandan kontrol edersiniz.</p>
''',
        'faq': [
            ('Overbooking ile çift rezervasyon aynı şey mi?', 'Günlük kullanımda aynı anlamda kullanılır: kapasiteden fazla oda satmak. Küçük otellerde bu genellikle aynı odanın iki kez satılması şeklinde olur.'),
            ('Booking müsaitliğini elle kapatmam gerekiyor mu?', 'Booking ile otomatik bağlantı yoksa evet: başka kanaldan satılan odayı Booking\'de de kapatmanız gerekir. AXON PMS, takvimde dolu olan odaya ikinci rezervasyon girilmesine izin vermez. Booking ile otomatik bağlantı için Booking\'in iş ortağı erişimi gerekir; demo görüşmesinde sizin durumunuza göre konuşuruz.'),
            ('Birden fazla çalışan rezervasyon alıyorsa ne olur?', 'Herkes aynı takvimi kullandığında, bir çalışanın sattığı oda diğerinin ekranında da dolu görünür.'),
        ],
    },
    {
        'slug': 'kbs-misafir-listesi',
        'title': 'KBS Bildirimi İçin Günlük Misafir Listesi | Küçük Oteller İçin Rehber | AXON PMS',
        'description': 'KBS (Kimlik Bildirme Sistemi) nedir, konaklama tesisleri neyi bildirir? Günlük gelen ve ayrılan misafir listesini düzenli tutmanın pratik yolu.',
        'eyebrow': 'KBS misafir listesi',
        'h1': 'KBS bildirimi için günlük misafir listesi nasıl hazırlanır?',
        'lead': 'Konaklama tesisleri, konaklayan misafirlerin kimlik bilgilerini KBS (Kimlik Bildirme Sistemi) üzerinden kolluğa bildirmekle yükümlüdür. Küçük bir otelde en çok zaman alan kısım, bildirimden önce gelen ve ayrılan misafirlerin listesini toplamaktır.',
        'body': '''
<h2>KBS nedir?</h2>
<p>KBS, konaklama tesislerinin misafir bilgilerini Emniyet Genel Müdürlüğü ya da Jandarma Genel Komutanlığı'na elektronik olarak bildirdiği sistemdir. Yükümlülük 1774 sayılı Kimlik Bildirme Kanunu'na dayanır. Tesisinizin hangi birime bağlı olduğu konumuna göre değişir.</p>

<h2>Bildirim için hangi bilgiler gerekir?</h2>
<p>Genel olarak her misafir için kimlik bilgileri (ad, soyad, kimlik ya da pasaport numarası, uyruk), giriş ve çıkış tarihleri ve kaldığı oda gerekir. Tam alan listesi ve bildirim süreleri için bağlı olduğunuz emniyet müdürlüğü ya da jandarma biriminin güncel talimatını esas alın.</p>

<h2>Listeyi her gün elle toplamak neden zor?</h2>
<ul>
<li>Misafir bilgileri rezervasyon defterinde, WhatsApp'ta ve kimlik fotokopilerinde dağınık durur.</li>
<li>Geç saatte gelen misafir kolayca atlanır.</li>
<li>Erken ayrılan misafirin çıkışı unutulur.</li>
<li>Yoğun günlerde liste hazırlamak resepsiyonun saatlerini alır.</li>
</ul>

<h2>Düzenli bir günlük liste için öneriler</h2>
<ol>
<li>Misafirin adını ve uyruğunu rezervasyonda ya da check-in sırasında eksiksiz kaydedin.</li>
<li>Gelişleri ve ayrılışları aynı sistemde işaretleyin.</li>
<li>Her akşam o günün gelen ve ayrılan listesini kontrol edin.</li>
<li>Bildirimi yaptıktan sonra listeyi kayıt olarak saklayın.</li>
</ol>

<h2>AXON PMS ne yapar, ne yapmaz?</h2>
<p>AXON PMS, seçtiğiniz gün için gelen ve ayrılan misafirlerin listesini oda sırasıyla hazırlar: oda, misafir adı, kişi sayısı, giriş ve çıkış tarihi, uyruk ve hangi belgenin (T.C. kimlik ya da pasaport) gerektiği. Listeyi yazdırabilirsiniz. <strong>Kimlik ve pasaport numaraları sistemde saklanmaz;</strong> resepsiyonda misafirin belgesinden alınıp KBS'ye girilir. <strong>AXON PMS bildirimi KBS'ye otomatik göndermez;</strong> bildirimi KBS ekranından siz yaparsınız. Program, listeyi her gün elle toplama işini ortadan kaldırır.</p>
''',
        'faq': [
            ('KBS bildirimini AXON PMS mi yapıyor?', 'Hayır. AXON PMS bildirim için gereken günlük misafir listesini hazırlar. Bildirimi KBS üzerinden işletme yapar.'),
            ('Yabancı misafirler için de liste hazırlanıyor mu?', 'Evet. Yabancı misafirler listede uyruklarıyla ve "pasaport no" işaretiyle görünür. Pasaport numarası sistemde saklanmaz; resepsiyonda pasaporttan alınıp KBS\'ye girilir.'),
            ('Bildirim süreleri nedir?', 'Süreler ve yöntem için bağlı olduğunuz emniyet müdürlüğü ya da jandarma biriminin güncel talimatını esas alın.'),
        ],
    },
]
