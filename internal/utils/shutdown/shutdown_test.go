package shutdown_test

import (
	"os"
	"os/exec"
	"syscall"
	"testing"
	"time"

	"github.com/fengyuanluo/go-backend-template/internal/utils/shutdown"
)

type noopLogger struct{}

func (noopLogger) Infof(string, ...interface{})  {}
func (noopLogger) Errorf(string, ...interface{}) {}
func (noopLogger) Warnf(string, ...interface{})  {}
func (noopLogger) Debugf(string, ...interface{}) {}

func TestRegister(t *testing.T) {
	sd := shutdown.New(noopLogger{})
	called := false
	sd.Register(func() error {
		called = true
		return nil
	})
	if called {
		t.Fatal("expected registered function not to be executed")
	}
}

func TestListen(t *testing.T) {
	if os.Getenv("TEST_SHUTDOWN_LISTEN") == "1" {
		sd := shutdown.New(noopLogger{})
		sd.Register(func() error { return nil })
		go func() {
			time.Sleep(50 * time.Millisecond)
			_ = syscall.Kill(os.Getpid(), syscall.SIGINT)
		}()
		sd.Listen()
		return
	}

	cmd := exec.Command(os.Args[0], "-test.run=TestListen")
	cmd.Env = append(os.Environ(), "TEST_SHUTDOWN_LISTEN=1")
	if err := cmd.Run(); err != nil {
		t.Fatalf("expected clean exit, got %v", err)
	}
}
