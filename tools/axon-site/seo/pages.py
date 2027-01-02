"""Turkish SEO guide pages for the AXON site.

Each page is plain data; build.py renders them with seo/template.html into axon/<slug>.html.
Rules: prices only as on the home page (AXON PMS 79 $, Suite 129 $, Kurumsal 350 $ a month, setup 100 $ one-time, excl. VAT), no em dashes,
KBS = guest list only (AXON PMS does not send the KBS report itself), Booking.com / Expedia automatic connection is not live yet.
Optional keys: 'alt' (English page with the same topic, hreflang pair), 'related' (slugs shown first), 'offers' (price schema).
Body HTML may use: h2, h3, p, ul/ol/li, table, strong, a. Classes come from template.html styles (.prose-axon).
"""

PAGES = [
    {
        'slug': 'pansiyon-programi',
        'related': ['otel-programi-fiyatlari', 'ucretsiz-otel-programi', 'pms-nedir', 'kbs-misafir-listesi'],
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

<h2>Sezon öncesi geçiş: 4 adımda pansiyon programına geçmek</h2>
<ol>
<li><strong>Bilgileri gönderirsiniz:</strong> oda listesi, oda tipleri, sezon fiyatları ve elinizdeki gelecek rezervasyonlar. Bir Excel dosyası ya da defter fotoğrafı yeterlidir.</li>
<li><strong>Sistemi biz kurarız:</strong> odalar, fiyatlar ve kullanıcılar sizin pansiyonunuza göre hazırlanır.</li>
<li><strong>Rezervasyonlar aktarılır:</strong> gelecek tarihli rezervasyonlarınız takvime işlenir, birlikte kontrol ederiz.</li>
<li><strong>Ekip eğitimi:</strong> sizin ve çalışanlarınız için kısa bir eğitim yaparız. İsterseniz ilk hafta defteri de yanında tutarsınız.</li>
</ol>
<p>Geçişi sezon başlamadan, sakin bir haftada yapmak en kolayıdır. Bütün süreç genellikle birkaç gün sürer.</p>

<h2>Pansiyonlar için 5 pratik alışkanlık</h2>
<ul>
<li><strong>Her rezervasyonda telefon numarası alın.</strong> Gecikme ya da değişiklik olduğunda misafire hemen ulaşırsınız.</li>
<li><strong>Ön ödemeyi rezervasyon notuna yazın.</strong> Çıkışta "ödedim" ve "ödemediniz" tartışması yaşanmaz.</li>
<li><strong>Sabah temizlik listesiyle başlayın.</strong> Hangi oda boşalacak, hangisine misafir gelecek, temizlik ekibi aynı ekranda görür.</li>
<li><strong>Ekstraları anında hesaba işleyin.</strong> Akşam yemeği ya da transfer, çıkışta hatırlanmayı beklememelidir.</li>
<li><strong>Booking'de satılan odayı diğer kanallarda hemen kapatın.</strong> Çift rezervasyonun en sık sebebi budur.</li>
</ul>

<h2>Pansiyon programı ne kadar tutar?</h2>
<p>AXON PMS ayda 79 $, kurulum ise bir kez 100 $'dır. Misafirlere WhatsApp ve e-postadan kendi dillerinde cevap veren asistanla birlikte (Suite paketi) ayda 129 $'dır. Fiyatlara KDV dahil değildir. Kurulum ücretine odaların ve fiyatların sisteme girilmesi, mevcut rezervasyonların aktarılması ve ekip eğitimi dahildir. Fiyatlandırma modellerini ve dikkat edilecek gizli maliyetleri <a href="/otel-programi-fiyatlari">otel programı fiyatları</a> rehberinde anlattık.</p>
''',
        'faq': [
            ('Pansiyon programı için bilgisayar gerekir mi?', 'Hayır. AXON PMS tarayıcıdan çalışır; telefon, tablet ya da bilgisayardan açabilirsiniz. Bir şey yüklemeniz gerekmez.'),
            ('Kaç odalı işletmeler için uygun?', 'AXON PMS küçük ve butik işletmeler için tasarlandı: birkaç odalı pansiyonlardan otuz kırk odalı butik otellere kadar.'),
            ('Kurulumu kim yapıyor?', 'Biz yapıyoruz. Odalarınızı, oda tiplerinizi ve fiyatlarınızı sisteme biz girer, ekibinize kısa bir eğitim veririz.'),
            ('KBS bildirimini program mı gönderiyor?', 'Hayır. AXON PMS günün gelen ve ayrılan misafir listesini hazırlar; bildirimi KBS üzerinden siz yaparsınız. Böylece listeyi her gün elle toplamanız gerekmez.'),
            ('Pansiyon programının aylık ücreti ne kadar?', 'AXON PMS ayda 79 $, misafir asistanıyla birlikte Suite paketi ayda 129 $. Kurulum bir kez 100 $. Fiyatlara KDV dahil değildir.'),
            ('İnternet olmadan çalışır mı?', 'Hayır, AXON PMS tarayıcıdan çalıştığı için internet bağlantısı gerekir. Wi-Fi kesildiğinde telefonunuzun mobil verisiyle açmaya devam edebilirsiniz.'),
            ('Excel\'deki rezervasyonlarımı kaybeder miyim?', 'Hayır. Kurulum sırasında gelecek tarihli rezervasyonlarınızı sisteme biz aktarırız ve birlikte kontrol ederiz.'),
        ],
    },
    {
        'slug': 'otel-programi',
        'alt': 'en/hotel-management-software',
        'related': ['pms-nedir', 'otel-programi-fiyatlari', 'ucretsiz-otel-programi', 'cift-rezervasyon-onleme'],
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

<h2>Bulut (web) otel programı mı, bilgisayara kurulan program mı?</h2>
<p>Eski otel programları resepsiyondaki bir bilgisayara kurulur. Bulut otel programı ise tarayıcıdan çalışır: bir şey yüklemezsiniz, güncellemeler teknik servis çağırmadan gelir ve programı telefondan da açarsınız. Resepsiyonun çoğu zaman bir masada değil cepte olduğu küçük otellerde bulut program genellikle daha doğru seçimdir.</p>
<table>
<thead><tr><th></th><th>Kurulu program</th><th>Bulut program</th></tr></thead>
<tbody>
<tr><td>Kurulum</td><td>Bilgisayara yüklenir</td><td>Tarayıcıdan açılır</td></tr>
<tr><td>Telefondan erişim</td><td>Genellikle yok</td><td>Var</td></tr>
<tr><td>Güncelleme</td><td>Elle ya da servisle</td><td>Otomatik</td></tr>
<tr><td>Bilgisayar bozulursa</td><td>Veri risk altında</td><td>Veri sunucuda, yedekli</td></tr>
</tbody>
</table>

<h2>Verileriniz nerede durur?</h2>
<p>Otel programı seçerken en az sorulan ama en önemli sorulardan biri budur. AXON PMS verileri, Almanya Frankfurt'taki (AB içinde) bir PostgreSQL veritabanında saklanır. Bağlantılar şifrelidir, her personel yalnızca rolünün izin verdiği ekranları görür ve veritabanının her gün otomatik yedeği alınır; yedekler 7 gün saklanır. Kimlik ve pasaport numaraları AXON PMS'te saklanmaz.</p>

<h2>Booking ve Expedia bağlantısı hakkında dürüst bir not</h2>
<p>Booking.com ve Expedia ile otomatik, iki yönlü bağlantı için her kanalın iş ortağı onayı gerekir. AXON PMS'te Booking ve Expedia rezervasyonları aynı takvimde tutulur ve dolu oda ikinci kez satılamaz; ancak otomatik bağlantı <strong>henüz canlı değildir</strong>. Kanallar onaylayıp biz test ettikten sonra otelinizde açarız. O zamana kadar bu rezervasyonlar takvime elle girilir ve satılan oda kanalın kendi panelinden kapatılır. Bir programı seçerken "Booking bağlantısı var" sözünün bugün çalışan, onaylı bir bağlantı mı yoksa bir plan mı olduğunu mutlaka sorun.</p>

<h2>Otel programı ne kadar tutar?</h2>
<p>AXON PMS ayda 79 $, misafir asistanıyla birlikte Suite paketi ayda 129 $'dır; kurulum bir kez 100 $'dır ve fiyatlara KDV dahil değildir. Birden fazla tesis ve özel entegrasyonlar için Kurumsal paket ayda 350 $'dır. Ayrıntılar için <a href="/otel-programi-fiyatlari">otel programı fiyatları</a> rehberine bakabilirsiniz.</p>
''',
        'faq': [
            ('Otel programını yüklemem gerekiyor mu?', 'Hayır. AXON PMS tarayıcıdan çalışır; telefon, tablet ya da bilgisayardan açılır.'),
            ('Mevcut rezervasyonlarım ne olacak?', 'Kurulum sırasında elinizdeki gelecek rezervasyonları sisteme birlikte aktarırız.'),
            ('Ekibim nasıl öğrenecek?', 'Kurulumdan sonra ekibinize kısa bir eğitim veriyoruz. Ekranlar sade olduğu için günlük kullanım hızlı öğrenilir.'),
            ('Demo nasıl oluyor?', 'Sizin odalarınızla hazırlanmış bir ekranı 15 dakikalık bir görüntülü görüşmede gösteriyoruz. Ana sayfadaki formdan ya da WhatsApp\'tan talep bırakabilirsiniz.'),
            ('Otel programının fiyatı ne kadar?', 'AXON PMS ayda 79 $, Suite paketi ayda 129 $. Kurulum bir kez 100 $. Fiyatlara KDV dahil değildir.'),
            ('Verilerim nerede saklanıyor?', 'Almanya Frankfurt\'taki (AB içinde) bir veritabanında. Her gün otomatik yedek alınır ve yedekler 7 gün saklanır. Kimlik ve pasaport numaraları saklanmaz.'),
            ('Program İngilizce de kullanılabiliyor mu?', 'Evet. AXON PMS Türkçe ve İngilizce kullanılabilir; yabancı çalışanlarınız kendi ekranlarını İngilizce açabilir.'),
        ],
    },
    {
        'slug': 'otel-rezervasyon-takibi',
        'related': ['cift-rezervasyon-onleme', 'ucretsiz-otel-programi', 'pms-nedir', 'otel-programi'],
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

<h2>Bir rezervasyon kaydında olması gereken 8 bilgi</h2>
<ol>
<li>Misafirin adı ve soyadı</li>
<li>Telefon numarası (tercihen WhatsApp numarası)</li>
<li>Giriş ve çıkış tarihi</li>
<li>Oda ya da oda tipi</li>
<li>Kişi sayısı (yetişkin ve çocuk)</li>
<li>Fiyat ve neyin dahil olduğu (kahvaltı, transfer)</li>
<li>Ön ödeme alındı mı, ne kadar</li>
<li>Rezervasyonun kaynağı: telefon, WhatsApp, e-posta, Booking ya da başka bir kanal</li>
</ol>
<p>Bu sekiz bilgi her kayıtta tam olduğunda, misafir geldiğinde sürpriz yaşanmaz ve hangi kanalın size daha çok misafir getirdiğini de görürsünüz.</p>

<h2>Ön ödeme ve iptal takibi</h2>
<p>Küçük otellerde en çok anlaşmazlık ön ödeme ve iptal konusunda çıkar. Ön ödemeyi ve iptal koşulunu rezervasyon kaydına not edin ve misafire yazılı olarak (WhatsApp ya da e-posta) gönderin. Böylece iptal geldiğinde ne yapılacağı tartışma konusu olmaz.</p>

<h2>Her sabah 5 dakikalık kontrol listesi</h2>
<ul>
<li>Bugün gelecek misafirlerin odaları hazır mı?</li>
<li>Bugün çıkacak misafirlerin hesabı tamam mı?</li>
<li>Yarın için çakışan ya da eksik bilgili rezervasyon var mı?</li>
<li>Dün gece gelen WhatsApp ve e-posta talepleri cevaplandı mı?</li>
<li>Booking ve diğer kanallardaki müsaitlik takvimle aynı mı?</li>
</ul>
<p>Rezervasyonları Excel'de tutuyorsanız, düzenli bir tablonun nasıl kurulacağını ve Excel'in sınırlarını <a href="/ucretsiz-otel-programi">ücretsiz otel programı ve Excel</a> rehberinde anlattık.</p>
''',
        'faq': [
            ('Booking rezervasyonları takvime nasıl geliyor?', 'Booking\'den gelen rezervasyonu aynı takvime kaydedersiniz; o oda o tarihlerde artık dolu görünür ve ikinci kez satılamaz. Booking ve Expedia ile otomatik bağlantı henüz canlı değil; kanallar onaylayıp test ettikten sonra otelinizde açarız.'),
            ('Telefonla gelen rezervasyonu kim giriyor?', 'Telefonu açan kişi rezervasyonu birkaç alanla takvime girer: tarih, oda, misafir adı ve telefon.'),
            ('Excel dosyamdaki rezervasyonlar ne olacak?', 'Kurulum sırasında gelecek tarihli rezervasyonlarınızı sisteme birlikte aktarırız.'),
            ('Gece gelen WhatsApp taleplerini kim cevaplıyor?', 'Suite paketindeki asistan WhatsApp ve e-postaya gece de misafirin dilinde cevap verir, tarih ve kişi sayısı gibi bilgileri toplar. Onay ve fiyat kararı sizin ekibinizde kalır.'),
            ('Rezervasyonu kimin girdiği görünüyor mu?', 'Evet. AXON PMS\'te her değişiklik kaydedilir ve silinemez; hangi rezervasyonu kimin, ne zaman girdiği ya da değiştirdiği görünür.'),
        ],
    },
    {
        'slug': 'cift-rezervasyon-onleme',
        'alt': 'en/prevent-double-bookings',
        'related': ['otel-rezervasyon-takibi', 'pms-nedir', 'otel-programi', 'ucretsiz-otel-programi'],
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
<p>AXON PMS'te bir oda belirli tarihler için satıldığında o tarihler doludur ve aynı odaya ikinci rezervasyon girilemez; bu kural doğrudan veritabanında uygulanır. Telefon, WhatsApp, e-posta ve Booking rezervasyonları aynı takvimde tutulduğu için doluluğu tek ekrandan kontrol edersiniz. Booking ve Expedia ile otomatik bağlantı henüz canlı olmadığı için, satılan odayı kanalın kendi panelinden de kapatmanız gerekir.</p>

<h2>Tek bir çift rezervasyonun gerçek maliyeti</h2>
<ul>
<li>Misafire yakında benzer bir oda bulmak, çoğu zaman son dakika fiyatıyla.</li>
<li>Misafirin o tesise ulaşımı.</li>
<li>Büyük ihtimalle düşük bir yorum; bu da sonraki rezervasyonları etkiler.</li>
<li>Sorunu çözmek için harcanan zaman ve stres, genellikle günün en yoğun saatinde.</li>
</ul>
<p>Bu kalemler toplandığında tek bir çift rezervasyonun maliyeti çoğu zaman bir otel programının birkaç aylık ücretini aşar.</p>

<h2>Kanal yöneticisi (channel manager) nedir, ne zaman gerekir?</h2>
<p>Kanal yöneticisi, müsaitliğinizi ve fiyatlarınızı Booking, Expedia ve benzeri sitelere otomatik gönderen ve oradan gelen rezervasyonları geri getiren yazılımdır. Aynı odaları birkaç sitede satıyorsanız ve müsaitliği elle kapatmak çok zaman alıyorsa işe yarar. Tek bir sitede satış yapan küçük bir tesis için düzenli bir takvim ve günlük kontrol çoğu zaman yeterlidir. PMS ile kanal yöneticisi arasındaki farkı <a href="/pms-nedir">PMS nedir</a> rehberinde anlattık.</p>

<h2>Haftalık kontrol listesi</h2>
<ol>
<li>Önümüzdeki 14 günün doluluğunu takvim ve kanal panelleri arasında karşılaştırın.</li>
<li>İptal edilen rezervasyonların her yerde iptal edildiğinden emin olun.</li>
<li>Oda değişikliği yapılan rezervasyonları tekrar kontrol edin.</li>
<li>Kapalı (arızalı ya da tadilattaki) odaların satışa kapalı olduğunu doğrulayın.</li>
</ol>
''',
        'faq': [
            ('Overbooking ile çift rezervasyon aynı şey mi?', 'Günlük kullanımda aynı anlamda kullanılır: kapasiteden fazla oda satmak. Küçük otellerde bu genellikle aynı odanın iki kez satılması şeklinde olur.'),
            ('Booking müsaitliğini elle kapatmam gerekiyor mu?', 'Booking ile otomatik bağlantı yoksa evet: başka kanaldan satılan odayı Booking\'de de kapatmanız gerekir. AXON PMS, takvimde dolu olan odaya ikinci rezervasyon girilmesine izin vermez. Booking ve Expedia ile otomatik bağlantı henüz canlı değil; kanallar onaylayıp test ettikten sonra otelinizde açarız.'),
            ('Birden fazla çalışan rezervasyon alıyorsa ne olur?', 'Herkes aynı takvimi kullandığında, bir çalışanın sattığı oda diğerinin ekranında da dolu görünür.'),
            ('Çift rezervasyon olursa hangi misafiri yerleştirmeliyim?', 'Genel uygulama, önce gelen rezervasyonu korumak ve sonra gelen misafiri hemen arayıp yakında benzer bir oda ayarlamaktır. Misafire erken ve dürüst haber vermek en önemli adımdır.'),
        ],
    },
    {
        'slug': 'kbs-misafir-listesi',
        'related': ['pansiyon-programi', 'otel-programi', 'pms-nedir', 'otel-rezervasyon-takibi'],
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

<h2>Check-in sırasında eksiksiz bilgi almak için 5 ipucu</h2>
<ol>
<li><strong>Odadaki herkesi kaydedin.</strong> Yalnızca rezervasyonu yapan kişiyi değil, odada kalan bütün misafirleri listeye ekleyin.</li>
<li><strong>Uyruğu baştan sorun.</strong> T.C. vatandaşı mı, yabancı mı olduğu hangi belgenin gerektiğini belirler.</li>
<li><strong>Belgeyi misafir resepsiyondayken kontrol edin.</strong> Eksik bilgi sonradan tamamlanmaya çalışıldığında zorlaşır.</li>
<li><strong>Geç gelen misafiri unutmayın.</strong> Gece yarısından sonra gelen misafir, ertesi günün listesine kaymamalıdır.</li>
<li><strong>Oda değişikliğini hemen işleyin.</strong> Misafir başka odaya geçtiğinde liste de güncellenmelidir.</li>
</ol>

<h2>Sık yapılan hatalar</h2>
<ul>
<li><strong>Erken ayrılan misafirin çıkışını işlememek:</strong> misafir sistemde hâlâ konaklıyor görünür.</li>
<li><strong>Uzayan konaklamayı güncellememek:</strong> çıkış tarihi değiştiğinde kayıt da değişmelidir.</li>
<li><strong>Kimlik fotokopilerini düzensiz saklamak:</strong> kişisel veri içeren belgeler kilitli ve düzenli bir yerde tutulmalı, gereğinden uzun saklanmamalıdır.</li>
<li><strong>Listeyi tek bir kişiye bağlamak:</strong> o kişi izinliyken liste aksamamalıdır; herkes aynı ekrandan listeye ulaşabilmelidir.</li>
</ul>

<h2>Kişisel verilere dikkat</h2>
<p>Misafir bilgileri kişisel veridir. Yalnızca gerekli bilgiyi alın, gerekli kişilerle paylaşın ve gereğinden uzun saklamayın. AXON PMS bu yüzden kimlik ve pasaport numarasını saklamaz; günlük liste yalnızca bildirim için hangi misafirin, hangi odada ve hangi belgeyle kayıt edileceğini gösterir.</p>
''',
        'faq': [
            ('KBS bildirimini AXON PMS mi yapıyor?', 'Hayır. AXON PMS bildirim için gereken günlük misafir listesini hazırlar. Bildirimi KBS üzerinden işletme yapar.'),
            ('Yabancı misafirler için de liste hazırlanıyor mu?', 'Evet. Yabancı misafirler listede uyruklarıyla ve "pasaport no" işaretiyle görünür. Pasaport numarası sistemde saklanmaz; resepsiyonda pasaporttan alınıp KBS\'ye girilir.'),
            ('Bildirim süreleri nedir?', 'Süreler ve yöntem için bağlı olduğunuz emniyet müdürlüğü ya da jandarma biriminin güncel talimatını esas alın.'),
            ('Liste yazdırılabiliyor mu?', 'Evet. Seçtiğiniz günün gelen ve ayrılan misafir listesini oda sırasıyla ekranda görür ve yazdırabilirsiniz.'),
            ('Çocuk misafirler listede görünüyor mu?', 'Listede her odanın kişi sayısı görünür. Çocukların bildirimine ilişkin kural için bağlı olduğunuz birimin güncel talimatını esas alın.'),
        ],
    },
    {
        'slug': 'pms-nedir',
        'alt': 'en/what-is-a-pms',
        'related': ['otel-programi', 'otel-programi-fiyatlari', 'ucretsiz-otel-programi', 'cift-rezervasyon-onleme'],
        'title': 'PMS Nedir? Otelcilikte PMS Ne İşe Yarar? | AXON PMS',
        'description': 'Otelcilikte PMS nedir, açılımı ne, her gün hangi işleri yapar? PMS, kanal yöneticisi ve rezervasyon motoru arasındaki fark ve küçük bir otelin ne zaman PMS\'e ihtiyacı olduğu.',
        'eyebrow': 'PMS nedir',
        'h1': 'PMS nedir? Otelcilikte PMS ne işe yarar?',
        'lead': 'PMS, İngilizce Property Management System yani tesis yönetim sistemi demektir. Otelin günlük işini yürüten programdır: kim geliyor, hangi oda boş, hangi oda temizlenecek, misafirin hesabı ne kadar. Bu rehberde PMS\'i teknik terimlere boğmadan anlatıyoruz.',
        'body': '''
<h2>Kısaca PMS</h2>
<p>PMS, defterin, Excel tablosunun ve gün boyu gelen mesajların yerini alan tek ekrandır. Daha önce birkaç farklı yerde duran bilgi tek yerde toplanır ve ekipteki herkes aynı bilgiye bakar. Türkiye'de günlük dilde "otel programı" ya da "otel yönetim sistemi" dendiğinde çoğu zaman kastedilen şey PMS'tir.</p>

<h2>Bir PMS'in her gün yaptığı 6 iş</h2>
<ol>
<li><strong>Rezervasyon:</strong> bütün odaların ve rezervasyonların takvimi, rezervasyon hangi kanaldan gelirse gelsin.</li>
<li><strong>Ön büro:</strong> check-in ve check-out; misafir bilgisi bir kez girilir.</li>
<li><strong>Oda durumu:</strong> dolu, boş, temizlenecek, hazır ya da arızalı.</li>
<li><strong>Housekeeping:</strong> bugün temizlenecek odaların listesi; temizlik ekibi kendisi günceller.</li>
<li><strong>Misafir hesabı (folyo):</strong> geceleme, ekstralar ve ödemeler konaklama boyunca işlenir.</li>
<li><strong>Kayıt:</strong> kimin neyi ne zaman değiştirdiği; hiçbir bilgi kaybolmaz.</li>
</ol>

<h2>PMS, kanal yöneticisi ve rezervasyon motoru: fark ne?</h2>
<table>
<thead><tr><th>Araç</th><th>Ne yapar?</th><th>Kim kullanır?</th></tr></thead>
<tbody>
<tr><td>PMS</td><td>Oteli yönetir: rezervasyon, oda, temizlik, hesap</td><td>Otel ekibi</td></tr>
<tr><td>Kanal yöneticisi (channel manager)</td><td>Müsaitlik ve fiyatı Booking, Expedia gibi sitelere gönderir, oradaki rezervasyonları geri getirir</td><td>Otel ekibi, arka planda</td></tr>
<tr><td>Rezervasyon motoru (booking engine)</td><td>Misafirin otelin kendi sitesinden doğrudan rezervasyon yapmasını sağlar</td><td>Misafir</td></tr>
</tbody>
</table>
<p>Küçük bir tesis yalnızca PMS ile başlayabilir. Kanal yöneticisi, aynı odaları birkaç sitede sattığınızda ve müsaitliği elle kapatmak çok zaman aldığında işe yarar.</p>

<h2>Bulut PMS nedir?</h2>
<p>Eski otel programları resepsiyondaki bilgisayara kurulur. Bulut PMS ise tarayıcıdan çalışır: bir şey yüklemezsiniz, programı telefondan açarsınız ve güncellemeler kendiliğinden gelir. Veriler sunucuda ve yedekli durur; resepsiyon bilgisayarı bozulduğunda kaybolmaz.</p>

<h2>Küçük bir otelin ne zaman PMS'e ihtiyacı olur?</h2>
<ul>
<li>Rezervasyonlar birden fazla kanaldan geliyorsa (telefon, WhatsApp, Booking).</li>
<li>Rezervasyonu birden fazla kişi alıyorsa.</li>
<li>Aynı odayı iki kez sattıysanız ya da az kalsın satacaksanız.</li>
<li>Misafirin hesabı çıkışta hatırlanmaya çalışılıyorsa.</li>
<li>KBS için misafir listesini her gün elle topluyorsanız.</li>
</ul>
<p>Bunlardan ikisi ya da daha fazlası size tanıdık geliyorsa, sade bir PMS her gün zaman kazandırır.</p>

<h2>Bir PMS'te neye dikkat etmeli?</h2>
<ol>
<li>Telefondan rahat kullanılıyor mu?</li>
<li>Kurulumu ve eğitimi kim yapıyor?</li>
<li>Veriler nerede saklanıyor, yedekleniyor mu?</li>
<li>Toplam fiyat ne: aylık ücret, kurulum, eğitim, destek ve KDV?</li>
<li>Booking ve Expedia bağlantısı bugün çalışan, onaylı bir bağlantı mı yoksa bir plan mı?</li>
</ol>

<h2>AXON PMS nerede duruyor?</h2>
<p>AXON PMS, pansiyonlar ve butik oteller için yapılmış bir bulut PMS'tir. Yukarıdaki altı işi tek ekranda yapar, telefondan açılır, KBS için günlük misafir listesini hazırlar; kurulumu ve eğitimi biz yaparız. Booking ve Expedia rezervasyonları aynı takvimde tutulur; bu kanallarla otomatik bağlantı henüz canlı değildir. Fiyatı ayda 79 $, misafir asistanıyla birlikte 129 $; kurulum bir kez 100 $ (KDV hariç). Seçim için <a href="/otel-programi">küçük ve butik oteller için otel programı</a> rehberine bakabilirsiniz.</p>
''',
        'faq': [
            ('PMS\'in açılımı nedir?', 'Property Management System, yani tesis yönetim sistemi. Otelcilikte rezervasyon, oda, temizlik ve misafir hesabını yöneten programın adıdır.'),
            ('PMS ile otel programı aynı şey mi?', 'Günlük dilde evet. "Otel programı" ya da "otel yönetim sistemi" dendiğinde genellikle PMS kastedilir.'),
            ('PMS ile kanal yöneticisi aynı şey mi?', 'Hayır. PMS oteli yönetir; kanal yöneticisi müsaitliğinizi Booking ve Expedia gibi sitelere bağlar. Bazı ürünler ikisini birlikte sunar.'),
            ('Beş odalı bir pansiyon PMS kullanır mı?', 'Evet. Rezervasyonlar birden fazla yerden geliyorsa ya da birden fazla kişi rezervasyon alıyorsa sade bir PMS küçük tesislerde de işe yarar.'),
            ('PMS için özel bir bilgisayar gerekir mi?', 'Bulut PMS için gerekmez. AXON PMS tarayıcısı olan bir telefon, tablet ya da bilgisayarla çalışır.'),
        ],
    },
    {
        'slug': 'ucretsiz-otel-programi',
        'related': ['otel-programi-fiyatlari', 'pms-nedir', 'otel-rezervasyon-takibi', 'pansiyon-programi'],
        'title': 'Ücretsiz Otel Programı mı, Excel mi, Ücretli PMS mi? | AXON PMS',
        'description': 'Ücretsiz otel programları ve Excel ile otel rezervasyon takibi: artıları, sınırları ve ne zaman ücretli bir otel programına geçmek gerektiği. Excel rezervasyon tablosu nasıl kurulur?',
        'eyebrow': 'Ücretsiz otel programı',
        'h1': 'Ücretsiz otel programı mı, Excel mi, ücretli bir PMS mi?',
        'lead': 'Küçük bir otel ya da pansiyon açtığınızda ilk soru genellikle şudur: ücretsiz bir program ya da Excel yetmez mi? Bazen yeter. Bu rehberde ücretsiz seçenekleri dürüstçe karşılaştırıyor, Excel ile düzenli bir rezervasyon tablosunun nasıl kurulacağını ve ne zaman ücretli bir programa geçmek gerektiğini anlatıyoruz.',
        'body': '''
<h2>"Ücretsiz otel programı" denince ne kastediliyor?</h2>
<ul>
<li><strong>Excel ya da Google E-Tablolar şablonları:</strong> gerçekten ücretsizdir ama bir program değil, bir tablodur.</li>
<li><strong>Deneme sürümleri:</strong> birkaç hafta ücretsizdir, sonra ücretli pakete geçmeniz istenir.</li>
<li><strong>Sınırlı ücretsiz paketler:</strong> az sayıda oda ya da az özellikle ücretsiz kullanılır; asıl ihtiyaç duyulan özellikler genellikle ücretlidir.</li>
<li><strong>Kanalların kendi panelleri:</strong> Booking gibi sitelerin panelleri ücretsizdir ama yalnızca o kanalın rezervasyonlarını gösterir.</li>
</ul>

<h2>Excel ile otel rezervasyon takibi nasıl yapılır?</h2>
<p>Excel'le başlayacaksanız tabloyu baştan düzgün kurmak en çok işinize yarar. İki sayfalı basit bir düzen öneriyoruz:</p>
<h3>1. sayfa: Rezervasyon listesi</h3>
<p>Her satır bir rezervasyon olsun. Sütunlar: rezervasyon no, misafir adı, telefon, giriş tarihi, çıkış tarihi, oda, kişi sayısı, fiyat, ön ödeme, kaynak (telefon, WhatsApp, Booking) ve not.</p>
<h3>2. sayfa: Doluluk takvimi</h3>
<p>Satırlarda odalar, sütunlarda günler olsun. Dolu günleri renkle işaretleyin. Bir rezervasyon girdiğinizde takvimde de o günleri boyamayı alışkanlık haline getirin.</p>
<h3>Excel'i daha güvenli kullanmak için</h3>
<ul>
<li>Dosyayı tek bir yerde tutun (örneğin Google E-Tablolar); bilgisayarlar arasında kopyalarını gezdirmeyin.</li>
<li>Rezervasyonu konuşma biter bitmez girin.</li>
<li>Her sabah bugünün ve yarının gelişlerini kontrol edin.</li>
<li>Dosyanın düzenli yedeğini alın.</li>
</ul>

<h2>Excel'in sınırları</h2>
<table>
<thead><tr><th></th><th>Excel / tablo</th><th>Otel programı (PMS)</th></tr></thead>
<tbody>
<tr><td>Aynı odayı iki kez satmak</td><td>Engellemez, siz fark etmelisiniz</td><td>Dolu oda tekrar satılamaz</td></tr>
<tr><td>Telefondan kullanım</td><td>Küçük ekranda zor</td><td>Telefona göre tasarlanır</td></tr>
<tr><td>Temizlik ve oda durumu</td><td>Ayrı tablo ya da sözlü</td><td>Aynı ekranda</td></tr>
<tr><td>Misafir hesabı</td><td>Elle hesaplanır</td><td>Konaklama boyunca oluşur</td></tr>
<tr><td>Kim neyi değiştirdi?</td><td>Görünmez</td><td>Her değişiklik kayıtlı</td></tr>
<tr><td>KBS misafir listesi</td><td>Elle derlenir</td><td>Hazır liste</td></tr>
</tbody>
</table>

<h2>Ücretsiz seçeneklerin gizli maliyeti</h2>
<p>Ücretsiz bir araç para istemez ama zaman ister. Her gün listeleri elle derlemek, kanalları tek tek kontrol etmek ve hataları düzeltmek saatler alır. Tek bir çift rezervasyonun telafisi (başka bir tesiste bir gece ve kötü bir yorum) çoğu zaman bir otel programının birkaç aylık ücretinden fazladır.</p>

<h2>Ne zaman ücretli bir programa geçmeli?</h2>
<ul>
<li>Rezervasyonlar birden fazla kanaldan geliyorsa.</li>
<li>Birden fazla kişi rezervasyon alıyorsa.</li>
<li>Bir kez bile aynı odayı iki kez sattıysanız.</li>
<li>Sezonda tablo yetişmez hale geliyorsa.</li>
</ul>
<p>Bu durumlarda sade bir PMS kendini hızla öder. AXON PMS ayda 79 $, kurulum bir kez 100 $ (KDV hariç); kurulumda Excel'inizdeki gelecek rezervasyonları biz aktarırız. Fiyat modellerini <a href="/otel-programi-fiyatlari">otel programı fiyatları</a> rehberinde karşılaştırdık.</p>
''',
        'faq': [
            ('Tamamen ücretsiz bir otel programı var mı?', 'Excel ve Google E-Tablolar şablonları ücretsizdir. Hazır otel programlarının ücretsiz sürümleri ise genellikle süre ya da özellik açısından sınırlıdır.'),
            ('Excel ile otel rezervasyonu takip edilir mi?', 'Edilir. Birkaç odalı ve tek kanaldan satış yapan bir tesis için düzenli bir tablo yeterli olabilir. Kanal ve çalışan sayısı arttıkça hata riski büyür.'),
            ('Excel dosyamı otel programına aktarabilir miyim?', 'Evet. AXON PMS kurulumunda gelecek tarihli rezervasyonlarınızı Excel\'den biz aktarırız.'),
            ('Ücretli bir program ne kadar tutar?', 'Modele göre değişir. AXON PMS ayda 79 $, misafir asistanıyla birlikte 129 $; kurulum bir kez 100 $. Fiyatlara KDV dahil değildir.'),
        ],
    },
    {
        'slug': 'otel-programi-fiyatlari',
        'offers': True,
        'related': ['ucretsiz-otel-programi', 'otel-programi', 'pms-nedir', 'pansiyon-programi'],
        'title': 'Otel Programı (PMS) Fiyatları: Neye Ödersiniz, Neye Dikkat Etmeli? | AXON PMS',
        'description': 'Otel programı ve pansiyon programı fiyatları nasıl belirlenir? Fiyatlandırma modelleri, kurulum ve destek gibi gizli maliyetler ve AXON PMS fiyatları: ayda 79 $, kurulum 100 $.',
        'eyebrow': 'Otel programı fiyatları',
        'h1': 'Otel programı fiyatları: neye ödersiniz, neye dikkat etmelisiniz?',
        'lead': 'Otel programı fiyatlarını karşılaştırmak zordur, çünkü her firma farklı bir model kullanır: oda başına, aylık sabit, lisans artı bakım ya da komisyon. Bu rehberde modelleri, sık atlanan maliyetleri ve AXON PMS\'in açık fiyatını anlatıyoruz.',
        'body': '''
<h2>Otel programlarında 4 fiyatlandırma modeli</h2>
<table>
<thead><tr><th>Model</th><th>Nasıl işler?</th><th>Dikkat edilecek nokta</th></tr></thead>
<tbody>
<tr><td>Oda başına aylık</td><td>Oda sayısı arttıkça ücret artar</td><td>Küçük tesiste uygun, büyüdükçe pahalanabilir</td></tr>
<tr><td>Aylık sabit ücret</td><td>Belirli bir paket için sabit aylık ücret</td><td>Pakete neyin dahil olduğu</td></tr>
<tr><td>Lisans artı yıllık bakım</td><td>Bir kez lisans, her yıl bakım ücreti</td><td>Yüksek başlangıç maliyeti ve güncelleme ücretleri</td></tr>
<tr><td>Komisyon</td><td>Rezervasyon başına yüzde</td><td>Doluluk arttıkça maliyet de artar</td></tr>
</tbody>
</table>

<h2>Sık atlanan maliyetler</h2>
<ul>
<li><strong>Kurulum:</strong> odaların, fiyatların ve kullanıcıların sisteme girilmesi.</li>
<li><strong>Veri aktarımı:</strong> mevcut rezervasyonların yeni sisteme taşınması.</li>
<li><strong>Eğitim:</strong> ekibin programı öğrenmesi.</li>
<li><strong>Destek:</strong> sorun çıktığında ulaşabileceğiniz biri, hangi dilde ve ne kadar sürede.</li>
<li><strong>Ek modüller:</strong> kanal yöneticisi, misafir mesajlaşması ya da raporlar ayrı ücretli olabilir.</li>
<li><strong>Vergi ve kur:</strong> fiyatın KDV dahil olup olmadığı ve hangi para biriminde olduğu.</li>
</ul>
<p>Teklif alırken "ilk yıl toplam ne ödeyeceğim?" diye sorun. Aylık ücret, kurulum, eğitim ve vergi birlikte hesaplandığında karşılaştırma netleşir.</p>

<h2>AXON PMS fiyatları</h2>
<table>
<thead><tr><th>Paket</th><th>Aylık</th><th>Neler dahil?</th></tr></thead>
<tbody>
<tr><td>AXON PMS</td><td>79 $</td><td>Rezervasyon takvimi, oda durumu, housekeeping, check-in / check-out, misafir hesabı, KBS misafir listesi, personel yetkileri</td></tr>
<tr><td>Suite</td><td>129 $</td><td>AXON PMS'teki her şey ve misafirlere WhatsApp, Instagram, web sohbeti ve e-postadan 7/24, kendi dillerinde cevap veren asistan; sunucu ve yapay zekâ kullanımı dahil</td></tr>
<tr><td>Kurumsal</td><td>350 $</td><td>Suite'teki her şey ve birden fazla tesis, kanallar onaylayınca Booking ve Expedia bağlantısı (henüz canlı değil), özel entegrasyonlar, öncelikli destek</td></tr>
</tbody>
</table>
<p>Kurulum AXON PMS ve Suite için bir kez 100 $'dır; Kurumsal pakette tesis sayısına ve entegrasyonlara göre yazılı teklifle belirlenir. Kuruluma odaların ve fiyatların sisteme girilmesi, mevcut rezervasyonların aktarılması, test ve ekip eğitimi dahildir. Fiyatlar ABD doları cinsindendir ve KDV dahil değildir.</p>

<h2>Bir hesap örneği</h2>
<p>AXON PMS'in aylık ücreti 79 $, yani günde yaklaşık 2,6 $'dır. Kurulumla birlikte ilk yıl toplamı 79 x 12 + 100 = 1.048 $ eder (KDV hariç). Bu tutarı, programın her gün kazandırdığı zamanla ve önlediği tek bir çift rezervasyonun maliyetiyle karşılaştırarak değerlendirebilirsiniz.</p>

<h2>Fiyat sorarken sormanız gereken 5 soru</h2>
<ol>
<li>Aylık ücrete neler dahil, neler ayrı ücretli?</li>
<li>Kurulum, veri aktarımı ve eğitim ücreti ne kadar?</li>
<li>Oda sayım artarsa fiyat değişir mi?</li>
<li>Fiyata KDV dahil mi, hangi para biriminde?</li>
<li>Sözleşme süresi ne, istediğimde bırakabilir miyim?</li>
</ol>
<p>Henüz bir programa ödeme yapmaya hazır değilseniz, <a href="/ucretsiz-otel-programi">ücretsiz otel programı ve Excel</a> rehberinde ücretsiz seçenekleri karşılaştırdık.</p>
''',
        'faq': [
            ('AXON PMS ne kadar?', 'Ayda 79 $. Misafir asistanıyla birlikte Suite paketi ayda 129 $. Kurulum bir kez 100 $. Birden fazla tesis için Kurumsal paket ayda 350 $. Fiyatlara KDV dahil değildir.'),
            ('Kurulum ücretine neler dahil?', 'Odaların ve fiyatların sisteme girilmesi, mevcut gelecek rezervasyonların aktarılması, test ve ekip eğitimi.'),
            ('Oda sayısına göre fiyat değişiyor mu?', 'Hayır, paketlerin aylık ücreti sabittir. AXON PMS ve Suite tek bir küçük tesis içindir; birden fazla tesis için Kurumsal paket ayda 350 $.'),
            ('Fiyatlar neden dolar cinsinden?', 'AXON PMS\'i farklı ülkelerdeki tesislere aynı fiyatla sunuyoruz. Fiyatlar ABD doları cinsindendir ve KDV dahil değildir.'),
            ('Booking ve Expedia bağlantısı fiyata dahil mi?', 'Kurumsal pakette yer alır, ancak otomatik bağlantı henüz canlı değil. Kanallar onaylayıp biz test ettikten sonra açılır.'),
        ],
    },
]
