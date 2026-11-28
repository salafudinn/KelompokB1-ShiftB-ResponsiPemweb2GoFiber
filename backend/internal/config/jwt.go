package config

import (
	"os"
	"strconv"
	"time"
)

type JWTConfig struct {
	Secret      string
	ExpiresHour int
}

func LoadJWTConfig() JWTConfig {
	secret := os.Getenv("JWT_SECRET")
	if secret == "" {
		secret = "dev_insecure_change_me"
	}
	hours := 24
	if v := os.Getenv("JWT_EXPIRES_HOURS"); v != "" {
		if n, err := strconv.Atoi(v); err == nil && n > 0 {
			hours = n
		}
	}
	return JWTConfig{
		Secret:      secret,
		ExpiresHour: hours,
	}
}

func (c JWTConfig) ExpiresAt() time.Time {
	return time.Now().Add(time.Duration(c.ExpiresHour) * time.Hour)
}
