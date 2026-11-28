package main

import (
	"log"
	"os"

	"github.com/gofiber/fiber/v3"
	"github.com/gofiber/fiber/v3/middleware/cors"
	"github.com/gofiber/fiber/v3/middleware/logger"
	"github.com/gofiber/fiber/v3/middleware/recover"
	"github.com/joho/godotenv"

	"github.com/salafudinn/Pemweb2-Responsi-KelompokB1/backend/internal/config"
	"github.com/salafudinn/Pemweb2-Responsi-KelompokB1/backend/internal/handler"
	"github.com/salafudinn/Pemweb2-Responsi-KelompokB1/backend/internal/middleware"
	"github.com/salafudinn/Pemweb2-Responsi-KelompokB1/backend/internal/model"
)

func main() {
	// Load .env for local dev (ignore if not found)
	_ = godotenv.Load()

	cfg := config.Load()
	jwtCfg := config.LoadJWTConfig()

	// Connect DB
	db := config.ConnectDB()
	if err := db.AutoMigrate(&model.User{}, &model.Project{}, &model.ProjectMember{}, &model.Task{}); err != nil {
		log.Fatalf("auto migrate failed: %v", err)
	}

	app := fiber.New(fiber.Config{
		AppName: "Manajemen Tugas Tim API",
	})

	// Global middleware
	app.Use(recover.New())
	app.Use(logger.New())
	app.Use(cors.New(cors.Config{
		AllowOrigins:     cfg.CORSOrigins,
		AllowHeaders:     []string{"Origin", "Content-Type", "Accept", "Authorization"},
		AllowMethods:     []string{"GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"},
		AllowCredentials: false,
	}))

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

	// Auth routes
	authHandler := &handler.AuthHandler{DB: db, JWTConfig: jwtCfg}
	auth := app.Group("/api/auth")
	auth.Post("/register", authHandler.Register)
	auth.Post("/login", authHandler.Login)
	auth.Get("/profile", middleware.Auth(jwtCfg.Secret), authHandler.Profile)
	auth.Post("/logout", middleware.Auth(jwtCfg.Secret), authHandler.Logout)

	// Project routes
	projectHandler := &handler.ProjectHandler{DB: db}
	memberHandler := &handler.ProjectMemberHandler{DB: db}
	projects := app.Group("/api/projects", middleware.Auth(jwtCfg.Secret))
	projects.Get("/", projectHandler.List)
	projects.Get("/:id", projectHandler.GetByID)
	projects.Post("/", projectHandler.Create)
	projects.Put("/:id", projectHandler.Update)
	projects.Delete("/:id", projectHandler.Delete)
	projects.Get("/:id/members", memberHandler.ListMembers)
	projects.Post("/:id/members", memberHandler.AddMember)
	projects.Delete("/:id/members/:userId", memberHandler.RemoveMember)


	// Task routes
	taskHandler := &handler.TaskHandler{DB: db}
	tasks := app.Group("/api/tasks", middleware.Auth(jwtCfg.Secret))
	tasks.Get("/", taskHandler.List)
	tasks.Get("/:id", taskHandler.GetByID)
	tasks.Post("/", taskHandler.Create)
	tasks.Put("/:id", taskHandler.Update)
	tasks.Delete("/:id", taskHandler.Delete)

	addr := ":" + cfg.Port
	if envPort := os.Getenv("PORT"); envPort != "" {
		addr = ":" + envPort
	} else if cfg.Port != "" {
		addr = ":" + cfg.Port
	}

	log.Printf("starting server on %s (db connected)", addr)
	_ = db
	if err := app.Listen(addr); err != nil {
		log.Fatal(err)
	}
}
