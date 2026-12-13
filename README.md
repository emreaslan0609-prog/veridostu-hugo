# VeriDostu — Türkçe yapay zekâ rehberi

Yapay zekâ araçlarını kullanım alanlarına göre keşfetmek için Hugo tabanlı statik katalog. Araç açıklamaları Türkçedir; model ve abonelik tabloları ayrı kaynaklardan güncellenir.

- Yayın adresi: <https://emreaslan0609-prog.github.io/veridostu-hugo/>
- Ücretsiz tarayıcı araçları: <https://tools.veridostu.com/>
- İletişim: <bilgi@veridostu.com>

## Yerel derleme

Hugo **0.122.0**, Python **3.9+** ve tarayıcı testleri için Node.js **22+** kullanılır.

```bash
# Güncel harici tablolar isteğe bağlıdır; ağ erişimi gerektirir.
python3 scripts/fetch_models.py
python3 scripts/fetch_prices.py

python3 scripts/build_site.py
python3 tests/check_site.py public
python3 scripts/serve_preview.py
```

Önizleme: `http://127.0.0.1:4173/veridostu-hugo/`. Hugo farklı bir yerdeyse `python3 scripts/build_site.py --hugo /hugo/dosyasının/yolu` kullanın.

Derleme, `exampleSite/` içeriğini ve tema dosyalarını `.build/` altında birleştirip `public/` üretir. Depo köküne içerik veya yapılandırma kopyalamaz. Üretilen katalog ve detay dosyaları Git’e eklenmez; her dağıtımda kaynaktan hazırlanır.

## Araçlar ve detay sayfaları

Kaynak: `datasets/ai-toolbox.json`. Türkçe açıklamalar: `datasets/translations-tr.json`.

`python3 scripts/build_catalog.py`:

- Aynı URL’nin birden fazla kayıtta bulunmasını kontrol eder.
- Türkçe açıklamaları katalogla birleştirir.
- `exampleSite/data/webstack.json` verisini hazırlar.
- Her araç için `/araclar/ad-urlkimliği/` biçiminde kalıcı bir detay yolu oluşturur.
- Detaylarda kategori, fiyat modeli, resmi site, kaynak ve düzeltme bağlantısı sunar.

Araç adını değiştirmek yolun ad kısmını değiştirir; yayımlanmış bir sayfanın yolunu değiştirirken eski adres için Hugo `aliases` yönlendirmesi planlayın. URL kimliği, farklı araçların aynı ada sahip olmasından doğabilecek çakışmaları engeller.

Araç kartı detay sayfasına, kartın yanındaki yönlendirme simgesi aracın resmi sitesine gider. Katalogdaki fiyat modeli canlı fiyat teklifi veya bağımsız doğrulama anlamına gelmez.

## Gezinme ve arama

`static/assets/js/veridostu.js` menü, tema ve tarayıcı içi aramayı yönetir; mevcut tema renklerini, arama bandını ve kart düzenini değiştirmez. Eski `app-mini.js` / `app-anim.js` gezinme kodları yüklenmez. Arama `?q=` parametresini günceller; başka bir arama servisine yönlendirme yapmaz. Türkçe harfler normalize edilir.

Mevcut tema görünümü korunur. Menü, sabit genişlikteki panelin `clip-path` ile açılmasıyla çalışır; yüzlerce katalog kartını yeniden boyutlandırmaz. Escape ile kapatma, klavye odağı, mobil arka plan ve azaltılmış hareket tercihi desteklenir.

Ana sayfa dışındaki gezinme bağlantıları Hugo `relURL` ve `Site.Home.RelPermalink` üzerinden üretilir. GitHub Pages alt dizini korunur. Ücretsiz araç bağlantıları `https://tools.veridostu.com/` adresine gider.

## Araç önerisi ve sponsorlu listeleme

- `/arac-ekle/`: ücretsiz araç önerisi, mevcut kayıt düzeltmesi ve bozuk bağlantı bildirimi.
- `/sponsorlu-listeleme/`: sponsorlu yerleşim ve iş birliği başvurusu.

