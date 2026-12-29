# Bootcamp API: Secure & Scalable REST API

Versi 1.0  ·  28 Desember 2026  ·  Penyusun: Umar Sahid (Mentor)  ·  Sesi: Day-68 AI Boost Lab

## 1. Ringkasan

Bootcamp API adalah REST API untuk mengelola **kelas**, **siswa**, dan **akun pengguna** sebuah bootcamp. API dibangun dengan Node.js, Express 5, Sequelize, MySQL, dan Redis.

Fitur dasarnya sudah berjalan. Rilis ini memperbaiki daftar kelas yang error, menutup celah keamanan, dan menyiapkan API untuk menerima lebih banyak pengguna. Dokumen ini menjadi acuan pengerjaan dan pengujian, sekaligus konteks saat memakai AI assistant.

## 2. Masalah yang diselesaikan

| Kondisi sebelum rilis | Dampak | Prioritas |
|---|---|---|
| `GET /api/classes` selalu membalas 500 | Daftar kelas tidak bisa dibuka | P0 |
| Semua endpoint `/api/students` bisa diakses tanpa login | Email dan nomor HP siswa bisa dibaca, diubah, dan dihapus siapa saja | P0 |
| Login bisa dicoba tanpa batas | Password bisa ditebak otomatis (brute force) | P1 |
| `sort` dan `per_page` di daftar kelas tidak dibatasi | Query bisa error atau membebani database | P1 |
| `JWT_SECRET` boleh kosong atau pendek | Login gagal, atau token lebih mudah dipalsukan | P1 |
| Tidak ada security header dan aturan CORS | Perlindungan standar browser belum aktif; frontend di domain lain ditolak | P2 |

## 3. Tujuan dan ukuran keberhasilan

| Tujuan | Ukuran berhasil |
|---|---|
| Daftar kelas bisa dipakai | `GET /api/classes` membalas 200 dengan filter, sort, dan pagination |
| Data pribadi terlindungi | Seluruh endpoint siswa membalas 401 tanpa token dan 403 untuk role yang tidak berhak |
| Login tahan tebak password | Percobaan gagal ke-6 dalam 15 menit dari IP yang sama membalas 429 |
| Beban database terkendali | Maksimal 100 data per halaman; daftar yang sama dilayani dari cache selama 60 detik |
| Perubahan aman dilakukan | Seluruh test otomatis lolos lewat `npm test` |

## 4. Pengguna dan hak akses

Setiap akun memiliki satu role. Pendaftaran publik selalu menghasilkan role `student`. Admin pertama dibuat lewat seeder.

| Aksi | Tanpa login | Student | Mentor | Admin |
|---|---|---|---|---|
| Register dan login | Ya | Ya | Ya | Ya |
| Lihat daftar dan detail kelas | Tidak | Ya | Ya | Ya |
| Tambah, ubah, hapus kelas | Tidak | Tidak | Tidak | Ya |
| Lihat daftar dan detail siswa | Tidak | Tidak | Ya | Ya |
| Tambah, ubah, hapus siswa | Tidak | Tidak | Tidak | Ya |

## 5. Ruang lingkup

### Termasuk

- Autentikasi: register, login, token JWT.
- CRUD kelas dan siswa, dengan soft delete.
- Filter, sort, pagination, dan cache untuk daftar data.
- Pengamanan API: hak akses, rate limit, security header, CORS, batas ukuran body, pemeriksaan env.
- Test otomatis dan kumpulan request untuk uji manual.

### Tidak termasuk

- Endpoint mentor, enrollment, dan payment (tabelnya sudah ada di database).
- Tampilan web atau aplikasi mobile.
- Reset password, verifikasi email, login sosial, dan refresh token.
- Deployment ke server production.

## 6. User story dan kriteria penerimaan

### US-1 Melihat daftar kelas

Sebagai pengguna yang sudah login, saya ingin mencari kelas sesuai kategori dan harga supaya cepat menemukan kelas yang cocok.

- Hanya kelas aktif yang tampil, lengkap dengan nama mentor.
- Bisa difilter dengan `category`, `min_price`, dan `max_price`.
- `sort` hanya menerima `class_name`, `category`, `price`, `start_date`. Nilai lain membalas 400.
- `per_page` bernilai 1 sampai 100. Response memuat `total` dan `total_page` yang benar.

### US-2 Mengelola kelas

Sebagai admin, saya ingin menambah, mengubah, dan menghapus kelas supaya informasinya selalu terbaru.

- Data tidak valid membalas 400 beserta daftar field yang salah.
- `mentor_id` yang tidak terdaftar membalas 404.
- Kelas yang dihapus tidak tampil lagi, tetapi datanya tetap tersimpan (`is_active = false`).
- Cache daftar kelas dibersihkan setiap ada perubahan.

### US-3 Melindungi data siswa

Sebagai pengelola bootcamp, saya ingin data siswa hanya dilihat pihak yang berhak supaya privasi siswa terjaga.

- Tanpa token membalas 401; role `student` membalas 403.
- Mentor hanya bisa melihat. Admin bisa mengelola penuh.
- Email siswa tidak boleh kembar.

### US-4 Masuk dengan aman

Sebagai pengguna, saya ingin akun saya sulit dibobol.

- Password minimal 8 karakter, disimpan sebagai hash bcrypt, dan tidak pernah dikirim di response.
- Email salah dan password salah menghasilkan pesan yang sama.
- Token berlaku 60 menit.
- Setelah 5 kali gagal dalam 15 menit, percobaan berikutnya membalas 429.

## 7. Daftar endpoint

