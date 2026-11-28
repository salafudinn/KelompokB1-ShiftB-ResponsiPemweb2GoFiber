package handler

import (
	"fmt"
	"strings"

	"github.com/go-playground/validator/v10"
)

var validate = validator.New()

func validateStruct(s interface{}) map[string]string {
	err := validate.Struct(s)
	if err == nil {
		return nil
	}

	errs := make(map[string]string)
	for _, e := range err.(validator.ValidationErrors) {
		field := strings.ToLower(e.Field())
		switch e.Tag() {
		case "required":
			errs[field] = fmt.Sprintf("%s wajib diisi", field)
		case "oneof":
			errs[field] = fmt.Sprintf("%s harus salah satu dari: %s", field, e.Param())
		case "min":
			errs[field] = fmt.Sprintf("%s minimal %s karakter", field, e.Param())
		default:
			errs[field] = fmt.Sprintf("%s tidak valid", field)
		}
	}
	return errs
}