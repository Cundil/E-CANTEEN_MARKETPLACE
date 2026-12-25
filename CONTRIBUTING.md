# Berkontribusi pada QuickByte

Ikuti [instalasi lokal](README.md). Gunakan database pengembangan tersendiri dan data sintetis. Diskusikan perubahan kontrak API atau schema sebelum implementasi.

## Sebelum membuka pull request

1. Buat branch untuk satu perubahan. Ikuti struktur route dan gaya TypeScript yang ada.
2. Jalankan pemeriksaan berikut dari root. Hentikan server development sebelum build di direktori yang sama.
3. Uji alur yang berubah di layar sempit dan desktop. Untuk perubahan vendor, periksa pemisahan data antar-lapak.
4. Cantumkan tujuan perubahan, hasil tes, dan langkah migrasi bila diperlukan. Lampirkan tangkapan layar tanpa data pribadi untuk perubahan visual.

```sh
(cd backend && npx prisma validate && npx prisma generate && npx tsc --noEmit)
(cd frontend && npx tsc --noEmit --incremental false)
(cd backend && env -u LAPAK_TEST_DATABASE_URL node --require tsx/cjs --test tests/lapak.test.cjs)
npm run build --prefix backend
npm run build --prefix frontend
```

Sertakan lockfile jika dependensi berubah. Perbarui template environment dengan nama variabel dan nilai contoh yang aman. Simpan kredensial, unggahan, log dan salinan data di luar Git. Tinjau diff sebelum membagikan perubahan.