Base URL lokal: `http://localhost:3000`. Token dikirim lewat header `Authorization: Bearer <token>`.

| Method | Path | Akses | Sukses |
|---|---|---|---|
| POST | `/api/auth/register` | Publik | 201 |
| POST | `/api/auth/login` | Publik, dibatasi | 200 |
| GET | `/api/classes` | Semua role | 200 |
| GET | `/api/classes/:id` | Semua role | 200 |
| POST | `/api/classes` | Admin | 201 |
| PUT | `/api/classes/:id` | Admin | 200 |
| DELETE | `/api/classes/:id` | Admin | 200 |
| GET | `/api/students` | Admin, mentor | 200 |
| GET | `/api/students/:id` | Admin, mentor | 200 |
| POST | `/api/students` | Admin | 201 |
| PUT | `/api/students/:id` | Admin | 200 |
| DELETE | `/api/students/:id` | Admin | 200 |

### Isi body

| Endpoint | Field wajib |
|---|---|
| Register | `full_name`, `email`, `password` (8–72 karakter), `confirm_password` |
| Login | `email`, `password` |
| Kelas (POST, PUT) | `class_name`, `category`, `price` (bilangan bulat, minimal 0), `start_date`, `mentor_id` |
| Siswa (POST, PUT) | `full_name`, `email`, `city`, `phone` (maksimal 20 karakter) |

## 8. Format response

Semua endpoint memakai bentuk yang sama: `code`, `message`, dan `data`.

```
{
  "code": 200,
  "message": "Success get All Class",
  "data": {
    "metadata": { "page": 1, "per_page": 1, "total": 3, "total_page": 3 },
    "data": [
      {
        "class_id": 1,
        "class_name": "SQL Fundamentals",
        "category": "Data",
        "price": 1500000,
        "start_date": "2026-12-01",
        "mentor_id": 1,
        "is_active": true,
        "mentors": { "mentor_id": 1, "full_name": "Umar Sahid" }
      }
    ]
  }
}
```

```
{
  "code": 400,
  "message": "Sort must be one of: class_name, category, price, start_date",
  "data": [
    {
      "field": "sort",
      "message": "Sort must be one of: class_name, category, price, start_date"
    }
  ]
}
```

| Status | Kapan dipakai |
|---|---|
| 400 | Input tidak valid, JSON rusak, atau email siswa sudah dipakai |
| 401 | Token tidak ada, salah, atau kedaluwarsa; login gagal |
| 403 | Sudah login, tetapi role tidak berhak |
| 404 | Data atau route tidak ditemukan |
| 409 | Email akun sudah terdaftar |
| 413 | Body lebih dari 10 KB |
| 429 | Terlalu banyak request |
| 500 | Kesalahan server; detailnya hanya dicatat di log server |

## 9. Data

Menggunakan database `bootcamp_db` yang sudah ada.

| Tabel | Kolom utama | Dipakai API |
|---|---|---|
| `classes` | `class_id`, `class_name`, `category`, `price`, `start_date`, `mentor_id`, `is_active` | Ya |
| `mentors` | `mentor_id`, `full_name`, `email`, `is_active` | Dibaca untuk relasi kelas |
| `students` | `student_id`, `full_name`, `email`, `city`, `phone`, `created_at`, `is_active` | Ya |
| `users` | `user_id`, `full_name`, `email`, `password` (hash), `role` | Ya |
| `enrollments`, `payments` | Pendaftaran dan pembayaran kelas | Belum |

Relasi: satu mentor memiliki banyak kelas. Tabel `users` dan `students` belum terhubung.

## 10. Kebutuhan non-fungsional

| Kode | Area | Kebutuhan |
|---|---|---|
| NF-1 | Rate limit | 100 request per menit per IP untuk semua endpoint; login 5 kali gagal per 15 menit per IP |
| NF-2 | Header | Security header lewat `helmet`; `x-powered-by` tidak dikirim |
| NF-3 | CORS | Hanya origin di env `CORS_ORIGINS` yang diizinkan |
| NF-4 | Konfigurasi | Server menolak menyala jika env wajib kosong atau `JWT_SECRET` kurang dari 32 karakter; `.env` tidak masuk Git |
| NF-5 | Token | JWT hanya diverifikasi dengan algoritma HS256 |
| NF-6 | Cache | Daftar kelas dan siswa di-cache 60 detik di Redis; jika Redis mati, API tetap berjalan |
| NF-7 | Stateless | Sesi login tidak disimpan di server, sehingga aplikasi bisa dijalankan lebih dari satu instance |

## 11. Risiko dan batasan

- **Hitungan rate limit disimpan di memori.** Jika API berjalan di beberapa instance, hitungan perlu dipindah ke Redis. Jika berada di belakang proxy, `trust proxy` harus diatur.
- **Token tidak bisa dicabut sebelum 60 menit.** Perubahan role baru berlaku setelah login ulang.
- **Akun admin bawaan seeder** hanya untuk belajar. Password wajib diganti lewat `ADMIN_PASSWORD` sebelum dipakai di luar komputer lokal.
- **Masih ada 8 temuan moderate di** `npm audit` dari dependensi `sequelize`. Perbaikan otomatisnya menurunkan Sequelize ke versi 3, jadi tidak dijalankan.

## 12. Definisi selesai

- [ ] Semua kriteria penerimaan US-1 sampai US-4 terpenuhi.
- [ ] `npm test` lolos seluruhnya.
- [ ] Request di `security.http` menghasilkan status sesuai keterangannya.
- [ ] `.env` tidak ada di repository dan `.env.example` tersedia.
- [ ] README menjelaskan cara menjalankan project.
