package config

import (
	"os"
	"strings"
)

type Config struct {
	Port        string
	AppEnv      string
	CORSOrigins []string
}

func Load() Config {
	port := os.Getenv("PORT")
	if port == "" {
		port = os.Getenv("APP_PORT")
	}
	if port == "" {
		port = "3000"
	}

	appEnv := os.Getenv("APP_ENV")
	if appEnv == "" {
		appEnv = "development"
	}

	corsOrigin := os.Getenv("CORS_ORIGIN")
	var origins []string
	if corsOrigin != "" {
		for _, o := range strings.Split(corsOrigin, ",") {
			o = strings.TrimSpace(o)
			if o != "" {
				origins = append(origins, o)
			}
		}
	}
	if len(origins) == 0 {
		origins = []string{"*"}
	}

	return Config{
		Port:        port,
		AppEnv:      appEnv,
		CORSOrigins: origins,
	}
}
