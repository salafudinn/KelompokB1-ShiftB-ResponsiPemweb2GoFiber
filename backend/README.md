# Backend — Manajemen Tugas Tim (Go Fiber v3 + GORM + MySQL)

## Menjalankan Secara Lokal

1. Salin `.env.example` menjadi `.env` dan sesuaikan kredensial MySQL serta `JWT_SECRET`.
2. Pastikan database MySQL sudah dibuat (`manajemen_tugas_tim`).
3. Jalankan server:
   ```bash
   go mod tidy
   go run ./cmd/api
   ```
4. Cek health endpoint: `GET http://localhost:3000/api/status`.

## Kebijakan Role (RBAC)

- **Registrasi publik** (`POST /api/auth/register`) selalu menetapkan role `anggota`.
- **Manager (`manager`)**:
  - Membuat, mengubah, dan menghapus **Proyek**.
  - Menambah dan menghapus **Anggota Proyek**.
  - Membuat, mengubah seluruh field, dan menghapus **Tugas**.
  - Mengubah/menghapus **Komentar** apa pun.
- **Anggota (`anggota`)**:
  - Melihat Proyek, Anggota Proyek, Tugas, dan Komentar pada proyek tempat ia tergabung.
  - Mengubah **status** Tugas (`todo` / `in_progress` / `done`) khusus untuk tugas yang ditugaskan kepadanya (`assignee_id`).
  - Menambah komentar serta mengubah/menghapus komentar miliknya sendiri.