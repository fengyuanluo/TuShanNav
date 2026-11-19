package handlers_test

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"sync"
	"testing"

	_ "github.com/fengyuanluo/go-backend-template/internal/server/handlers"
	"github.com/fengyuanluo/go-backend-template/internal/model"
	"github.com/fengyuanluo/go-backend-template/internal/op"
	"github.com/fengyuanluo/go-backend-template/internal/server/auth"
	"github.com/fengyuanluo/go-backend-template/internal/server/router"
	"github.com/fengyuanluo/go-backend-template/internal/testutil"
	"github.com/gin-gonic/gin"
)

var (
	setupOnce sync.Once
	setupErr  error
	testMux   *gin.Engine
)

func setupRouter() *gin.Engine {
	setupOnce.Do(func() {
		gin.SetMode(gin.TestMode)
		testMux = gin.New()
		setupErr = router.RegisterAll(testMux)
	})
	return testMux
}

func TestLoginEndpoint(t *testing.T) {
	cleanup := testutil.SetupTestDB(t)
	defer cleanup()

	r := setupRouter()
	if setupErr != nil {
		t.Fatalf("router setup failed: %v", setupErr)
	}

	payload := map[string]interface{}{
		"username": "admin",
		"password": "admin",
		"expire":   1,
	}
	body, _ := json.Marshal(payload)
	req := httptest.NewRequest(http.MethodPost, "/api/v1/user/login", bytes.NewReader(body))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d", w.Code)
	}
	var resp struct {
		Code int `json:"code"`
		Data struct {
			Token string `json:"token"`
		} `json:"data"`
	}
	if err := json.Unmarshal(w.Body.Bytes(), &resp); err != nil {
		t.Fatalf("decode response failed: %v", err)
	}
	if resp.Data.Token == "" {
		t.Fatal("expected token in response")
	}
}

func TestLoginRejectsInvalidPassword(t *testing.T) {
	cleanup := testutil.SetupTestDB(t)
	defer cleanup()

	r := setupRouter()
	if setupErr != nil {
		t.Fatalf("router setup failed: %v", setupErr)
	}

	payload := map[string]interface{}{
		"username": "admin",
		"password": "wrong",
	}
	body, _ := json.Marshal(payload)
	req := httptest.NewRequest(http.MethodPost, "/api/v1/user/login", bytes.NewReader(body))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusUnauthorized {
		t.Fatalf("expected 401, got %d", w.Code)
	}
}

func TestStateEndpoints(t *testing.T) {
	cleanup := testutil.SetupTestDB(t)
	defer cleanup()

	r := setupRouter()
	if setupErr != nil {
		t.Fatalf("router setup failed: %v", setupErr)
	}

	err := op.SaveState(model.AppState{
		Categories: []model.Category{
			{ID: "cat_public", Name: "Public", Icon: "📂", IsPrivate: false},
			{ID: "cat_private", Name: "Private", Icon: "🔒", IsPrivate: true},
		},
		Bookmarks: []model.Bookmark{
			{ID: "bm_public", Title: "Public", URL: "https://example.com", CategoryID: "cat_public", IsPrivate: false},
			{ID: "bm_private", Title: "Private", URL: "https://secret.example.com", CategoryID: "cat_private", IsPrivate: true},
		},
	})
	if err != nil {
		t.Fatalf("save state failed: %v", err)
	}

	req := httptest.NewRequest(http.MethodGet, "/api/v1/state", nil)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)
	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d", w.Code)
	}

	var resp struct {
		Data struct {
			Categories []struct{} `json:"categories"`
			Bookmarks  []struct{} `json:"bookmarks"`
		} `json:"data"`
	}
	if err := json.Unmarshal(w.Body.Bytes(), &resp); err != nil {
		t.Fatalf("decode response failed: %v", err)
	}
	if len(resp.Data.Categories) < 2 {
		t.Fatalf("expected at least 2 public categories, got %d", len(resp.Data.Categories))
	}
	if len(resp.Data.Bookmarks) != 1 {
		t.Fatalf("expected 1 public bookmark, got %d", len(resp.Data.Bookmarks))
	}

	token, _, err := auth.GenerateToken(1)
	if err != nil {
		t.Fatalf("generate token failed: %v", err)
	}

	req = httptest.NewRequest(http.MethodPut, "/api/v1/state", bytes.NewReader([]byte(`{"categories":[],"bookmarks":[]}`)))
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Authorization", "Bearer "+token)
	w = httptest.NewRecorder()
	r.ServeHTTP(w, req)
	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 on save, got %d", w.Code)
	}
}

func TestUserProfileAndPasswordChange(t *testing.T) {
	cleanup := testutil.SetupTestDB(t)
	defer cleanup()

	r := setupRouter()
	if setupErr != nil {
		t.Fatalf("router setup failed: %v", setupErr)
	}

	token, _, err := auth.GenerateToken(1)
	if err != nil {
		t.Fatalf("generate token failed: %v", err)
	}

	req := httptest.NewRequest(http.MethodGet, "/api/v1/user/me", nil)
	req.Header.Set("Authorization", "Bearer "+token)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)
	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d", w.Code)
	}

	usernamePayload := map[string]string{
		"new_username": "root",
	}
	body, _ := json.Marshal(usernamePayload)
	req = httptest.NewRequest(http.MethodPost, "/api/v1/user/change-username", bytes.NewReader(body))
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Authorization", "Bearer "+token)
	w = httptest.NewRecorder()
	r.ServeHTTP(w, req)
	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d", w.Code)
	}

	token, _, err = auth.GenerateToken(1)
	if err != nil {
		t.Fatalf("generate token failed: %v", err)
	}

	changePayload := map[string]string{
		"old_password": "admin",
		"new_password": "newpass",
	}
	body, _ = json.Marshal(changePayload)
	req = httptest.NewRequest(http.MethodPost, "/api/v1/user/change-password", bytes.NewReader(body))
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Authorization", "Bearer "+token)
	w = httptest.NewRecorder()
	r.ServeHTTP(w, req)
	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d", w.Code)
	}
}

func TestStateSaveRequiresAuth(t *testing.T) {
	cleanup := testutil.SetupTestDB(t)
	defer cleanup()

	r := setupRouter()
	if setupErr != nil {
		t.Fatalf("router setup failed: %v", setupErr)
	}

	req := httptest.NewRequest(http.MethodPut, "/api/v1/state", bytes.NewReader([]byte(`{"categories":[],"bookmarks":[]}`)))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 without token, got %d", w.Code)
	}
}

func TestStateSaveRejectsInvalidJSON(t *testing.T) {
	cleanup := testutil.SetupTestDB(t)
	defer cleanup()

	r := setupRouter()
	if setupErr != nil {
		t.Fatalf("router setup failed: %v", setupErr)
	}

	token, _, err := auth.GenerateToken(1)
	if err != nil {
		t.Fatalf("generate token failed: %v", err)
	}

	req := httptest.NewRequest(http.MethodPut, "/api/v1/state", bytes.NewReader([]byte(`{invalid`)))
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Authorization", "Bearer "+token)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 for invalid json, got %d", w.Code)
	}
}
