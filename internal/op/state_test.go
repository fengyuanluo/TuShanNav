package op_test

import (
	"testing"

	"github.com/fengyuanluo/go-backend-template/internal/model"
	"github.com/fengyuanluo/go-backend-template/internal/op"
	"github.com/fengyuanluo/go-backend-template/internal/testutil"
)

func TestStateReadWrite(t *testing.T) {
	cleanup := testutil.SetupTestDB(t)
	defer cleanup()

	state := model.AppState{
		Categories: []model.Category{
			{ID: "cat_public", Name: "Public", Icon: "📂", IsPrivate: false},
			{ID: "cat_private", Name: "Private", Icon: "🔒", IsPrivate: true},
		},
		Bookmarks: []model.Bookmark{
			{ID: "bm_public", Title: "Public", URL: "https://example.com", CategoryID: "cat_public", IsPrivate: false},
			{ID: "bm_private", Title: "Private", URL: "https://secret.example.com", CategoryID: "cat_private", IsPrivate: true},
		},
	}

	if err := op.SaveState(state); err != nil {
		t.Fatalf("save state failed: %v", err)
	}

	publicState, err := op.GetState(false)
	if err != nil {
		t.Fatalf("get public state failed: %v", err)
	}
	if len(publicState.Categories) < 2 {
		t.Fatalf("expected at least 2 public categories, got %d", len(publicState.Categories))
	}
	if len(publicState.Bookmarks) != 1 {
		t.Fatalf("expected 1 public bookmark, got %d", len(publicState.Bookmarks))
	}

	privateState, err := op.GetState(true)
	if err != nil {
		t.Fatalf("get private state failed: %v", err)
	}
	if len(privateState.Categories) < 2 {
		t.Fatalf("expected at least 2 categories, got %d", len(privateState.Categories))
	}
	if len(privateState.Bookmarks) != 2 {
		t.Fatalf("expected 2 bookmarks, got %d", len(privateState.Bookmarks))
	}
}

func TestSaveStateEnsuresDefaultCategory(t *testing.T) {
	cleanup := testutil.SetupTestDB(t)
	defer cleanup()

	state := model.AppState{
		Categories: []model.Category{},
		Bookmarks: []model.Bookmark{
			{ID: "bm_orphan", Title: "Orphan", URL: "https://example.com"},
		},
	}

	if err := op.SaveState(state); err != nil {
		t.Fatalf("save state failed: %v", err)
	}

	stored, err := op.GetState(true)
	if err != nil {
		t.Fatalf("get state failed: %v", err)
	}
	if len(stored.Categories) == 0 {
		t.Fatal("expected default category to be created")
	}
	if stored.Bookmarks[0].CategoryID != op.DefaultCategoryID {
		t.Fatalf("expected bookmark category to be default, got %s", stored.Bookmarks[0].CategoryID)
	}
}
