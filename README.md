# Manajemen Tugas Tim (TaskFlow)
> Aplikasi web full-stack untuk manajemen proyek, pembagian tugas tim, dan diskusi komentar berbasis role **Manager** dan **Anggota**.

---

## 📌 Informasi Kelompok
- **Nomor Kelompok:** Kelompok B1
- **Shift Praktikum:** Shift B

---

## 👥 Anggota Kelompok

| No | Nama Lengkap | NIM | Shift Awal | Shift Akhir | Jobdesk / Kontribusi | Endpoint / File yang Dikerjakan | Link Video Penjelasan |
|---|---|---|---|---|---|---|---|
| 1 | Bintang Nugraha Putra | H1H024045 | Shift B | Shift B | Setup database, autentikasi, CRUD Proyek & Keanggotaan | `internal/config/*`, `internal/model/*`, `internal/middleware/*`, `internal/router/router.go`, `internal/handler/project_handler.go`, `internal/handler/project_member_handler.go`, `cmd/api/main.go` | [YouTube](https://www.youtube.com/watch?v=vpgbbZETJP4) |
| 2 | Muhammad Aziz Ihza Fahriza Salam | H1H024050 | Shift B | Shift B | Integrasi backend & frontend, DevOps & Deployment | `client.js`, `services.js`, `AuthContext.jsx`, `ProtectedRoute.jsx`, `LoginPage.jsx`, `RegisterPage.jsx`, `TasksPage.jsx`, setup Vite | [YouTube](https://www.youtube.com/watch?v=vpgbbZETJP4) |
| 3 | Muhammad Imam Salafudin | H1H024067 | Shift D | Shift B | CRUD Tugas, CRUD Komentar, RBAC & Router Backend | `task_handler.go`, `comment_handler.go`, `task.go`, `comment.go`, `validator.go`, `role.go`, `router.go`, `main.go` | [YouTube](https://www.youtube.com/watch?v=vpgbbZETJP4) |
| 4 | Fathah Ikhwansyah | H1H024063 | Shift A | Shift B | Frontend desain: tampilan halaman (JSX) dan CSS | `LoginView.jsx`, `RegisterView.jsx`, `ProjectsView.jsx`, `TasksView.jsx`, `TaskDetailView.jsx`, `NotFoundView.jsx`, `ui.jsx`, `Layout.jsx`, `labels.js`, `styles.css` | [YouTube](https://www.youtube.com/watch?v=vpgbbZETJP4) |

---

## 📖 Deskripsi Aplikasi
**Manajemen Tugas Tim (TaskFlow)** membantu tim proyek mengorganisasi pekerjaan secara terstruktur. Aplikasi ini memisahkan hak akses antara **Manager** (yang membuat proyek, mengatur anggota proyek, membuat/menugaskan tugas) dan **Anggota** (yang dapat memantau proyek tempat ia tergabung, memperbarui progres status tugas miliknya, serta berdiskusi melalui komentar).

---

## ⚙️ Penjelasan Teknis

### 1. Teknologi (Tech Stack)
- **Backend:** Go + Fiber v3
- **ORM:** GORM
- **Frontend:** React + Vite + CSS
- **Database:** MySQL
- **Library / Package:** `go-playground/validator`, `golang-jwt/jwt/v5`, `bcrypt`, `godotenv`

### 2. Fitur Utama & Modul
- **Autentikasi & Otorisasi:** Register (default role `anggota`), Login (JWT dengan masa berlaku), Profil, Logout, serta guard RBAC (`middleware.Auth` & `middleware.Role("manager")`).
- **Modul Proyek & Keanggotaan:** CRUD Proyek oleh Manager, pagination & pencarian proyek, serta kelola anggota proyek (`project_members`).
- **Modul Tugas:** CRUD Tugas dengan relasi `Project` & `Assignee` (`Preload`), pagination, filter (`project_id`, `status`), pencarian, serta pembatasan update status oleh Anggota pada tugas miliknya.
- **Modul Komentar:** CRUD Komentar pada tugas dengan `Preload("User")` dan validasi kepemilikan saat ubah/hapus.

### 3. Skema Data Singkat
- `users` (1 : N) `projects` (sebagai `manager_id`)
- `projects` (M : N) `users` melalui tabel `project_members`
- `projects` (1 : N) `tasks`
- `users` (1 : N) `tasks` (sebagai `assignee_id`)
- `tasks` (1 : N) `comments` dan `users` (1 : N) `comments`

---

## 🌐 URL Deployment & Akun Uji (Demo)

- **Frontend:** https://taskflow.zeehza.site
- **Backend API:** https://taskflow.zeehza.site/api/status
- **Video Presentasi:** https://www.youtube.com/watch?v=vpgbbZETJP4

| Role    | Email            | Password   |
| ------- | ---------------- | ---------- |
| Manager | manager@demo.com | manager123 |
| Anggota | anggota@demo.com | ...        |

---

## 🚀 Panduan Instalasi Lokal

```bash
# Clone repository
git clone https://github.com/salafudinn/Pemweb2-Responsi-KelompokB1.git
cd Pemweb2-Responsi-KelompokB1

# 1. Jalankan Backend (Go Fiber)
cd backend
cp .env.example .env
# Sesuaikan DB_HOST, DB_USER, DB_PASSWORD, DB_NAME, dan JWT_SECRET di .env
go mod tidy
go run ./cmd/api

# 2. Jalankan Frontend (React + Vite) di terminal terpisah
cd ../frontend
cp .env.example .env
npm install
npm run dev
```

---

## 📚 Dokumentasi API

| Method | Endpoint                            | Keterangan                                                         | Auth  | Role              |
| ------ | ----------------------------------- | ------------------------------------------------------------------ | ----- | ----------------- |
| GET    | `/api/status`                       | Health check API                                                   | Tidak | Publik            |
| POST   | `/api/auth/register`                | Registrasi akun (role default `anggota`)                           | Tidak | Publik            |
| POST   | `/api/auth/login`                   | Login & dapatkan JWT                                               | Tidak | Publik            |
| GET    | `/api/auth/profile`                 | Ambil profil user dari token                                       | Ya    | Semua             |
| POST   | `/api/auth/logout`                  | Logout                                                             | Ya    | Semua             |
| GET    | `/api/projects`                     | Daftar proyek (pagination + search)                                | Ya    | Anggota/Manager   |
| GET    | `/api/projects/:id`                 | Detail proyek                                                      | Ya    | Anggota/Manager   |
| POST   | `/api/projects`                     | Buat proyek baru                                                   | Ya    | Manager           |
| PUT    | `/api/projects/:id`                 | Ubah proyek                                                        | Ya    | Manager           |
| DELETE | `/api/projects/:id`                 | Hapus proyek                                                       | Ya    | Manager           |
| GET    | `/api/projects/:id/members`         | Daftar anggota proyek                                              | Ya    | Anggota/Manager   |
| POST   | `/api/projects/:id/members`         | Tambah anggota proyek                                              | Ya    | Manager           |
| DELETE | `/api/projects/:id/members/:userId` | Hapus anggota proyek                                               | Ya    | Manager           |
| GET    | `/api/tasks`                        | Daftar tugas (pagination, filter `project_id`, `status`, `search`) | Ya    | Anggota/Manager   |
| GET    | `/api/tasks/:id`                    | Detail tugas (`Preload` Project & Assignee)                        | Ya    | Anggota/Manager   |
| POST   | `/api/tasks`                        | Buat tugas baru                                                    | Ya    | Manager           |
| PUT    | `/api/tasks/:id`                    | Ubah tugas (Anggota: hanya status tugas sendiri)                   | Ya    | Anggota/Manager   |
| DELETE | `/api/tasks/:id`                    | Hapus tugas                                                        | Ya    | Manager           |
| GET    | `/api/tasks/:taskId/comments`       | Daftar komentar per tugas                                          | Ya    | Anggota/Manager   |
| POST   | `/api/tasks/:taskId/comments`       | Tambah komentar pada tugas                                         | Ya    | Anggota/Manager   |
| GET    | `/api/comments/:id`                 | Detail komentar                                                    | Ya    | Anggota/Manager   |
| PUT    | `/api/comments/:id`                 | Ubah komentar                                                      | Ya    | Pemilik / Manager |
| DELETE | `/api/comments/:id`                 | Hapus komentar                                                     | Ya    | Pemilik / Manager |
