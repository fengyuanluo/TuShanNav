package auth_test

import (
	"testing"

	"github.com/fengyuanluo/go-backend-template/internal/op"
	"github.com/fengyuanluo/go-backend-template/internal/server/auth"
	"github.com/fengyuanluo/go-backend-template/internal/testutil"
)

func TestTokenGenerationAndVerify(t *testing.T) {
	cleanup := testutil.SetupTestDB(t)
	defer cleanup()

	token, _, err := auth.GenerateToken(1)
	if err != nil {
		t.Fatalf("generate token failed: %v", err)
	}
	if !auth.VerifyToken(token) {
		t.Fatalf("expected token to be valid")
	}

	if err := op.UserChangePassword("admin", "newpass"); err != nil {
		t.Fatalf("change password failed: %v", err)
	}
	if auth.VerifyToken(token) {
		t.Fatalf("expected token to be invalid after password change")
	}
}
