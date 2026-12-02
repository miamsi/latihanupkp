# DSST Trainer — Anti-Hafal Edition (v2)

Latihan kecepatan visual & memori kerja gaya Digit Symbol Substitution Test. Situs statis murni (tanpa build step), siap deploy ke Vercel.

## Struktur

```
index.html    # halaman utama
style.css     # tema gelap / terang / kontras tinggi
symbols.js    # 6 bank simbol
app.js        # logika tes, riwayat, ekspor
favicon.svg
vercel.json   # cleanUrls + security headers
package.json
```

## Deploy ke Vercel

**Lewat CLI**

```bash
npm i -g vercel
cd dsst-trainer
vercel        # preview
vercel --prod # production
```

Saat ditanya framework pilih **Other**; build command dan output directory dikosongkan (root `.`).

**Lewat GitHub**

1. Push folder ini ke repo GitHub.
2. Di vercel.com → Add New → Project → import repo.
3. Framework Preset: **Other**, Build Command kosong, Output Directory kosong → Deploy.

**Jalan lokal:** `npm run dev` (memakai `npx serve`).

## Fitur variasi

- **Format tes:** berbasis waktu (30–180 detik) atau berbasis target (20–120 jawaban benar, adu cepat).
- **Kesulitan:** 5 / 7 / 9 / 12 pasangan kunci.
- **6 bank simbol:** geometris, Yunani/teknis, bentuk berwarna, pola titik 3×3, emoji, campuran.
- **5 strategi anti-hafal:** acak tiap N soal, ganti 3 simbol + tukar posisi, acak tombol, acak total, standar per sesi.
- **Arah:** angka→simbol, simbol→angka, atau campuran per soal.
- **Mode memori:** tabel kunci disembunyikan setelah waktu menghafal; tombol Intip (tombol `I`) kena penalti 1,5 detik. Jam berhenti saat menghafal.
- **Aturan salah:** lanjut atau wajib ulang, plus penalti kunci tombol 300–1000 ms.
- **Preset cepat**, **Tantangan Harian** (seed tanggal, soal sama untuk semua orang di hari itu), dan kolom **seed** manual.
- **Hasil:** akurasi, laju per menit, skor bersih, streak, grafik ritme, rincian per angka & per arah, rekor per konfigurasi.
- **Riwayat** tersimpan di browser (localStorage), ekspor TSV/CSV.
- Tema gelap/terang/kontras tinggi, efek suara opsional, dukungan keyboard (`1–9`, `0`, `-`, `=`).

Hasil bersifat indikatif untuk latihan, bukan tes klinis.
