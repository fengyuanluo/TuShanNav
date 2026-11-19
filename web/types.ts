
export interface Bookmark {
  id: string;
  title: string;
  url: string;
  description?: string;
  icon?: string; // URL or emoji
  categoryId: string;
  isPrivate: boolean;
  createdAt: number;
}

export interface Category {
  id: string;
  name: string;
  icon: string; // emoji or icon name
  isPrivate?: boolean; // New field for category privacy
}

export type BackgroundType = 'none' | 'bing' | 'custom';

export interface BackgroundSettings {
  type: BackgroundType;
  customUrl?: string; // For custom URL or Base64 data
}

export type AIProvider = 'gemini' | 'openai';

export interface AISettings {
  provider: AIProvider;
  apiKey: string;
  baseUrl: string; // specific for OpenAI compatible
  model: string;
}

export interface AppState {
  bookmarks: Bookmark[];
  categories: Category[];
}

export type Theme = 'dark' | 'light' | 'blue' | 'cyan';
export type Language = 'en' | 'zh';

export interface AISuggestion {
  title: string;
  description: string;
  categoryId: string; // We will try to map this to existing, or suggest a new one
  suggestedCategoryName?: string; // If ID not found
  icon: string;
}
