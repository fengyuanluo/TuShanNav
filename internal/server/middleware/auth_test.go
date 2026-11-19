package middleware_test

import (
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/fengyuanluo/go-backend-template/internal/server/auth"
	"github.com/fengyuanluo/go-backend-template/internal/server/middleware"
	"github.com/fengyuanluo/go-backend-template/internal/testutil"
	"github.com/gin-gonic/gin"
)

func TestAuthMiddleware(t *testing.T) {
	cleanup := testutil.SetupTestDB(t)
	defer cleanup()

	gin.SetMode(gin.TestMode)

	token, _, err := auth.GenerateToken(1)
	if err != nil {
		t.Fatalf("generate token failed: %v", err)
	}

	router := gin.New()
	router.Use(middleware.Auth())
	router.GET("/secure", func(c *gin.Context) {
		c.Status(http.StatusOK)
	})

	req := httptest.NewRequest(http.MethodGet, "/secure", nil)
	req.Header.Set("Authorization", "Bearer "+token)
	w := httptest.NewRecorder()
	router.ServeHTTP(w, req)
	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d", w.Code)
	}

	req = httptest.NewRequest(http.MethodGet, "/secure", nil)
	w = httptest.NewRecorder()
	router.ServeHTTP(w, req)
	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 for missing token, got %d", w.Code)
	}

	req = httptest.NewRequest(http.MethodGet, "/secure", nil)
	req.Header.Set("Authorization", "Bearer badtoken")
	w = httptest.NewRecorder()
	router.ServeHTTP(w, req)
	if w.Code != http.StatusUnauthorized {
		t.Fatalf("expected 401 for invalid token, got %d", w.Code)
	}
}
