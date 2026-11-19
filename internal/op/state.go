package op

import (
	"fmt"
	"time"

	"github.com/fengyuanluo/go-backend-template/internal/db"
	"github.com/fengyuanluo/go-backend-template/internal/model"
	"gorm.io/gorm"
)

const DefaultCategoryID = "cat_default"

func StateInit() error {
	return ensureDefaultCategory()
}

func GetState(includePrivate bool) (model.AppState, error) {
	var categories []model.Category
	categoryQuery := db.GetDB().Order("created_at asc")
	if !includePrivate {
		categoryQuery = categoryQuery.Where("is_private = ?", false)
	}
	if err := categoryQuery.Find(&categories).Error; err != nil {
		return model.AppState{}, fmt.Errorf("failed to load categories: %w", err)
	}

	categoryIDs := make([]string, 0, len(categories))
	for _, cat := range categories {
		categoryIDs = append(categoryIDs, cat.ID)
	}

	var bookmarks []model.Bookmark
	bookmarkQuery := db.GetDB().Order("created_at desc")
	if !includePrivate {
		bookmarkQuery = bookmarkQuery.Where("is_private = ?", false)
		if len(categoryIDs) > 0 {
			bookmarkQuery = bookmarkQuery.Where("category_id IN ?", categoryIDs)
		} else {
			bookmarkQuery = bookmarkQuery.Where("1 = 0")
		}
	}
	if err := bookmarkQuery.Find(&bookmarks).Error; err != nil {
		return model.AppState{}, fmt.Errorf("failed to load bookmarks: %w", err)
	}

	return model.AppState{
		Categories: categories,
		Bookmarks:  bookmarks,
	}, nil
}

func SaveState(state model.AppState) error {
	now := time.Now().UnixMilli()

	categories := normalizeCategories(state.Categories, now)
	bookmarks := normalizeBookmarks(state.Bookmarks, categories, now)

	return db.GetDB().Transaction(func(tx *gorm.DB) error {
		if err := tx.Session(&gorm.Session{AllowGlobalUpdate: true}).Delete(&model.Bookmark{}).Error; err != nil {
			return fmt.Errorf("failed to clear bookmarks: %w", err)
		}
		if err := tx.Session(&gorm.Session{AllowGlobalUpdate: true}).Delete(&model.Category{}).Error; err != nil {
			return fmt.Errorf("failed to clear categories: %w", err)
		}
		if err := tx.Create(&categories).Error; err != nil {
			return fmt.Errorf("failed to save categories: %w", err)
		}
		if len(bookmarks) > 0 {
			if err := tx.Create(&bookmarks).Error; err != nil {
				return fmt.Errorf("failed to save bookmarks: %w", err)
			}
		}
		return nil
	})
}

func normalizeCategories(input []model.Category, now int64) []model.Category {
	seen := make(map[string]bool)
	categories := make([]model.Category, 0, len(input)+1)

	for _, cat := range input {
		if cat.ID == "" {
			continue
		}
		if seen[cat.ID] {
			continue
		}
		seen[cat.ID] = true
		if cat.Name == "" {
			cat.Name = "General"
		}
		if cat.Icon == "" {
			cat.Icon = "📂"
		}
		if cat.CreatedAt == 0 {
			cat.CreatedAt = now
		}
		cat.UpdatedAt = now
		categories = append(categories, cat)
	}

	if !seen[DefaultCategoryID] {
		categories = append(categories, model.Category{
			ID:        DefaultCategoryID,
			Name:      "General",
			Icon:      "📂",
			IsPrivate: false,
			CreatedAt: now,
			UpdatedAt: now,
		})
	}

	return categories
}

func normalizeBookmarks(input []model.Bookmark, categories []model.Category, now int64) []model.Bookmark {
	categoryIDs := make(map[string]bool, len(categories))
	for _, cat := range categories {
		categoryIDs[cat.ID] = true
	}

	seen := make(map[string]bool)
	bookmarks := make([]model.Bookmark, 0, len(input))

	for _, bm := range input {
		if bm.ID == "" {
			continue
		}
		if seen[bm.ID] {
			continue
		}
		seen[bm.ID] = true
		if bm.Title == "" {
			bm.Title = bm.URL
		}
		if bm.URL == "" {
			continue
		}
		if bm.CategoryID == "" || !categoryIDs[bm.CategoryID] {
			bm.CategoryID = DefaultCategoryID
		}
		if bm.CreatedAt == 0 {
			bm.CreatedAt = now
		}
		bm.UpdatedAt = now
		bookmarks = append(bookmarks, bm)
	}

	return bookmarks
}

func ensureDefaultCategory() error {
	var count int64
	if err := db.GetDB().Model(&model.Category{}).Where("id = ?", DefaultCategoryID).Count(&count).Error; err != nil {
		return fmt.Errorf("failed to count categories: %w", err)
	}
	if count > 0 {
		return nil
	}
	now := time.Now().UnixMilli()
	defaultCat := model.Category{
		ID:        DefaultCategoryID,
		Name:      "General",
		Icon:      "📂",
		IsPrivate: false,
		CreatedAt: now,
		UpdatedAt: now,
	}
	if err := db.GetDB().Create(&defaultCat).Error; err != nil {
		return fmt.Errorf("failed to create default category: %w", err)
	}
	return nil
}
