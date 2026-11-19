package router

import (
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/gin-gonic/gin"
)

func TestRegisterAll(t *testing.T) {
	registeredRouters = nil
	gin.SetMode(gin.TestMode)

	r := gin.New()
	NewGroupRouter("/api").AddRoute(
		NewRoute("ping", http.MethodGet).Handle(func(c *gin.Context) {
			c.String(http.StatusOK, "pong")
		}),
	)

	if err := RegisterAll(r); err != nil {
		t.Fatalf("register routes failed: %v", err)
	}

	req := httptest.NewRequest(http.MethodGet, "/api/ping", nil)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d", w.Code)
	}
}

func TestRouteValidate(t *testing.T) {
	route := NewRoute("bad", http.MethodGet)
	if err := route.Validate(); err == nil {
		t.Fatal("expected validate error for empty handlers")
	}
}

func TestRouterCount(t *testing.T) {
	registeredRouters = nil
	NewGroupRouter("/api").AddRoute(NewRoute("ping", http.MethodGet).Handle(func(c *gin.Context) {}))
	if count := GetRouterCount(); count != 1 {
		t.Fatalf("expected router count 1, got %d", count)
	}
}
