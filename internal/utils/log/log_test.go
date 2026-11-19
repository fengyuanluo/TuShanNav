package log_test

import (
	"testing"

	"github.com/fengyuanluo/go-backend-template/internal/utils/log"
)

func TestLogHelpers(t *testing.T) {
	log.Infof("info %s", "ok")
	log.Warnf("warn %s", "ok")
	log.Errorf("error %s", "ok")
	log.Debugf("debug %s", "ok")
}
