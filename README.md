# Manajemen Tugas Tim

Aplikasi web full-stack untuk manajemen proyek, tugas tim, dan komentar berbasis role **Manager** dan **Anggota**.

## Anggota Kelompok & Job Desk

| Nama | NIM | Job desk | Endpoint atau halaman yang dikerjakan |
| --- | --- | --- | --- |
| Anggota 1 | H1H0240xx | Autentikasi, middleware JWT & RBAC | `/api/auth/*`, halaman Login & Register |
| Anggota 2 | H1H0240xx | CRUD Proyek & Keanggotaan Proyek | `/api/projects/*`, halaman Proyek |
| Anggota 3 | H1H0240xx | CRUD Tugas + Preload + Filter/Pagination | `/api/tasks/*`, halaman Tugas |
| Anggota 4 | H1H0240xx | CRUD Komentar & Integrasi/Deployment | `/api/tasks/:taskId/comments`, `/api/comments/*`, halaman Detail Tugas |

## Teknologi

- **Backend:** Go, Fiber v3, GORM, MySQL, `go-playground/validator`, `golang-jwt/jwt/v5`, `bcrypt`
- **Frontend:** React + Vite

## URL Deployment

- **Frontend:** https://...
- **Backend API:** https://... (Health check: `GET /api/status`)
- **Video Presentasi:** https://youtu.be/...

## Akun Uji (Demo)

| Role | Email | Password |
| --- | --- | --- |
| Manager | manager@demo.com | ... |
| Anggota | anggota@demo.com | ... |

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

| Method | Endpoint | Keterangan | Auth | Role |
| --- | --- | --- | --- | --- |
| GET | `/api/status` | Health check API | Tidak | Publik |
| POST | `/api/auth/register` | Registrasi akun (role default `anggota`) | Tidak | Publik |
| POST | `/api/auth/login` | Login & dapatkan JWT | Tidak | Publik |
| GET | `/api/auth/profile` | Ambil profil user dari token | Ya | Semua |
| POST | `/api/auth/logout` | Logout | Ya | Semua |
| GET | `/api/projects` | Daftar proyek (pagination + search) | Ya | Anggota/Manager |
| GET | `/api/projects/:id` | Detail proyek | Ya | Anggota/Manager |
| POST | `/api/projects` | Buat proyek baru | Ya | Manager |
| PUT | `/api/projects/:id` | Ubah proyek | Ya | Manager |
| DELETE | `/api/projects/:id` | Hapus proyek | Ya | Manager |
| GET | `/api/projects/:id/members` | Daftar anggota proyek | Ya | Anggota/Manager |
| POST | `/api/projects/:id/members` | Tambah anggota proyek | Ya | Manager |
| DELETE | `/api/projects/:id/members/:userId` | Hapus anggota proyek | Ya | Manager |
| GET | `/api/tasks` | Daftar tugas (pagination, filter `project_id`, `status`, `search`) | Ya | Anggota/Manager |
| GET | `/api/tasks/:id` | Detail tugas (`Preload` Project & Assignee) | Ya | Anggota/Manager |
| POST | `/api/tasks` | Buat tugas baru | Ya | Manager |
| PUT | `/api/tasks/:id` | Ubah tugas (Anggota: hanya status tugas sendiri) | Ya | Anggota/Manager |
| DELETE | `/api/tasks/:id` | Hapus tugas | Ya | Manager |
| GET | `/api/tasks/:taskId/comments` | Daftar komentar per tugas | Ya | Anggota/Manager |
| POST | `/api/tasks/:taskId/comments` | Tambah komentar pada tugas | Ya | Anggota/Manager |
| GET | `/api/comments/:id` | Detail komentar | Ya | Anggota/Manager |
| PUT | `/api/comments/:id` | Ubah komentar | Ya | Pemilik / Manager |
| DELETE | `/api/comments/:id` | Hapus komentar | Ya | Pemilik / Manager |