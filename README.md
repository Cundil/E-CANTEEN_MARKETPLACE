# QuickByte E-Canteen

Marketplace kantin SMK Rajapolah. Pembeli dapat memilih menu dari beberapa lapak tanpa membuat akun. Satu checkout menghasilkan pesanan dan pembayaran QRIS terpisah untuk setiap lapak. Penjual mengelola menu, antrean, notifikasi pengambilan, dan laporan omzet.

## Teknologi dan struktur

| Lokasi | Isi |
| --- | --- |
| [frontend](frontend/) | Next.js 15 App Router, React 19, TypeScript, Tailwind CSS dan Zustand |
| [backend/src](backend/src/) | Express, TypeScript, API REST dan antrean melalui Server-Sent Events |
| [backend/prisma](backend/prisma/) | Schema PostgreSQL, migrasi dan seed lokal |
| [backend/scripts](backend/scripts/) dan [tests](backend/tests/) | Upgrade database lama dan tes penomoran lapak |
| [docker-compose.yml](docker-compose.yml) | PostgreSQL 16 dengan volume persisten |
| [docs](docs/) | Panduan produk, desain, API dan operasi |

## Instalasi lokal

Gunakan Node.js 22, npm dan Docker Compose. Jalankan perintah dari root proyek. Untuk instalasi yang sudah berjalan, pertahankan file environment dan kunci enkripsi yang ada.

```sh
npm ci --prefix backend
npm ci --prefix frontend
cp -n backend/.env.example backend/.env
cp -n frontend/.env.example frontend/.env.local
```

### Konfigurasi

Isi [template backend](backend/.env.example) di salinan lokal `backend/.env`.

- Untuk database baru, isi `POSTGRES_PASSWORD` dan ganti `REPLACE_ME` pada `DATABASE_URL` dengan nilai yang sama. Gunakan nilai heksadesimal agar aman dipakai di URL.
- Buat nilai berbeda untuk `JWT_SECRET` dan `ENCRYPTION_KEY`. Jalankan `openssl rand -hex 32` secara terpisah untuk setiap nilai. Simpan hasilnya hanya di environment lokal.
- Isi `SEED_VENDOR_PASSWORD` hanya jika membuat data demo lokal. Minimal delapan karakter. `INVITE_CODE` bersifat opsional.
- [Template frontend](frontend/.env.example) hanya memuat URL publik API. Lihat [integrasi](docs/integrations.md) untuk konfigurasi pembayaran.

### Database

```sh
docker compose --env-file backend/.env up -d postgres
docker compose --env-file backend/.env ps
```

Tunggu PostgreSQL siap. Untuk **database baru**, jalankan migrasi dan buat Prisma Client.

```sh
cd backend
npx prisma migrate deploy
npx prisma generate
```

Opsional, jalankan `npm run prisma:seed` hanya pada database demo lokal kosong. Untuk **database lama**, ikuti [panduan upgrade](docs/troubleshooting.md) sebelum memulai backend. Mengganti variabel Docker tidak mengganti kata sandi pada volume lama.

## Menjalankan aplikasi

Dari root proyek, jalankan setiap perintah di terminal terpisah.

```sh
npm run dev --prefix backend
npm run dev --prefix frontend
```

Buka [katalog pembeli](http://localhost:3000), [login penjual](http://localhost:3000/vendor/login) atau [status API](http://localhost:4000/api/v1/health).

## Build dan pengujian

```sh
npm run build --prefix backend
npm run build --prefix frontend
(cd backend && node --require tsx/cjs --test tests/lapak.test.cjs)
```

Kosongkan `LAPAK_TEST_DATABASE_URL` untuk simulasi. Build frontend memerlukan akses ke Google Fonts. Baca [panduan kontribusi](CONTRIBUTING.md) untuk pemeriksaan tambahan.

## Dokumentasi

- [Panduan pengguna](docs/user-guide.md) · [Kebutuhan produk](docs/prd.md) · [Desain](docs/design.md)
- [Arsitektur](docs/architecture.md) · [ERD](docs/erd.md) · [API](docs/api.md)
- [Integrasi](docs/integrations.md) · [Pemecahan masalah](docs/troubleshooting.md)
