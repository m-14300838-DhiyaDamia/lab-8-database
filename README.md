# Lab 8: Platform Latihan ERD (My Bakery)

Platform web untuk Lab 8 (Entity-Relationship Diagram). Pelajar melukis ERD notasi Chen dan membina skema hubungan (relational schema) dalam pelayar. Markah dikira serta-merta dan disimpan dalam Google Sheet pensyarah. Jawapan hanya dipaparkan selepas pensyarah menanda **RELEASE_ANSWERS**.

## Kandungan repo

| Fail / folder | Kegunaan |
|---|---|
| `index.html` | Halaman utama GitHub Pages: butang **Mula Lab** ke pautan web app, pautan video tutorial dan latihan. |
| `apps-script/Code.gs` | Kod pelayan Google Apps Script (simpan hantaran, kira markah, papan pemuka pensyarah, semakan integriti). |
| `apps-script/Index.html` | Halaman web pelajar (pembina ERD, pembina skema, pemasa, semakan keputusan). |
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

1. Buka Google Sheet baharu, pilih **Extensions → Apps Script**.
2. Tampal `Code.gs`. Tambah fail skrip `AnswerKey` dan tampal `AnswerKey.gs` dari folder projek peribadi (bukan dari repo ini) dan fail HTML `Index`, kemudian tampal kandungan masing-masing.
3. **Deploy → New deployment → Web app**, *Execute as: Me*, *Who has access: Anyone*.
4. Salin pautan Web app dan beri kepada pelajar.
5. Kawal makmal melalui tab **Settings** (LAB_OPEN, RELEASE_ANSWERS, SHOW_LEADERBOARD, pemasa, LECTURER_PIN). Tukar PIN daripada 1234.

Butiran penuh ada dalam [SETUP-GUIDE.md](SETUP-GUIDE.md).
