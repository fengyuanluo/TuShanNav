package model_test

import (
	"testing"

	"github.com/fengyuanluo/go-backend-template/internal/model"
)

func TestPasswordHashing(t *testing.T) {
	user := model.User{
		Username: "demo",
		Password: "secret",
	}

	if err := user.HashPassword(); err != nil {
		t.Fatalf("hash password failed: %v", err)
	}
	if user.Password == "secret" {
		t.Fatal("expected password to be hashed")
	}
	if err := user.ComparePassword("secret"); err != nil {
		t.Fatalf("compare password failed: %v", err)
	}
	if err := user.ComparePassword("wrong"); err == nil {
		t.Fatal("expected wrong password to fail")
	}
}
