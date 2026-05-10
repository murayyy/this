# Depomax Pro - Depo Yönetim Sistemi

Modern ve güçlü bir depo/sipariş yönetim sistemi. Ürünleri yönet, siparişleri takip et, raporları görüntüle.

## Özellikler

✨ **Dashboard** - Gerçek zamanlı istatistikler ve grafikler
📦 **Ürün Yönetimi** - Ürün ekleme, silme, kategorilendirme
📋 **Sipariş Takibi** - Siparişleri oluştur ve izle
📊 **Raporlar** - Detaylı rapor ve analiz
⚙️ **Ayarlar** - Depo ayarları, tema, yedekleme
🔄 **Excel İçe/Dışa Aktarma** - Toplu ürün aktarımı
💾 **Otomatik Yedekleme** - LocalStorage ile veri güvenliği
📱 **Responsive Tasarım** - Tüm cihazlarda uyumlu

## Kurulum

### 1. GitHub'a Push Etme

```bash
cd depomax-pro

git add .
git commit -m "Initial commit - Depomax Pro"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/depomax-pro.git
git push -u origin main
```

### 2. Netlify'de Yayınlama

**Seçenek A: Netlify CLI kullanarak**
```bash
npm install -g netlify-cli
netlify deploy --prod
```

**Seçenek B: Web arayüzü kullanarak**
1. https://app.netlify.com'a git
2. "Connect from Git" seçeneğini tıkla
3. GitHub hesabını bağla
4. depomax-pro reposunu seç
5. Deploy et

## Kullanım

### Yeni Sipariş Oluşturma
1. Siparişler sekmesine git
2. "Yeni Sipariş" butonuna tıkla
3. Sipariş adı ve ürünleri gir
4. Oluştur

### Ürün İçe Aktarma
1. Siparişler sekmesinde "Excel İçe Aktar" tıkla
2. Excel dosyasını seç
3. Otomatik olarak içe aktarılacak

### Rapor Görüntüleme
1. Raporlar sekmesine git
2. Tüm istatistikleri ve performans verilerini görüntüle

## Dosya Yapısı

```
depomax-pro/
├── index.html          # Ana sayfa
├── css/
│   └── style.css       # Tüm stiller
├── js/
│   └── app.js          # Tüm fonksiyonalite
├── netlify.toml        # Netlify ayarları
└── README.md           # Bu dosya
```

## Teknolojiler

- HTML5
- CSS3 (Flexbox, Grid)
- Vanilla JavaScript (ES6+)
- XLSX.js (Excel işlemleri)
- Chart.js (Grafikler)
- Font Awesome (İkonlar)

## Veritabanı

LocalStorage kullanılır. Veriler tarayıcıda saklanır.

## Yedekleme

Ayarlar sekmesinden:
- **Yedek Al** - Tüm verileri JSON dosyası olarak indir
- **Geri Yükle** - Önceki yedekten geri yükle
- **Tümünü Sil** - Tüm verileri temizle

## Responsive Tasarım

- Desktop: Tam özellik
- Tablet: Optimized layout
- Mobile: Touch-friendly interface

## Lisans

MIT

## Destek

Sorun ya da soru için GitHub Issues'i kullan.

---

**Depomax Pro** - Depo yönetimini basitleştirin! 🚀
