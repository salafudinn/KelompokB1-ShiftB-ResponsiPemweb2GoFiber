package handler

import (
	"strconv"
	"strings"

	"github.com/gofiber/fiber/v3"
	"gorm.io/gorm"

	"github.com/salafudinn/Pemweb2-Responsi-KelompokB1/backend/internal/model"
)

type CommentHandler struct {
	DB *gorm.DB
}

type commentRequest struct {
	Content string `json:"content" validate:"required"`
}

func (h *CommentHandler) checkTaskAccess(taskID uint, userID uint) (model.Task, int, string) {
	var task model.Task
	if err := h.DB.First(&task, taskID).Error; err != nil {
		return task, fiber.StatusNotFound, "Tugas tidak ditemukan"
	}
	var project model.Project
	if err := h.DB.First(&project, task.ProjectID).Error; err != nil {
		return task, fiber.StatusNotFound, "Proyek tidak ditemukan"
	}
	if project.ManagerID == userID {
		return task, 0, ""
	}
	var cnt int64
	h.DB.Model(&model.ProjectMember{}).Where("project_id = ? AND user_id = ?", project.ID, userID).Count(&cnt)
	if cnt == 0 {
		return task, fiber.StatusForbidden, "Akses ditolak"
	}
	return task, 0, ""
}

func (h *CommentHandler) ListByTask(c fiber.Ctx) error {
	userID, ok := getUserID(c)
	if !ok {
		return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{"success": false, "message": "Unauthorized"})
	}

	taskID, err := strconv.Atoi(c.Params("taskId"))
	if err != nil {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"success": false, "message": "Tugas tidak ditemukan"})
	}

	if _, code, msg := h.checkTaskAccess(uint(taskID), userID); code != 0 {
		return c.Status(code).JSON(fiber.Map{"success": false, "message": msg})
	}

	var comments []model.Comment
	if err := h.DB.Preload("User").
		Where("task_id = ?", taskID).
		Order("id ASC").
		Find(&comments).Error; err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"success": false, "message": "Gagal mengambil komentar"})
	}

	return c.Status(fiber.StatusOK).JSON(fiber.Map{
		"success": true,
		"message": "OK",
		"data":    comments,
	})
}

func (h *CommentHandler) Create(c fiber.Ctx) error {
	userID, ok := getUserID(c)
	if !ok {
		return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{"success": false, "message": "Unauthorized"})
	}

	taskID, err := strconv.Atoi(c.Params("taskId"))
	if err != nil {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"success": false, "message": "Tugas tidak ditemukan"})
	}

	if _, code, msg := h.checkTaskAccess(uint(taskID), userID); code != 0 {
		return c.Status(code).JSON(fiber.Map{"success": false, "message": msg})
	}

	var req commentRequest
	if err := c.Bind().Body(&req); err != nil {
		return c.Status(fiber.StatusUnprocessableEntity).JSON(fiber.Map{
			"success": false,
			"message": "Validasi gagal",
			"errors":  fiber.Map{"body": "Format request tidak valid"},
		})
	}
	req.Content = strings.TrimSpace(req.Content)
	if errs := validateStruct(req); errs != nil {
		return c.Status(fiber.StatusUnprocessableEntity).JSON(fiber.Map{
			"success": false,
			"message": "Validasi gagal",
			"errors":  errs,
		})
	}

	comment := model.Comment{
		TaskID:  uint(taskID),
		UserID:  userID,
		Content: req.Content,
	}
	if err := h.DB.Create(&comment).Error; err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"success": false, "message": "Gagal membuat komentar"})
	}

	h.DB.Preload("User").First(&comment, comment.ID)

	return c.Status(fiber.StatusCreated).JSON(fiber.Map{
		"success": true,
		"message": "Komentar ditambahkan",
		"data":    comment,
	})
}

func (h *CommentHandler) Update(c fiber.Ctx) error {
	userID, ok := getUserID(c)
	if !ok {
		return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{"success": false, "message": "Unauthorized"})
	}

	id, err := strconv.Atoi(c.Params("id"))
	if err != nil {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"success": false, "message": "Komentar tidak ditemukan"})
	}

	var comment model.Comment
	if err := h.DB.First(&comment, id).Error; err != nil {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"success": false, "message": "Komentar tidak ditemukan"})
	}

	if comment.UserID != userID && !isManagerRole(c) {
		return c.Status(fiber.StatusForbidden).JSON(fiber.Map{"success": false, "message": "Akses ditolak"})
	}

	var req commentRequest
	if err := c.Bind().Body(&req); err != nil {
		return c.Status(fiber.StatusUnprocessableEntity).JSON(fiber.Map{
			"success": false,
			"message": "Validasi gagal",
			"errors":  fiber.Map{"body": "Format request tidak valid"},
		})
	}
	req.Content = strings.TrimSpace(req.Content)
	if errs := validateStruct(req); errs != nil {
		return c.Status(fiber.StatusUnprocessableEntity).JSON(fiber.Map{
			"success": false,
			"message": "Validasi gagal",
			"errors":  errs,
		})
	}

	comment.Content = req.Content
	if err := h.DB.Save(&comment).Error; err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"success": false, "message": "Gagal mengubah komentar"})
	}

	h.DB.Preload("User").First(&comment, comment.ID)

	return c.Status(fiber.StatusOK).JSON(fiber.Map{
		"success": true,
		"message": "Komentar diubah",
		"data":    comment,
	})
}

func (h *CommentHandler) Delete(c fiber.Ctx) error {
	userID, ok := getUserID(c)
	if !ok {
		return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{"success": false, "message": "Unauthorized"})
	}

	id, err := strconv.Atoi(c.Params("id"))
	if err != nil {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"success": false, "message": "Komentar tidak ditemukan"})
	}

	var comment model.Comment
	if err := h.DB.First(&comment, id).Error; err != nil {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"success": false, "message": "Komentar tidak ditemukan"})
	}

	if comment.UserID != userID && !isManagerRole(c) {
		return c.Status(fiber.StatusForbidden).JSON(fiber.Map{"success": false, "message": "Akses ditolak"})
	}

	if err := h.DB.Delete(&comment).Error; err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"success": false, "message": "Gagal menghapus komentar"})
	}

	return c.Status(fiber.StatusOK).JSON(fiber.Map{
		"success": true,
		"message": "Komentar dihapus",
		"data":    nil,
	})
}