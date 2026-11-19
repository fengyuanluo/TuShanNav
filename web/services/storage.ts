
import { Language, Theme, BackgroundSettings, AISettings } from '../types';

// Storage Keys
const KEY_THEME = 'nexus_theme_pref';
const KEY_LANG = 'nexus_lang_pref';
const KEY_BG_SETTINGS = 'nexus_bg_settings';
const KEY_AI_SETTINGS = 'nexus_ai_settings';
const KEY_AUTH_TOKEN = 'nexus_auth_token';
const KEY_AUTH_USERNAME = 'nexus_auth_username';

const INITIAL_BG: BackgroundSettings = {
    type: 'none'
};

const INITIAL_AI: AISettings = {
    provider: 'gemini',
    apiKey: '', // Empty by default
    baseUrl: 'https://generativelanguage.googleapis.com', // Default for Gemini REST (if used) or just unused for SDK
    model: 'gemini-2.0-flash'
};

export const StorageService = {
  // --- Preferences ---
  getTheme: (): Theme => {
    return (localStorage.getItem(KEY_THEME) as Theme) || 'light';
  },

  saveTheme: (theme: Theme) => {
    localStorage.setItem(KEY_THEME, theme);
  },

  getLanguage: (): Language => {
    // Detect browser language if not set
    const saved = localStorage.getItem(KEY_LANG) as Language;
    if (saved) return saved;
    return navigator.language.startsWith('zh') ? 'zh' : 'en';
  },

  saveLanguage: (lang: Language) => {
    localStorage.setItem(KEY_LANG, lang);
  },

  // --- Background ---
  getBackgroundSettings: (): BackgroundSettings => {
    try {
        const data = localStorage.getItem(KEY_BG_SETTINGS);
        return data ? JSON.parse(data) : INITIAL_BG;
    } catch {
        return INITIAL_BG;
    }
  },

  saveBackgroundSettings: (settings: BackgroundSettings) => {
      localStorage.setItem(KEY_BG_SETTINGS, JSON.stringify(settings));
  },

  // --- AI Settings ---
  getAISettings: (): AISettings => {
      try {
          const data = localStorage.getItem(KEY_AI_SETTINGS);
          if (data) {
              const parsed = JSON.parse(data);
              // Merge with initial to ensure new fields exist
              return { ...INITIAL_AI, ...parsed };
          }
          // Fallback: try to use env var if storage is empty
          if (process.env.API_KEY) {
              return { ...INITIAL_AI, apiKey: process.env.API_KEY };
          }
          return INITIAL_AI;
      } catch {
          return INITIAL_AI;
      }
  },

  saveAISettings: (settings: AISettings) => {
      localStorage.setItem(KEY_AI_SETTINGS, JSON.stringify(settings));
  },

  // --- Auth ---
  getAuthToken: (): string => {
    return localStorage.getItem(KEY_AUTH_TOKEN) || '';
  },

  saveAuthToken: (token: string) => {
    localStorage.setItem(KEY_AUTH_TOKEN, token);
  },

  clearAuthToken: () => {
    localStorage.removeItem(KEY_AUTH_TOKEN);
  },

  getAuthUsername: (): string => {
    return localStorage.getItem(KEY_AUTH_USERNAME) || '';
  },

  saveAuthUsername: (username: string) => {
    localStorage.setItem(KEY_AUTH_USERNAME, username);
  },

  clearAuthUsername: () => {
    localStorage.removeItem(KEY_AUTH_USERNAME);
  }
};
