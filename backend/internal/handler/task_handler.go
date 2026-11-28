package handler

import (
	"strconv"
	"strings"
	"time"

	"github.com/gofiber/fiber/v3"
	"gorm.io/gorm"

	"github.com/salafudinn/Pemweb2-Responsi-KelompokB1/backend/internal/model"
)

type TaskHandler struct {
	DB *gorm.DB
}

type createTaskRequest struct {
	ProjectID   uint   `json:"project_id" validate:"required"`
	Title       string `json:"title" validate:"required"`
	Description string `json:"description"`
	Status      string `json:"status" validate:"omitempty,oneof=todo in_progress done"`
	Priority    string `json:"priority" validate:"omitempty,oneof=low medium high"`
	DueDate     string `json:"due_date"`
	AssigneeID  *uint  `json:"assignee_id"`
}

type updateTaskRequest struct {
	Title       *string `json:"title"`
	Description *string `json:"description"`
	Status      *string `json:"status" validate:"omitempty,oneof=todo in_progress done"`
	Priority    *string `json:"priority" validate:"omitempty,oneof=low medium high"`
	DueDate     *string `json:"due_date"`
	AssigneeID  *uint   `json:"assignee_id"`
}

func (h *TaskHandler) canAccessProject(projectID, userID uint) (model.Project, int, string) {
	var project model.Project
	if err := h.DB.First(&project, projectID).Error; err != nil {
		return project, fiber.StatusNotFound, "Proyek tidak ditemukan"
	}
	if project.ManagerID == userID {
		return project, 0, ""
	}
	var cnt int64
	h.DB.Model(&model.ProjectMember{}).Where("project_id = ? AND user_id = ?", projectID, userID).Count(&cnt)
	if cnt == 0 {
		return project, fiber.StatusForbidden, "Akses ditolak"
	}
	return project, 0, ""
}

func parseDueDate(raw string) (*time.Time, bool) {
	raw = strings.TrimSpace(raw)
	if raw == "" {
		return nil, true
	}
	if t, err := time.Parse("2006-01-02", raw); err == nil {
		return &t, true
	}
	if t, err := time.Parse(time.RFC3339, raw); err == nil {
		return &t, true
	}
	return nil, false
}

func (h *TaskHandler) List(c fiber.Ctx) error {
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
	status := strings.TrimSpace(c.Query("status", ""))
	projectIDStr := strings.TrimSpace(c.Query("project_id", ""))

	q := h.DB.Model(&model.Task{}).
		Joins("JOIN projects ON projects.id = tasks.project_id").
		Where("projects.manager_id = ? OR projects.id IN (SELECT project_id FROM project_members WHERE user_id = ?)", userID, userID)

	if projectIDStr != "" {
		pid, err := strconv.Atoi(projectIDStr)
		if err != nil {
			return c.Status(fiber.StatusUnprocessableEntity).JSON(fiber.Map{
				"success": false,
				"message": "Validasi gagal",
				"errors":  fiber.Map{"project_id": "project_id harus berupa angka"},
			})
		}
		q = q.Where("tasks.project_id = ?", pid)
	}

	if status != "" {
		q = q.Where("tasks.status = ?", status)
	}

	if search != "" {
		like := "%" + search + "%"
		q = q.Where("tasks.title LIKE ? OR tasks.description LIKE ?", like, like)
	}

	var total int64
	if err := q.Count(&total).Error; err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"success": false, "message": "Gagal mengambil data"})
	}

	var tasks []model.Task
	if err := q.Preload("Project").Preload("Assignee").
		Order("tasks.id DESC").
		Offset((page - 1) * limit).
		Limit(limit).
		Find(&tasks).Error; err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"success": false, "message": "Gagal mengambil data"})
	}

	return c.Status(fiber.StatusOK).JSON(fiber.Map{
		"success": true,
		"message": "OK",
		"data": fiber.Map{
			"items": tasks,
			"page":  page,
			"limit": limit,
			"total": total,
		},
	})
}