Formlar sunucuya veri göndermez ve başvuruyu otomatik kaydetmez. Zorunlu alanlar doğrulandıktan sonra gözden geçirilebilir bir taslak, `mailto:bilgi@veridostu.com` bağlantısı ve kopyalama seçeneği oluşturulur. Gönderim kullanıcının e-posta uygulamasında yapılır. “Gönderildi” veya “Başvurunuz alındı” mesajı gösterilmez. E-posta uygulaması kurulu olmayan veya uzun `mailto` bağlantılarını desteklemeyen cihazlarda metin kopyalanabilir.

Doğrudan form teslimi, otomatik yanıt, başvuru paneli veya spam koruması istenirse ayrıca bir form arka ucu / hizmeti bağlanmalıdır. E-posta anahtarlarını tarayıcı JavaScript’ine koymayın.

Sponsorlu kayıtlar için kaynak veride `sponsored: true` kullanılır. İlgili kart ve detayda **Sponsorlu** etiketi ve dış bağlantılarda `rel="sponsored"` üretilir. Form başvurusu ödeme veya rezervasyon oluşturmaz; fiyat, süre ve yerleşim ayrıca netleştirilir.

## SEO ve sitemap

Ortak şablon her sayfa için title, açıklama, canonical, Open Graph, Twitter ve JSON-LD metaverisi üretir. Araç detayları `SoftwareApplication` ve `BreadcrumbList` içerir; doğrulanmamış fiyat, puan veya yorum şeması oluşturulmaz. Liste sayfalarının sayfalaması kendi canonical adresini kullanır.

Hugo, ana sayfa, araç detayları, sözlük ve kurumsal sayfaları kapsayan `sitemap.xml` üretir; `robots.txt` sitemap’i gösterir. 404 sayfası indekslemeye kapalıdır. Paylaşım görseli `static/assets/images/veridostu-share.png` dosyasındadır.

Özel alan adına geçerken `exampleSite/config.toml` içindeki `baseURL` değerini güncelleyin ve barındırma/DNS ayarlarını ayrıca yapın. Yalnızca başlık veya logo değiştirmek canlı alan adı yapılandırması yapmaz.

## Testler

```bash
npm ci
npx playwright install chromium
python3 scripts/build_site.py
npm test
npm run test:e2e
```

Statik kontrol tüm HTML sayfalarını, site içi kaynakları ve bağlantı hedeflerini, araç detaylarını, JSON-LD, canonical, Open Graph ve sitemap kapsamını denetler. Tarayıcı testleri arama, Hakkımızda dönüşü, menü, kategori geçişleri, araç detayları, başvuru taslağı ve 320 / 390 / 1440 piksel görünümlerini kapsar.

Yüklü Chrome’u kullanmak için `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` ortam değişkenini ayarlayabilirsiniz. Önizleme görselleri `.tmp/` altında üretilir. Testler e-posta göndermez ve harici hizmetleri ziyaret etmez.

## Yayınlama

`.github/workflows/hugo.yml`, `main` güncellemelerinde, manuel başlatmada ve günlük zamanlamada verileri hazırlar, derler, doğrular ve `public/` çıktısını GitHub Pages’e dağıtır. Harici veri kaynaklarının erişilebilir olması ve Pages ayarlarının etkin olması gerekir. Günlük veri aktarımı otomatik editoryal doğrulama anlamına gelmez.

## Kaynaklar ve lisans

Tema: [WebStack-Hugo](https://github.com/shenweiyan/WebStack-Hugo), MIT. Özgün lisans `LICENSE` dosyasında korunur. Araç kataloğu izin bildirimleri `datasets/ai-toolbox-license.md` içinde; diğer veri kaynakları ve atıflar [Hakkımızda](exampleSite/content/about.md) sayfasında açıklanır. Ürün adları ve logoları sahiplerine aittir.

## Otomatik işler ve eski dosyalar

Fork kaynağından kod çeken veya birleştiren bir senkronizasyon iş akışı yoktur. Günlük Pages işi yalnızca sizin deponuzun kodunu derler; model/fiyat kaynakları veri olarak alınır. Eski `code-sync` iş akışı, kullanılmayan tema JavaScript dosyaları, eski katalog kopyası ve tasarım arşivleri kaldırılmıştır. Kaynak ve lisans atıfları Hakkımızda ile lisans dosyalarında korunur.
