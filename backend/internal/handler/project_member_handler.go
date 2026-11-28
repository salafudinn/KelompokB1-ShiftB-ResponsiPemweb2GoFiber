package handler

import (
	"strconv"

	"github.com/gofiber/fiber/v3"
	"gorm.io/gorm"

	"github.com/salafudinn/Pemweb2-Responsi-KelompokB1/backend/internal/model"
)

type ProjectMemberHandler struct {
	DB *gorm.DB
}

type addMemberRequest struct {
	UserID uint `json:"user_id"`
}

func (h *ProjectMemberHandler) ListMembers(c fiber.Ctx) error {
	userID, ok := getUserID(c)
	if !ok {
		return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{"success": false, "message": "Unauthorized"})
	}
	pid, err := strconv.Atoi(c.Params("id"))
	if err != nil {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"success": false, "message": "Proyek tidak ditemukan"})
	}
	var project model.Project
	if err := h.DB.First(&project, pid).Error; err != nil {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"success": false, "message": "Proyek tidak ditemukan"})
	}
	// access: member or manager_id
	if project.ManagerID != userID {
		var cnt int64
		h.DB.Model(&model.ProjectMember{}).Where("project_id = ? AND user_id = ?", project.ID, userID).Count(&cnt)
		if cnt == 0 {
			return c.Status(fiber.StatusForbidden).JSON(fiber.Map{"success": false, "message": "Akses ditolak"})
		}
	}
	var members []model.ProjectMember
	h.DB.Where("project_id = ?", pid).Find(&members)
	// fetch user details
	userIDs := make([]uint, 0, len(members))
	for _, m := range members {
		userIDs = append(userIDs, m.UserID)
	}
	var users []model.User
	if len(userIDs) > 0 {
		h.DB.Where("id IN ?", userIDs).Find(&users)
	} else {
		users = []model.User{}
	}
	// map to safe response
	type safeUser struct {
		ID    uint   `json:"id"`
		Name  string `json:"name"`
		Email string `json:"email"`
		Role  string `json:"role"`
	}
	out := make([]safeUser, 0, len(users))
	for _, u := range users {
		out = append(out, safeUser{ID: u.ID, Name: u.Name, Email: u.Email, Role: string(u.Role)})
	}
	return c.Status(fiber.StatusOK).JSON(fiber.Map{"success": true, "message": "OK", "data": out})
}

func (h *ProjectMemberHandler) AddMember(c fiber.Ctx) error {
	if !isManagerRole(c) {
		return c.Status(fiber.StatusForbidden).JSON(fiber.Map{"success": false, "message": "Akses ditolak"})
	}
	pid, err := strconv.Atoi(c.Params("id"))
	if err != nil {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"success": false, "message": "Proyek tidak ditemukan"})
	}
	var project model.Project
	if err := h.DB.First(&project, pid).Error; err != nil {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"success": false, "message": "Proyek tidak ditemukan"})
	}
	var req addMemberRequest
	if err := c.Bind().Body(&req); err != nil || req.UserID == 0 {
		return c.Status(fiber.StatusUnprocessableEntity).JSON(fiber.Map{"success": false, "message": "Validasi gagal", "errors": fiber.Map{"user_id": "user_id wajib diisi dan harus berupa angka"}})
	}
	// user exists?
	var user model.User
	if err := h.DB.First(&user, req.UserID).Error; err != nil {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"success": false, "message": "User tidak ditemukan"})
	}
	// already member?
	var cnt int64
	h.DB.Model(&model.ProjectMember{}).Where("project_id = ? AND user_id = ?", pid, req.UserID).Count(&cnt)
	if cnt > 0 {
		return c.Status(fiber.StatusConflict).JSON(fiber.Map{"success": false, "message": "User sudah menjadi anggota proyek ini"})
	}
	pm := model.ProjectMember{ProjectID: uint(pid), UserID: req.UserID}
	if err := h.DB.Create(&pm).Error; err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"success": false, "message": "Gagal menambahkan anggota"})
	}
	return c.Status(fiber.StatusCreated).JSON(fiber.Map{"success": true, "message": "Anggota ditambahkan", "data": fiber.Map{"project_id": pid, "user_id": req.UserID}})
}

func (h *ProjectMemberHandler) RemoveMember(c fiber.Ctx) error {
	if !isManagerRole(c) {
		return c.Status(fiber.StatusForbidden).JSON(fiber.Map{"success": false, "message": "Akses ditolak"})
	}
	pid, err := strconv.Atoi(c.Params("id"))
	if err != nil {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"success": false, "message": "Proyek tidak ditemukan"})
	}
	uid, err := strconv.Atoi(c.Params("userId"))
	if err != nil {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"success": false, "message": "Anggota tidak ditemukan di proyek ini"})
	}
	var project model.Project
	if err := h.DB.First(&project, pid).Error; err != nil {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"success": false, "message": "Proyek tidak ditemukan"})
	}
	if uint(uid) == project.ManagerID {
		return c.Status(fiber.StatusUnprocessableEntity).JSON(fiber.Map{"success": false, "message": "Tidak dapat menghapus pemilik/manager proyek dari daftar anggota"})
	}
	res := h.DB.Where("project_id = ? AND user_id = ?", pid, uid).Delete(&model.ProjectMember{})
	if res.Error != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"success": false, "message": "Gagal menghapus anggota"})
	}
	if res.RowsAffected == 0 {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"success": false, "message": "Anggota tidak ditemukan di proyek ini"})
	}
	return c.Status(fiber.StatusOK).JSON(fiber.Map{"success": true, "message": "Anggota dihapus", "data": nil})
}
