package router

import (
	"github.com/gofiber/fiber/v3"
	"gorm.io/gorm"

	"github.com/salafudinn/Pemweb2-Responsi-KelompokB1/backend/internal/config"
	"github.com/salafudinn/Pemweb2-Responsi-KelompokB1/backend/internal/handler"
	"github.com/salafudinn/Pemweb2-Responsi-KelompokB1/backend/internal/middleware"
)

func Setup(app *fiber.App, db *gorm.DB, jwtCfg config.JWTConfig) {
	// Health/status
	app.Get("/api/status", func(c fiber.Ctx) error {
		return c.Status(fiber.StatusOK).JSON(fiber.Map{
			"success": true,
			"message": "OK",
			"data": fiber.Map{
				"status": "healthy",
			},
		})
	})

	authMiddleware := middleware.Auth(jwtCfg.Secret)
	managerOnly := middleware.Role("manager")

	// Auth routes
	authHandler := &handler.AuthHandler{DB: db, JWTConfig: jwtCfg}
	auth := app.Group("/api/auth")
	auth.Post("/register", authHandler.Register)
	auth.Post("/login", authHandler.Login)
	auth.Get("/profile", authMiddleware, authHandler.Profile)
	auth.Post("/logout", authMiddleware, authHandler.Logout)

	// Project & Member routes
	projectHandler := &handler.ProjectHandler{DB: db}
	memberHandler := &handler.ProjectMemberHandler{DB: db}
	projects := app.Group("/api/projects", authMiddleware)
	projects.Get("/", projectHandler.List)
	projects.Get("/:id", projectHandler.GetByID)
	projects.Post("/", managerOnly, projectHandler.Create)
	projects.Put("/:id", managerOnly, projectHandler.Update)
	projects.Delete("/:id", managerOnly, projectHandler.Delete)
	projects.Get("/:id/members", memberHandler.ListMembers)
	projects.Post("/:id/members", managerOnly, memberHandler.AddMember)
	projects.Delete("/:id/members/:userId", managerOnly, memberHandler.RemoveMember)

	// Task & nested Comment routes
	taskHandler := &handler.TaskHandler{DB: db}
	commentHandler := &handler.CommentHandler{DB: db}
	tasks := app.Group("/api/tasks", authMiddleware)
	tasks.Get("/", taskHandler.List)
	tasks.Get("/:id", taskHandler.GetByID)
	tasks.Post("/", managerOnly, taskHandler.Create)
	tasks.Put("/:id", taskHandler.Update)
	tasks.Delete("/:id", managerOnly, taskHandler.Delete)
	tasks.Get("/:taskId/comments", commentHandler.ListByTask)
	tasks.Post("/:taskId/comments", commentHandler.Create)

	// Comment routes
	comments := app.Group("/api/comments", authMiddleware)
	comments.Get("/:id", commentHandler.GetByID)
	comments.Put("/:id", commentHandler.Update)
	comments.Delete("/:id", commentHandler.Delete)
}