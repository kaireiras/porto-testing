# Rakai Portfolio — Design Spec & Hallmark Prompts

Dokumentasi ini merangkum arah desain, keputusan visual, aturan tata letak, dan kumpulan prompt untuk membangun website portofolio **Rakai** menggunakan **Hallmark** di **Antigravity CLI**.

---

## 1. Konsep & Arah Estetika
* **Gaya Utama:** Barebone Minimalist bertemu **Y2K Techno / Early-2000s Vector Abstraction** (terinspirasi estetika *Chapter3 / Jens*).
* **Prinsip:** Tanpa ornamen UI generik (tanpa garis pemisah horizontal/hairline, tanpa *top bar* / *footer*, tanpa angka indeks `01/02/03`, tanpa *rounded corners*).
* **Interaksi Utama:** Latar belakang vektor 3D hidup (animasi & *parallax* mouse) yang bereaksi terhadap halaman yang sedang aktif.

---

## 2. Sistem Visual

### Palet Warna (High-Contrast Electric Blue Y2K)
| Elemen | Warna | Keterangan |
| :--- | :--- | :--- |
| Background Utama | `#0000FF` | Biru elektrik murni |
| Teks & Navigasi | `#FFFFFF` | Putih murni untuk keterbacaan tajam |
| Highlight Box (Teks) | `#1A4DFF` atau `#2962FF` | Kotak solid rapat di belakang teks (`border-radius: 0px`) |
| Hover / Active Invert | `#FFFFFF` (bg) + `#0000FF` (teks) | Opsi kontras saat *hover* menu |
| Shard Highlight | `#FFFFFF`, `#B3D9FF`, `#66B2FF` | Sisi terang pecahan vektor 3D |
| Shard Mid-tone | `#0000B3`, `#000080`, `#1A33CC` | Sisi gelap/bayangan biru tua |
| Shard Accent / Depth | `#050510` | Hitam pekat untuk kontras kedalaman |
| Wireframe & Debris | `rgba(255,255,255,0.45)`, `#00FFFF` | Garis panduan tipis, *crosshairs* (`+`), serpihan mikro |

### Tipografi
* **Font Utama:** `Space Grotesk` (Google Fonts) dengan fallback sans-serif tegas.
* **Judul (`Hi, I'm Rakai`):** Weight `500–600`, `letter-spacing: -0.03em`.
* **Highlight Block:** Menggunakan `display: inline` atau `width: fit-content` dengan padding rapat (`2px 6px` hingga `4px 8px`), sudut tajam (`0px`).

---

## 3. Struktur Halaman (Barebone Layout)

1. **Landing Screen**
   * **Kiri – Tengah Atas:** Ledakan vektor 3D Y2K intensitas penuh (*bleed* keluar tepi kiri, atas, bawah), dengan *wireframe* tipis dan serpihan mikro menjalar sampai tepi kanan atas agar tidak terasa terputus.
   * **Kanan Bawah:** Satu blok *right-aligned* berisi:
     * `Hi, I'm Rakai` (dengan kotak *highlight*)
     * `a software engineer` (dengan kotak *highlight*)
     * *Spacing vertikal* `24px–32px`
     * Menu: `projects`, `experience`, `about`

2. **Projects (3 Kolom)**
   * **Kiri:** Judul `projects` + daftar proyek (*Web Profile Dokter Hewan Fanina*, *Uptime*, *CleanSweep*, *Dashboards*).
   * **Tengah:** Detail `date` dan `briefing`.
   * **Kanan:** Kotak *placeholder* gambar + tautan `click to go to the website` di bawahnya.
   * **Kiri Bawah:** Tautan polos `go back`.

3. **Experience (3 Kolom)**
   * Format sama seperti Projects untuk **Gadjah Mada Robotic Team**.
   * Kotak preview kanan dilengkapi titik indikator *carousel* sederhana.
   * **Kiri Bawah:** Tautan polos `go back`.

4. **About (1 Kolom)**
   * Satu kolom baca tenang berisi `Hi, I'm Rakai` / `a software engineer`, heading `About`, teks bio, dan tautan `back to menu`.

