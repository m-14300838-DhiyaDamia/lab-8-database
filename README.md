# Lab 8: Platform Latihan ERD (My Bakery)

Platform web untuk Lab 8 (Entity-Relationship Diagram). Pelajar melukis ERD notasi Chen dan membina skema hubungan (relational schema) dalam pelayar. Markah dikira serta-merta dan disimpan dalam Google Sheet pensyarah. Jawapan hanya dipaparkan selepas pensyarah menanda **RELEASE_ANSWERS**.

## Kandungan repo

| Fail / folder | Kegunaan |
|---|---|
| `index.html` | Halaman web pelajar (GitHub Pages): pembina ERD, pembina skema, pemasa, semakan keputusan, papan pemuka pensyarah. Ada pautan video tutorial dan latihan sebelum mula. Hantar data ke Apps Script melalui `API_URL`. |
| `apps-script/Code.gs` | Kod pelayan Google Apps Script (API: semak no. matrik, simpan hantaran, kira markah, papan pemuka, semakan integriti). |
| `SETUP-GUIDE.md` | Panduan pemasangan langkah demi langkah (Bahasa Inggeris). |
| `lab-sheet/` | Lembaran soalan Lab 8 (versi REVISED, .docx). |
| `tutorial/` | Latihan "Sunny College" untuk pelajar belajar cara guna platform: video (`.mp4`), GIF, gambar langkah (`langkah/`), demo latihan (`latihan-demo.html`, buka terus dalam pelayar) dan kunci latihan (`AnswerKey-latihan.gs`). |

## Fail yang sengaja TIDAK ada di sini

Repo ini **awam**, jadi fail yang mendedahkan jawapan Lab 8 disimpan secara peribadi oleh pensyarah:

- `AnswerKey.gs` (skema jawapan dan pemberat markah). **Wajib** untuk pemasangan: ambil dari folder projek peribadi pensyarah (`lab8-platform/AnswerKey.gs`) dan tampal dalam Apps Script.
- Slaid jawapan Lab 8 (.pptx)
- `demo/` dan `walkthrough/` (demo dan video simulasi Bakery yang memaparkan jawapan)
- `SOALAN-DIKEMASKINI.md` (jadual semakan kardinaliti)

## Cara pasang (ringkas)

Pelajar guna pautan GitHub Pages: **https://m-14300838-dhiyadamia.github.io/lab-8-database/**

1. Dalam Google Sheet, buka **Extensions → Apps Script**.
2. Tampal `apps-script/Code.gs` dalam fail `Code.gs`. Tampal `AnswerKey.gs` (dari folder projek peribadi, bukan dari repo ini) dalam fail skrip `AnswerKey`.
3. **Deploy → Manage deployments → ✏️ Edit → Version: New version → Deploy**. Pautan /exec kekal sama. (Kali pertama: *Deploy → New deployment → Web app*, *Execute as: Me*, *Who has access: Anyone*.)
4. Jika pautan /exec berubah, kemas kini `API_URL` dalam `index.html`.
5. Kawal makmal melalui tab **Settings** (LAB_OPEN, RELEASE_ANSWERS, SHOW_LEADERBOARD, TOTAL_MINUTES = 90 minit (1 jam 30 minit) untuk kedua-dua misi; makmal 2 jam termasuk 10 minit video tutorial, LECTURER_PIN). Tukar PIN daripada 1234.

Butiran penuh ada dalam [SETUP-GUIDE.md](SETUP-GUIDE.md).