func (h *TaskHandler) GetByID(c fiber.Ctx) error {
	userID, ok := getUserID(c)
	if !ok {
		return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{"success": false, "message": "Unauthorized"})
	}

	id, err := strconv.Atoi(c.Params("id"))
	if err != nil {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"success": false, "message": "Tugas tidak ditemukan"})
	}

	var task model.Task
	if err := h.DB.Preload("Project").Preload("Assignee").First(&task, id).Error; err != nil {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"success": false, "message": "Tugas tidak ditemukan"})
	}

	if _, code, msg := h.canAccessProject(task.ProjectID, userID); code != 0 {
		return c.Status(code).JSON(fiber.Map{"success": false, "message": msg})
	}

	return c.Status(fiber.StatusOK).JSON(fiber.Map{
		"success": true,
		"message": "OK",
		"data":    task,
	})
}

func (h *TaskHandler) Create(c fiber.Ctx) error {
	if !isManagerRole(c) {
		return c.Status(fiber.StatusForbidden).JSON(fiber.Map{"success": false, "message": "Akses ditolak"})
	}

	var req createTaskRequest
	if err := c.Bind().Body(&req); err != nil {
		return c.Status(fiber.StatusUnprocessableEntity).JSON(fiber.Map{
			"success": false,
			"message": "Validasi gagal",
			"errors":  fiber.Map{"body": "Format request tidak valid"},
		})
	}
	req.Title = strings.TrimSpace(req.Title)
	if errs := validateStruct(req); errs != nil {
		return c.Status(fiber.StatusUnprocessableEntity).JSON(fiber.Map{
			"success": false,
			"message": "Validasi gagal",
			"errors":  errs,
		})
	}

	var project model.Project
	if err := h.DB.First(&project, req.ProjectID).Error; err != nil {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"success": false, "message": "Proyek tidak ditemukan"})
	}

	if req.AssigneeID != nil {
		var assignee model.User
		if err := h.DB.First(&assignee, *req.AssigneeID).Error; err != nil {
			return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"success": false, "message": "User assignee tidak ditemukan"})
		}
	}

	dueDate, validDate := parseDueDate(req.DueDate)
	if !validDate {
		return c.Status(fiber.StatusUnprocessableEntity).JSON(fiber.Map{
			"success": false,
			"message": "Validasi gagal",
			"errors":  fiber.Map{"due_date": "Format due_date harus YYYY-MM-DD atau RFC3339"},
		})
	}

	status := model.TaskStatusTodo
	if req.Status != "" {
		status = model.TaskStatus(req.Status)
	}
	priority := model.TaskPriorityMedium
	if req.Priority != "" {
		priority = model.TaskPriority(req.Priority)
	}

	task := model.Task{
		ProjectID:   req.ProjectID,
		Title:       req.Title,
		Description: strings.TrimSpace(req.Description),
		Status:      status,
		Priority:    priority,
		DueDate:     dueDate,
		AssigneeID:  req.AssigneeID,
	}

	if err := h.DB.Create(&task).Error; err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"success": false, "message": "Gagal membuat tugas"})
	}

	h.DB.Preload("Project").Preload("Assignee").First(&task, task.ID)

	return c.Status(fiber.StatusCreated).JSON(fiber.Map{
		"success": true,
		"message": "Tugas dibuat",
		"data":    task,
	})
}

