package testutil

import (
	"path/filepath"
	"testing"

	"github.com/fengyuanluo/go-backend-template/internal/conf"
	"github.com/fengyuanluo/go-backend-template/internal/db"
	"github.com/fengyuanluo/go-backend-template/internal/op"
)

func SetupTestDB(t *testing.T) func() {
	t.Helper()

	tmpDir := t.TempDir()
	conf.AppConfig.Database.Path = filepath.Join(tmpDir, "test.db")
	conf.AppConfig.Database.Type = "sqlite"

	if err := db.InitDB(); err != nil {
		t.Fatalf("init db failed: %v", err)
	}
	if err := op.UserInit(); err != nil {
		t.Fatalf("init user failed: %v", err)
	}
	if err := op.StateInit(); err != nil {
		t.Fatalf("init state failed: %v", err)
	}

	return func() {
		_ = db.Close()
	}
}
