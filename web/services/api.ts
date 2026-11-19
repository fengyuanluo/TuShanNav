import { Bookmark, Category, AppState } from '../types';

type LoginResponse = {
  token: string;
  expire_at: string;
};

class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

const API_BASE = import.meta.env.VITE_API_BASE || '';

const buildUrl = (path: string) => {
  if (!API_BASE) return path;
  return `${API_BASE}${path}`;
};

const request = async <T>(path: string, options: RequestInit = {}): Promise<T> => {
  const response = await fetch(buildUrl(path), options);
  const text = await response.text();
  const data = text ? JSON.parse(text) : undefined;

  if (!response.ok) {
    const message = data?.message || response.statusText || 'Request failed';
    throw new ApiError(response.status, message);
  }

  return data as T;
};

const withJson = (body: unknown, token?: string): RequestInit => {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  };
};

const withAuthJson = (method: string, body: unknown, token: string): RequestInit => {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };
  return {
    method,
    headers,
    body: JSON.stringify(body),
  };
};

export const ApiService = {
  async fetchState(token?: string): Promise<{ categories: Category[]; bookmarks: Bookmark[] }> {
    const headers: Record<string, string> = {};
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
    const response = await request<{ data: AppState }>('/api/v1/state', { headers });
    return response.data;
  },

  async saveState(state: AppState, token: string): Promise<void> {
    await request('/api/v1/state', withAuthJson('PUT', state, token));
  },

  async login(username: string, password: string, expire = -1): Promise<LoginResponse> {
    const response = await request<{ data: LoginResponse }>('/api/v1/user/login', withJson({
      username,
      password,
      expire,
    }));
    return response.data;
  },

  async changePassword(oldPassword: string, newPassword: string, token: string): Promise<void> {
    await request('/api/v1/user/change-password', withAuthJson('POST', {
      old_password: oldPassword,
      new_password: newPassword,
    }, token));
  },

  async changeUsername(newUsername: string, token: string): Promise<void> {
    await request('/api/v1/user/change-username', withAuthJson('POST', {
      new_username: newUsername,
    }, token));
  },

  async fetchProfile(token: string): Promise<{ username: string }> {
    const response = await request<{ data: { username: string } }>('/api/v1/user/me', {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.data;
  },
};

export const isApiError = (err: unknown): err is ApiError => err instanceof ApiError;