---

## 4. Perilaku Latar Belakang (Responsive to View)
* **Landing:** Ledakan vektor 3D aktif penuh di sisi kiri-tengah, bereaksi halus terhadap gerakan mouse (*parallax* & sedikit rotasi perspektif).
* **Sub-halaman (`projects`, `experience`, `about`):** Kanvas vektor bergeser menjauh ke sudut kanan/kanan-bawah atau turun *opacity*-nya (`0.18–0.25`) agar seluruh teks putih di kolom baca tetap tajam dan tidak tertabrak pecahan solid.
* **Aksesibilitas:** Menghormati `prefers-reduced-motion: reduce`.

---

## 5. Kumpulan Prompt Siap Pakai (Antigravity CLI + Hallmark)

### A. Prompt Master (Build / Reset Total)
```text
use hallmark custom to build a minimalist portfolio for Rakai, a software engineer, combining a strict barebone layout with a living early-2000s Y2K techno abstract background (inspired by Chapter3 / Jens aesthetics).

Strict UI rules:
- Pure electric blue (#0000FF) background and pure white (#FFFFFF) foreground text.
- Font: Space Grotesk (Google Fonts), letter-spacing -0.03em and weight 500–600 on "Hi, I'm Rakai".
- Apply a tight blocky text highlight box (#1A4DFF or #2962FF, 0px border-radius, tight padding) directly behind "Hi, I'm Rakai" and "a software engineer". On navigation hover, show a clean blocky highlight box or invert to white bg / #0000FF text.
- NO borders, NO horizontal dividers, NO header/footer bars, NO index numbers (01, 02, 03), NO extra paragraphs, NO rounded corners.

Layout (4 views):
1. Landing: Bottom-right right-aligned stack ONLY — "Hi, I'm Rakai" / "a software engineer" directly above (24px–32px gap) the stacked links: "projects", "experience", "about".
2. Projects: 3-column master-detail layout (left list: Web Profile Dokter Hewan Fanina, Uptime, CleanSweep, Dashboards; middle: date & briefing; right: flat image placeholder box + "click to go to the website" below). Bottom-left: "go back".
3. Experience: Same 3-column layout for Gadjah Mada Robotic Team with simple dot indicators inside the preview box. Bottom-left: "go back".
4. About: Single quiet reading column with intro, "About" heading, bio text, and "back to menu".

Animated Y2K Background Canvas (z-index: -1, pointer-events: none):
- Dense radial 3D vector burst (60–100+ overlapping extruded polygons, razor-sharp shards, crystalline spires) anchored left-center, bleeding off the left/top/bottom edges.
- Colors: pure white (#FFFFFF), icy cyan/pale blue (#B3D9FF, #66B2FF), deep cobalt/navy (#0000B3, #000080, #1A33CC), stark jet black (#050510) undersides, plus semi-transparent white & cyan (#00FFFF) wireframes, dashed guide lines, crosshairs (+), and micro-debris.
- Extend thin wireframe rays, dashed guides, and micro-debris to the top-right edge to balance the empty right side without crowding the bottom-right menu.
- Continuous slow breathing + gentle mouse parallax.
- On Projects, Experience, and About views: smoothly shift/push the shards away or reduce opacity (~0.18–0.25) so all text columns stay crisp and completely unobstructed on #0000FF.
- Respect prefers-reduced-motion: reduce.
```

### B. Prompt Tambahan Cepat (Iterasi)
* **Mengubah kepadatan/keseimbangan kanan atas:**
  ```text
  Extend several delicate wireframe rays, dashed guide lines, and tiny crosshairs (+) from the main cluster all the way to the right and top-right edges, plus a few tiny floating cyan/white debris triangles in the upper-right empty space. Keep the bottom-right text area clean.
  ```
* **Menyesuaikan efek kotak highlight pada teks:**
  ```text
  Add a tight, blocky highlight box (#2962FF, 0px border-radius, tight padding) behind [sebutkan teks/menu], or invert to solid #FFFFFF background with #0000FF text on hover.
  ```