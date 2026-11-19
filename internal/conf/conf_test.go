package conf_test

import (
	"os"
	"path/filepath"
	"testing"

	"github.com/fengyuanluo/go-backend-template/internal/conf"
	"github.com/spf13/viper"
)

func TestLoadConfigFromFile(t *testing.T) {
	viper.Reset()
	tmpDir := t.TempDir()
	cfgPath := filepath.Join(tmpDir, "config.json")
	cfg := `{
  "server": {"host": "0.0.0.0", "port": 9090},
  "database": {"type": "sqlite", "path": "data/test.db"},
  "log": {"level": "debug"}
}`
	if err := os.WriteFile(cfgPath, []byte(cfg), 0o644); err != nil {
		t.Fatalf("write config failed: %v", err)
	}

	if err := conf.Load(cfgPath); err != nil {
		t.Fatalf("load config failed: %v", err)
	}
	if conf.AppConfig.Server.Port != 9090 {
		t.Fatalf("expected port 9090, got %d", conf.AppConfig.Server.Port)
	}
	if conf.AppConfig.Database.Path != "data/test.db" {
		t.Fatalf("expected db path data/test.db, got %s", conf.AppConfig.Database.Path)
	}
}

func TestDebugFlag(t *testing.T) {
	t.Setenv("EXAMPLE_DEBUG", "true")
	if !conf.IsDebug() {
		t.Fatal("expected debug to be true")
	}
	conf.PrintBanner()
}
