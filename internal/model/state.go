package model

type Category struct {
	ID        string `json:"id" gorm:"primaryKey"`
	Name      string `json:"name"`
	Icon      string `json:"icon"`
	IsPrivate bool   `json:"isPrivate"`
	CreatedAt int64  `json:"createdAt"`
	UpdatedAt int64  `json:"updatedAt"`
}

type Bookmark struct {
	ID          string `json:"id" gorm:"primaryKey"`
	Title       string `json:"title"`
	URL         string `json:"url"`
	Description string `json:"description"`
	Icon        string `json:"icon"`
	CategoryID  string `json:"categoryId" gorm:"index"`
	IsPrivate   bool   `json:"isPrivate"`
	CreatedAt   int64  `json:"createdAt"`
	UpdatedAt   int64  `json:"updatedAt"`
}

type AppState struct {
	Categories []Category `json:"categories"`
	Bookmarks  []Bookmark `json:"bookmarks"`
}
