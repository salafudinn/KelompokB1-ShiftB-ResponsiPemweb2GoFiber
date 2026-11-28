package handler

import (
	"strconv"
	"strings"

	"github.com/gofiber/fiber/v3"
	"gorm.io/gorm"

	"github.com/salafudinn/Pemweb2-Responsi-KelompokB1/backend/internal/model"
)

type ProjectHandler struct {
	DB *gorm.DB
}

type projectRequest struct {
	Name        string `json:"name"`
	Description string `json:"description"`
}

func getUserID(c fiber.Ctx) (uint, bool) {
	v := c.Locals("user_id")
	switch val := v.(type) {
	case float64:
		return uint(val), true
	case int:
		return uint(val), true
	case int64:
		return uint(val), true
	case uint:
		return val, true
	default:
		return 0, false
	}
}

func isManagerRole(c fiber.Ctx) bool {
	r := c.Locals("role")
	if r == nil {
		return false
	}
	return r == string(model.RoleManager) || r == "manager"
}

func (h *ProjectHandler) List(c fiber.Ctx) error {
	userID, ok := getUserID(c)
	if !ok {
		return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{"success": false, "message": "Unauthorized"})
	}
	page, _ := strconv.Atoi(c.Query("page", "1"))
	limit, _ := strconv.Atoi(c.Query("limit", "10"))
	if page < 1 {
		page = 1
	}
	if limit < 1 || limit > 100 {
		limit = 10
	}
	search := strings.TrimSpace(c.Query("search", ""))

	// MVP: projects where user is manager_id OR is member
	q := h.DB.Model(&model.Project{}).
		Where("projects.manager_id = ? OR projects.id IN (SELECT project_id FROM project_members WHERE user_id = ?)", userID, userID)

	if search != "" {
		like := "%" + search + "%"
		q = q.Where("projects.name LIKE ? OR projects.description LIKE ?", like, like)
	}

	var total int64
	if err := q.Count(&total).Error; err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"success": false, "message": "Gagal mengambil data"})
	}
	var projects []model.Project
	if err := q.Order("projects.id DESC").Offset((page - 1) * limit).Limit(limit).Find(&projects).Error; err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"success": false, "message": "Gagal mengambil data"})
	}
	return c.Status(fiber.StatusOK).JSON(fiber.Map{
		"success": true,
		"message": "OK",
		"data": fiber.Map{
			"items": projects,
			"page":  page,
			"limit": limit,
			"total": total,
		},
	})
}

func (h *ProjectHandler) GetByID(c fiber.Ctx) error {
	userID, ok := getUserID(c)
	if !ok {
		return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{"success": false, "message": "Unauthorized"})
	}
	id, err := strconv.Atoi(c.Params("id"))
	if err != nil {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"success": false, "message": "Proyek tidak ditemukan"})
	}
	var project model.Project
	if err := h.DB.First(&project, id).Error; err != nil {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"success": false, "message": "Proyek tidak ditemukan"})
	}
	// check access: manager_id or member
	if project.ManagerID != userID {
		var cnt int64
		h.DB.Model(&model.ProjectMember{}).Where("project_id = ? AND user_id = ?", project.ID, userID).Count(&cnt)
		if cnt == 0 {
			return c.Status(fiber.StatusForbidden).JSON(fiber.Map{"success": false, "message": "Akses ditolak"})
		}
	}
	return c.Status(fiber.StatusOK).JSON(fiber.Map{"success": true, "message": "OK", "data": project})
}

func (h *ProjectHandler) Create(c fiber.Ctx) error {
	userID, ok := getUserID(c)
	if !ok {
		return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{"success": false, "message": "Unauthorized"})
	}
	if !isManagerRole(c) {
		return c.Status(fiber.StatusForbidden).JSON(fiber.Map{"success": false, "message": "Akses ditolak"})
	}
	var req projectRequest
	if err := c.Bind().Body(&req); err != nil {
		return c.Status(fiber.StatusUnprocessableEntity).JSON(fiber.Map{"success": false, "message": "Validasi gagal", "errors": fiber.Map{"body": "Format request tidak valid"}})
	}
	req.Name = strings.TrimSpace(req.Name)
	if req.Name == "" {
		return c.Status(fiber.StatusUnprocessableEntity).JSON(fiber.Map{"success": false, "message": "Validasi gagal", "errors": fiber.Map{"name": "name wajib diisi"}})
	}
	project := model.Project{Name: req.Name, Description: strings.TrimSpace(req.Description), ManagerID: userID}
	if err := h.DB.Create(&project).Error; err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"success": false, "message": "Gagal membuat proyek"})
	}
	return c.Status(fiber.StatusCreated).JSON(fiber.Map{"success": true, "message": "Proyek dibuat", "data": project})
}

func (h *ProjectHandler) Update(c fiber.Ctx) error {
	userID, ok := getUserID(c)
	if !ok {
		return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{"success": false, "message": "Unauthorized"})
	}
	if !isManagerRole(c) {
		return c.Status(fiber.StatusForbidden).JSON(fiber.Map{"success": false, "message": "Akses ditolak"})
	}
	id, err := strconv.Atoi(c.Params("id"))
	if err != nil {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"success": false, "message": "Proyek tidak ditemukan"})
	}
	var project model.Project
	if err := h.DB.First(&project, id).Error; err != nil {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"success": false, "message": "Proyek tidak ditemukan"})
	}
	// MVP: only manager role can update; optionally could restrict to manager_id == userID
	_ = userID
	var req projectRequest
	if err := c.Bind().Body(&req); err != nil {
		return c.Status(fiber.StatusUnprocessableEntity).JSON(fiber.Map{"success": false, "message": "Validasi gagal", "errors": fiber.Map{"body": "Format request tidak valid"}})
	}
	req.Name = strings.TrimSpace(req.Name)
	if req.Name == "" {
		return c.Status(fiber.StatusUnprocessableEntity).JSON(fiber.Map{"success": false, "message": "Validasi gagal", "errors": fiber.Map{"name": "name wajib diisi"}})
	}
	project.Name = req.Name
	project.Description = strings.TrimSpace(req.Description)
	if err := h.DB.Save(&project).Error; err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"success": false, "message": "Gagal mengubah proyek"})
	}
	return c.Status(fiber.StatusOK).JSON(fiber.Map{"success": true, "message": "Proyek diubah", "data": project})
}

func (h *ProjectHandler) Delete(c fiber.Ctx) error {
	if !isManagerRole(c) {
		return c.Status(fiber.StatusForbidden).JSON(fiber.Map{"success": false, "message": "Akses ditolak"})
	}
	id, err := strconv.Atoi(c.Params("id"))
	if err != nil {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"success": false, "message": "Proyek tidak ditemukan"})
	}
	res := h.DB.Delete(&model.Project{}, id)
	if res.Error != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"success": false, "message": "Gagal menghapus proyek"})
	}
	if res.RowsAffected == 0 {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"success": false, "message": "Proyek tidak ditemukan"})
	}
	// also remove members
	h.DB.Where("project_id = ?", id).Delete(&model.ProjectMember{})
	return c.Status(fiber.StatusOK).JSON(fiber.Map{"success": true, "message": "Proyek dihapus", "data": nil})
}
