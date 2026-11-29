package main

import (
	"errors"
	"log"
	"os"

	"github.com/gofiber/fiber/v3"
	"github.com/gofiber/fiber/v3/middleware/cors"
	"github.com/gofiber/fiber/v3/middleware/logger"
	"github.com/gofiber/fiber/v3/middleware/recover"
	"github.com/joho/godotenv"

	"github.com/salafudinn/Pemweb2-Responsi-KelompokB1/backend/internal/config"
	"github.com/salafudinn/Pemweb2-Responsi-KelompokB1/backend/internal/model"
	"github.com/salafudinn/Pemweb2-Responsi-KelompokB1/backend/internal/router"
)

func main() {
	// Load .env for local dev (ignore if not found)
	_ = godotenv.Load()

	cfg := config.Load()
	jwtCfg := config.LoadJWTConfig()
	//JWT Secret
	if cfg.AppEnv == "production" && (jwtCfg.Secret == "" || jwtCfg.Secret == "dev_insecure_change_me") {
		log.Fatal("JWT_SECRET wajib disetel dengan nilai acak yang aman di mode production")
	}

	// Connect DB
	db := config.ConnectDB()
	if err := db.AutoMigrate(&model.User{}, &model.Project{}, &model.ProjectMember{}, &model.Task{}, &model.Comment{}); err != nil {
		log.Fatalf("auto migrate failed: %v", err)
	}

	app := fiber.New(fiber.Config{
		AppName: "Manajemen Tugas Tim API",
		// tambahan error handler
		ErrorHandler: func(c fiber.Ctx, err error) error {
			code := fiber.StatusInternalServerError
			msg := "Terjadi kesalahan pada server"

			var fiberErr *fiber.Error
			if errors.As(err, &fiberErr) {
				code = fiberErr.Code
				msg = fiberErr.Message
			}

			return c.Status(code).JSON(fiber.Map{
				"success": false,
				"message": msg,
			})
		},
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

	//setup all routes
	router.Setup(app, db, jwtCfg)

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
