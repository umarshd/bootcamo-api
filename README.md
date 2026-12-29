# Bootcamp API

REST API untuk mengelola kelas, siswa, dan akun bootcamp. Dibangun dengan Node.js, Express 5, Sequelize, MySQL, dan Redis. Kebutuhan lengkapnya ada di [docs/PRD.md](docs/PRD.md).

## Menjalankan dengan Docker

Cukup punya Docker. Node.js, MySQL, dan Redis tidak perlu dipasang di laptop.

```bash
cp .env.example .env        # lalu isi DB_PASSWORD dan JWT_SECRET
docker compose up -d --build
docker compose exec api npx sequelize-cli db:migrate
docker compose exec api npx sequelize-cli db:seed:all
```

Buka http://localhost:3000/health. `docker compose down` mematikan semuanya dan datanya tetap ada. `docker compose down -v` ikut menghapus datanya.

## CI/CD

`.github/workflows/deploy.yml` berjalan setiap ada push ke `main`:

1. **test**: `npm ci` dan `npm test`
2. **build**: image dikirim ke `ghcr.io/<akun>/<repo>` dengan tag `latest` dan kode commit
3. **deploy**: server mengambil image, menjalankan migration, lalu menyalakannya

Job deploy baru aktif setelah variable `DEPLOY_ENABLED` diisi `true` dan empat secret ini ada: `SSH_HOST`, `SSH_USER`, `SSH_PRIVATE_KEY`, `SSH_KNOWN_HOSTS`. Di server, buat `~/bootcamp-api/.env` dari contoh `.env.prod.example`.

Rollback di server: isi `IMAGE_TAG` di `.env` dengan kode commit lama, lalu `docker compose -f compose.prod.yaml up -d --wait`.

## Menjalankan tanpa Docker

Butuh Node.js dan MySQL yang sudah berisi `bootcamp_db` (seed Day-47). Redis opsional: tanpa Redis, API tetap jalan tanpa cache.

```bash
npm install
cp .env.example .env        # lalu isi DB_PASSWORD dan JWT_SECRET
npx sequelize-cli db:migrate
npx sequelize-cli db:seed:all
npm run dev
```

Seeder membuat akun `admin@bootcamp.com` / `admin12345`, khusus untuk belajar di komputer lokal. Kalau akun itu sudah ada di database, lewati perintah `db:seed:all`.

## Menguji

- `npm test` menjalankan test otomatis tanpa database.
- `security.http` berisi request untuk VS Code REST Client.

## Endpoint

| Method | Path | Akses |
|---|---|---|
| GET | /health | Publik, untuk cek kesehatan |
| POST | /api/auth/register | Publik |
| POST | /api/auth/login | Publik, dibatasi |
| GET | /api/classes, /api/classes/:id | Semua role |
| POST, PUT, DELETE | /api/classes | Admin |
| GET | /api/students, /api/students/:id | Admin, mentor |
| POST, PUT, DELETE | /api/students | Admin |
