# Warung Dapur21 — Website 3D (Prototype)

Prototype satu halaman yang menggabungkan semua konsep 3D Three.js untuk
Warung Dapur21 (Bandung) ke dalam satu website. Tanpa build step:
HTML + CSS + JavaScript module, Three.js via CDN (jsdelivr, three@0.185.1).

## Konsep yang terpasang (urutan halaman)

1. **Hero "Piring Melayang"** — piring 3D berputar dengan foto asli Ayam
   Geprek dark moody sebagai tekstur permukaan, uap partikel, cabai/daun/tomat
   melayang, parallax mengikuti kursor, status buka/tutup live (WIB).
2. **Marquee** nama 16 menu.
3. **Etalase 3D Interaktif** — counter oranye, etalase kaca 6 nampan, papan
   DAPUR 21 kuning, kompor + panci mengepul, nampan berpenutup meluncur ke
   3 stasiun menu (Ayam Geprek / Ayam Bakar / Soto Ayam), drag orbit terbatas,
   tour otomatis saat idle. Palet final etalase tanpa hijau
   (krem/kuning/oranye/cokelat).
4. **Anatomi Ayam Geprek (exploded)** — slider memisahkan 6 lapisan
   (kerupuk, sambal, ayam, nasi, lalapan, piring) dengan label aktif.
5. **Best Seller flip card** — kartu 3D transform CSS, foto dark moody asli.
6. **Daftar Menu 16 item** — filter kategori + pencarian, foto asli, tanpa harga.
7. **Nasi Box Interaktif** — kotak 3D terbuka dengan sekat; pilihan
   lauk/pendamping/sayur mengubah isi + label sekat, ringkasan, dan CTA
   WhatsApp berisi kombinasi terpilih.
8. **Meja Prasmanan 3D** — meja panjang 16 piring bertekstur foto menu,
   kamera menyusuri meja mengikuti scroll, label menu aktif.
9. **Tumpeng Berputar + Konfeti Bumbu** — klik lauk/tombol paket untuk info
   Paket Nasi Box / Tumpeng Spesial / Catering & Prasmanan.
10. **Pesan Antar** — kartu ShopeeFood / GrabFood / GoFood (tautan ke
    dapur21.my.id) dan WhatsApp 0821-1863-4634.
11. **Peta 3D Mini Warung** — bangunan warung, pin berdenyut, rute animasi
    dari jalan utama, tombol Google Maps.
12. **Cursor Trail Bumbu** — partikel kecil mengikuti kursor (desktop saja).

## Performa / mobile

- Setiap scene Three.js lazy-init saat section mendekat viewport
  (IntersectionObserver), render pause saat tidak terlihat, dan scene
  di-dispose setelah keluar viewport (maks. 3 renderer hidup).
- DPR dibatasi maks 1.5 (hero 2).
- Di layar < 760px atau `prefers-reduced-motion`, scene berat (etalase,
  prasmanan) diganti fallback gambar/grid yang tetap rapi; cursor trail mati.
- Canvas tidak menghalangi scroll sentuh (`touch-action: pan-y`), semua CTA
  adalah HTML di atas canvas.
- Foto menu di-resize maks 700px JPG kualitas 80 (`assets/menu/`).

## Struktur

```
index.html          struktur halaman
style.css           gaya (hijau gelap/krem/oranye/kuning, editorial)
ui.js               data menu dan UI (tanpa Three.js)
scenes.js           semua scene Three.js
assets/menu/*.jpg   16 foto menu dark moody (700px)
assets/img/         figur etalase final (fallback)
```

## Deploy ke Vercel (static)

Tanpa build step — framework preset **Other**, root directory folder ini,
build command kosong, output directory `.`.

- Via dashboard: import repo GitHub ini di vercel.com → Deploy.
- Via CLI: `npx vercel --prod` dari folder ini.

## Catatan

- Harga menu sengaja tidak ditampilkan (belum ada daftar harga resmi);
  pengunjung diarahkan bertanya via WhatsApp.
- Tautan ShopeeFood/GrabFood/GoFood masih mengarah ke https://dapur21.my.id
  sebagai placeholder — ganti dengan tautan toko resmi bila sudah siap.
- Basis visual: identitas live dapur21.my.id (hijau gelap/krem/oranye/kuning)
  digabung palet etalase final tanpa hijau untuk scene etalase.
