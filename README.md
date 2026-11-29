# Manajemen Tugas Tim

Aplikasi web full-stack untuk manajemen proyek, tugas tim, dan komentar berbasis role **Manager** dan **Anggota**.

## Anggota Kelompok & Job Desk

| Nama                             | NIM       | Job desk                                | Endpoint atau halaman yang dikerjakan                                                                                                                                                                |
| -------------------------------- | --------- | --------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Bintang Nugraha Putra            | H1H024045 | Setup database, auth, CRUD Proyek       | `internal/config/*`, `internal/model/*`, `internal/middleware/*`, `internal/router/router.go`, `internal/handler/project_handler.go`, `internal/handler/project_member_handler.go`,`cmd/api/main.go` |
| Muhammad Aziz Ihza Fahriza Salam | H1H024050 | Integrasi backend & frontend, DevOps    | `client.js`, `services.js`, `AuthContext.jsx`, `ProtectedRoute.jsx`, `LoginPage.jsx`, `RegisterPage.jsx`, `TasksPage.jsx`, setup Vite                                                                |
| Muhammad Imam Salafudin          | H1H024067 | Crud Comment, Crud Task, Router Backend | task_handler.go, comment_handler.go, task.go, comment.go, validator.go, role.go, router.go, main.go                                                                                                  |
| Fathah Ikhwansyah                | H1H024063 | .                                       | .                                                                                                                                                                                                    |

## Teknologi

- **Backend:** Go, Fiber v3, GORM, MySQL, `go-playground/validator`, `golang-jwt/jwt/v5`, `bcrypt`
- **Frontend:** React + Vite

## URL Deployment

- **Frontend:** https://taskflow.zeehza.site
- **Backend API:** https://taskflow.zeehza.site/api/status
- **Video Presentasi:** https://www.youtube.com/watch?v=vpgbbZETJP4
  
## Akun Uji (Demo)

| Role    | Email            | Password   |
| ------- | ---------------- | ---------- |
| Manager | manager@demo.com | manager123 |
| Anggota | anggota@demo.com | ...        |

## Cara Menjalankan Secara Lokal

### Backend

```bash
cd backend
cp .env.example .env
# sesuaikan DB_* dan JWT_SECRET di .env
go mod tidy
go run ./cmd/api
```

## Dokumentasi API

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
