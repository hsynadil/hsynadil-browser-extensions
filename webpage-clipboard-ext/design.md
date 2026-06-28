# Hsynadil Tasarım Sistemi Kılavuzu (Design Spec)

Bu dosya, projede **hsynadil.com**'a ait modern, karanlık mod ve volt yeşili vurgulu Bento tasarım sisteminin tutarlı bir şekilde uygulanması için oluşturulmuştur. AI kodlama yardımcılarının (Gemini, Cursor, Windsurf vb.) bu kuralları okuyup uygulaması gerekmektedir.

---

## 🔗 Stil Entegrasyonu
Projede CSS yüklemek için doğrudan aşağıdaki CDN bağlantısını `<head>` içine ekleyin:
```html
<link rel="stylesheet" href="https://hsynadil-main-design.vercel.app/theme.css">
```

---

## 🎨 Tasarım Kimliği & Renkler
- **Ana Arka Plan:** Tam Siyah (#000000)
- **Vurgu (Accent) Rengi:** Volt / Neon Lime-Green (`#ccff00`)
- **İkincil / Yardımcı Renkler:** Nötr Koyu Gri Tonları (`#0a0a0a`, `#171717`, `#262626`)
- **Tipografi:** Başlıklar ve metinler için `Outfit` (sans-serif), kod ve etiketler için `JetBrains Mono` (monospace).

---

## 📐 Bento Grid Yapısı (Web Projeleri)
Masaüstünde 3 kolonlu (`repeat(3, 1fr)`) ve satır yüksekliği `288px` olan Bento yerleşimi kullanılır:

```html
<div class="hs-bento-grid">
  <!-- Standart 1x1 Kart -->
  <div class="hs-card hs-col-span-1">
    <div class="hs-card-media">
      <img src="gorsel.jpg" alt="Açıklama">
    </div>
    <div class="hs-card-details">
      <svg class="hs-card-icon" ...></svg>
      <div class="hs-card-title">Kart Başlığı</div>
      <div class="hs-card-subtitle">Alt Başlık</div>
    </div>
  </div>
</div>
```

---

## 🧩 Tarayıcı Eklentileri ve Dar Arayüzler (Compact UI)
Eklenti popup'ları veya mobil görünümler (`320px` - `450px`) için kurallar:
- **Dikey Akış:** Kolonlar dikey yığılmalıdır (tek kolonlu grid veya flex).
- **Aktif Kartlar:** Odaktaki kartlara `.hs-card.hs-active` verilerek doğrudan Volt rengi kenarlık sağlanmalıdır.
- **Form Elemanları:** 
  - Butonlar için `.hs-btn-action`
  - Açılıp kapanan switchler için `.hs-switch` ve `.hs-slider`
  - Giriş alanları için `.hs-input` ve `.hs-select`
  - Etiketler için `.hs-tag` ve `.hs-tag-close` sınıfları kullanılmalıdır.

### Örnek Form ve Toggle Switch Yapısı:
```html
<div class="hs-card">
  <div class="hs-switch-container">
    <div>
      <div class="hs-switch-label">Otomatik Mod</div>
      <div class="hs-switch-sub">Açıklama metni buraya gelir</div>
    </div>
    <label class="hs-switch">
      <input type="checkbox" checked>
      <span class="hs-slider"></span>
    </label>
  </div>
  
  <div class="hs-input-group" style="margin-top: 12px;">
    <input type="text" class="hs-input" placeholder="Veri girin...">
    <button class="hs-btn-action" style="width: auto;">Ekle</button>
  </div>
</div>
```

---

## 💡 AI Ajanları İçin Kodlama Talimatı
> **Kural:** Volt (`#ccff00`) haricinde hiçbir renk (kırmızı, mavi, sarı vb.) arayüze eklenemez. Kartların üzerine gelindiğinde ikonların rengi Volt'a döner ve kart içeriği X ekseninde yumuşak bir şekilde sağa (`translateX(6px)`) kayar. Tüm geçişler `var(--hs-transition-fast)` ile yapılmalıdır.