func (h *TaskHandler) Update(c fiber.Ctx) error {
	userID, ok := getUserID(c)
	if !ok {
		return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{"success": false, "message": "Unauthorized"})
	}

	id, err := strconv.Atoi(c.Params("id"))
	if err != nil {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"success": false, "message": "Tugas tidak ditemukan"})
	}

	var task model.Task
	if err := h.DB.First(&task, id).Error; err != nil {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"success": false, "message": "Tugas tidak ditemukan"})
	}

	if _, code, msg := h.canAccessProject(task.ProjectID, userID); code != 0 {
		return c.Status(code).JSON(fiber.Map{"success": false, "message": msg})
	}

	var req updateTaskRequest
	if err := c.Bind().Body(&req); err != nil {
		return c.Status(fiber.StatusUnprocessableEntity).JSON(fiber.Map{
			"success": false,
			"message": "Validasi gagal",
			"errors":  fiber.Map{"body": "Format request tidak valid"},
		})
	}
	if errs := validateStruct(req); errs != nil {
		return c.Status(fiber.StatusUnprocessableEntity).JSON(fiber.Map{
			"success": false,
			"message": "Validasi gagal",
			"errors":  errs,
		})
	}

	if !isManagerRole(c) {
		// Anggota hanya boleh ubah status tugas yang ditugaskan kepadanya
		if task.AssigneeID == nil || *task.AssigneeID != userID {
			return c.Status(fiber.StatusForbidden).JSON(fiber.Map{"success": false, "message": "Akses ditolak"})
		}
		if req.Status == nil {
			return c.Status(fiber.StatusUnprocessableEntity).JSON(fiber.Map{
				"success": false,
				"message": "Validasi gagal",
				"errors":  fiber.Map{"status": "status wajib diisi"},
			})
		}
		task.Status = model.TaskStatus(*req.Status)
	} else {
		if req.Title != nil {
			title := strings.TrimSpace(*req.Title)
			if title == "" {
				return c.Status(fiber.StatusUnprocessableEntity).JSON(fiber.Map{
					"success": false,
					"message": "Validasi gagal",
					"errors":  fiber.Map{"title": "title tidak boleh kosong"},
				})
			}
			task.Title = title
		}
		if req.Description != nil {
			task.Description = strings.TrimSpace(*req.Description)
		}
		if req.Status != nil {
			task.Status = model.TaskStatus(*req.Status)
		}
		if req.Priority != nil {
			task.Priority = model.TaskPriority(*req.Priority)
		}
		if req.DueDate != nil {
			dueDate, validDate := parseDueDate(*req.DueDate)
			if !validDate {
				return c.Status(fiber.StatusUnprocessableEntity).JSON(fiber.Map{
					"success": false,
					"message": "Validasi gagal",
					"errors":  fiber.Map{"due_date": "Format due_date harus YYYY-MM-DD atau RFC3339"},
				})
			}
			task.DueDate = dueDate
		}
		if req.AssigneeID != nil {
			var assignee model.User
			if err := h.DB.First(&assignee, *req.AssigneeID).Error; err != nil {
				return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"success": false, "message": "User assignee tidak ditemukan"})
			}
			task.AssigneeID = req.AssigneeID
		}
	}

	if err := h.DB.Save(&task).Error; err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"success": false, "message": "Gagal mengubah tugas"})
	}

	h.DB.Preload("Project").Preload("Assignee").First(&task, task.ID)

	return c.Status(fiber.StatusOK).JSON(fiber.Map{
		"success": true,
		"message": "Tugas diubah",
		"data":    task,
	})
}

func (h *TaskHandler) Delete(c fiber.Ctx) error {
	if !isManagerRole(c) {
		return c.Status(fiber.StatusForbidden).JSON(fiber.Map{"success": false, "message": "Akses ditolak"})
	}

	id, err := strconv.Atoi(c.Params("id"))
	if err != nil {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"success": false, "message": "Tugas tidak ditemukan"})
	}

	res := h.DB.Delete(&model.Task{}, id)
	if res.Error != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"success": false, "message": "Gagal menghapus tugas"})
	}
	if res.RowsAffected == 0 {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"success": false, "message": "Tugas tidak ditemukan"})
	}

	return c.Status(fiber.StatusOK).JSON(fiber.Map{
		"success": true,
		"message": "Tugas dihapus",
		"data":    nil,
	})
}