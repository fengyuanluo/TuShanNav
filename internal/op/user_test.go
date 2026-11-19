package op_test

import (
	"testing"

	"github.com/fengyuanluo/go-backend-template/internal/op"
	"github.com/fengyuanluo/go-backend-template/internal/testutil"
)

func TestUserLifecycle(t *testing.T) {
	cleanup := testutil.SetupTestDB(t)
	defer cleanup()

	if err := op.UserVerify("admin", "admin"); err != nil {
		t.Fatalf("expected default user to verify: %v", err)
	}

	if err := op.UserChangePassword("admin", "newpass"); err != nil {
		t.Fatalf("change password failed: %v", err)
	}
	if err := op.UserVerify("admin", "admin"); err == nil {
		t.Fatalf("expected old password to fail")
	}
	if err := op.UserVerify("admin", "newpass"); err != nil {
		t.Fatalf("expected new password to verify: %v", err)
	}

	if err := op.UserChangeUsername("root"); err != nil {
		t.Fatalf("change username failed: %v", err)
	}
	if err := op.UserVerify("root", "newpass"); err != nil {
		t.Fatalf("expected updated username to verify: %v", err)
	}
}
