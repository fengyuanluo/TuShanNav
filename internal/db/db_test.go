package db_test

import (
	"path/filepath"
	"testing"

	"github.com/fengyuanluo/go-backend-template/internal/conf"
	"github.com/fengyuanluo/go-backend-template/internal/db"
)

func TestInitAndCloseDB(t *testing.T) {
	tmpDir := t.TempDir()
	conf.AppConfig.Database.Path = filepath.Join(tmpDir, "db.sqlite")
	conf.AppConfig.Database.Type = "sqlite"

	if err := db.InitDB(); err != nil {
		t.Fatalf("init db failed: %v", err)
	}
	if db.GetDB() == nil {
		t.Fatal("expected db instance")
	}
	if err := db.Close(); err != nil {
		t.Fatalf("close db failed: %v", err)
	}
}
