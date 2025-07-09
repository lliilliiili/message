// API 配置和基礎服務

// API 基礎配置
export const API_CONFIG = {
  BASE_URL: process.env.NEXT_PUBLIC_API_URL || 'http://10.16.60.36:3000',
  ENDPOINTS: {
    // 認證相關
    REGISTER: '/auth/register',
    LOGIN: '/auth/login',
    VALIDATE: '/auth/validate',
    WS_TICKET: '/auth/ws-ticket',
    
    // 用戶相關
    USERS: '/users',
    USERNAMES: '/users/usernames',
    USER_BY_USERNAME: (username: string) => `/users/${username}`,
    USER_FRIENDS: (id: string) => `/users/${id}/friends`,
    ADD_FRIEND: (id: string) => `/users/${id}/friends`,
    REMOVE_FRIEND: (id: string, friendId: string) => `/users/${id}/friends/${friendId}`,
    
    // 聊天相關
    CONVERSATIONS: '/chat/conversations',
    ROOMS: '/chat/rooms',
    MESSAGES: (conversationId: string) => `/chat/conversations/${conversationId}/messages`,
    SEND_MESSAGE: '/chat/messages',
    
    // 檔案上傳
    UPLOAD_PROFILE_PICTURE: '/upload/profile-picture',
    GET_PHOTO: (filename: string) => `/upload/photos/${filename}`,
    GET_IMAGE: (filename: string) => `/upload/images/${filename}`,
  }
};

// API 回應類型定義
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  meta?: {
    timestamp: string;
  };
}

// 錯誤類型定義
export interface ApiError {
  success: false;
  message: string;
  statusCode?: number;
}

// 用戶類型定義
export interface User {
  _id: string;
  username: string;
  email: string;
  name?: string;
  profilePicture?: string;
  status?: string;
  friends?: string[];
  createdAt?: string;
  updatedAt?: string;
}

// 登入回應類型
export interface LoginResponse {
  accessToken: string;
  user: User;
  ws_ticket: string;
}

// 註冊請求類型
export interface RegisterRequest {
  username: string;
  name: string;
  email: string;
  password: string;
}

// 註冊回應類型
export interface RegisterResponse {
  user: {
    _id: string;
    username: string;
    email: string;
    name: string;
  };
  accessToken: string;
}

// 對話類型定義
export interface Conversation {
  _id: string;
  name: string;
  type: string;
  participants: {
    _id: string;
    username: string;
    profilePicture?: string;
  }[];
  lastMessage?: {
    content: string;
    timestamp: string;
    senderName: string;
  };
  lastMessageAt?: string;
  createdAt: string;
  updatedAt: string;
  group_picture?: string;
}

// 訊息類型定義
export interface ChatMessage {
  _id: string;
  content: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  senderProfilePicture?: string;
  timestamp: string;
  pending?: boolean; // 用於樂觀 UI，標識是否為待處理訊息
  error?: boolean;   // 用於樂觀 UI，標識訊息是否發送失敗
  tempId?: string;   // 用於樂觀 UI，唯一標識臨時訊息
}

// 基礎 API 請求函數
class ApiService {
  private baseUrl: string;
  private token: string | null = null;

  constructor(baseUrl: string = API_CONFIG.BASE_URL) {
    this.baseUrl = baseUrl;
    // 從 localStorage 獲取 token
    if (typeof window !== 'undefined') {
      this.token = localStorage.getItem('auth_token');
    }
  }

  // 設置認證 token
  setToken(token: string) {
    this.token = token;
    if (typeof window !== 'undefined') {
      localStorage.setItem('auth_token', token);
    }
  }

  // 清除認證 token
  clearToken() {
    this.token = null;
    if (typeof window !== 'undefined') {
      localStorage.removeItem('auth_token');
    }
  }

  // 獲取請求標頭
  private getHeaders(includeAuth: boolean = true): HeadersInit {
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
    };

    if (includeAuth && this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    return headers;
  }

  // 基礎請求方法
  private async request<T>(
    endpoint: string,
    options: RequestInit = {},
    requireAuth: boolean = false
  ): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;
    const config: RequestInit = {
      ...options,
      headers: {
        ...this.getHeaders(requireAuth),
        ...options.headers,
      },
    };

    try {
      const response = await fetch(url, config);
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({
          message: `HTTP ${response.status}: ${response.statusText}`
        }));
        
        // 如果是401錯誤，清除token
        if (response.status === 401) {
          console.warn('🚨 收到401錯誤，清除本地token');
          this.clearToken();
          throw new Error(`401: 認證失敗，請重新登入`);
        }
        
        throw new Error(errorData.message || `請求失敗: ${response.status}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('API 請求錯誤:', error);
      throw error;
    }
  }

  // GET 請求
  async get<T>(endpoint: string, requireAuth: boolean = false): Promise<T> {
    return this.request<T>(endpoint, { method: 'GET' }, requireAuth);
  }

  // POST 請求
  async post<T>(endpoint: string, data?: any, requireAuth: boolean = false): Promise<T> {
    return this.request<T>(
      endpoint,
      {
        method: 'POST',
        body: data ? JSON.stringify(data) : undefined,
      },
      requireAuth
    );
  }

  // PUT 請求
  async put<T>(endpoint: string, data?: any, requireAuth: boolean = false): Promise<T> {
    return this.request<T>(
      endpoint,
      {
        method: 'PUT',
        body: data ? JSON.stringify(data) : undefined,
      },
      requireAuth
    );
  }

  // DELETE 請求
  async delete<T>(endpoint: string, requireAuth: boolean = false): Promise<T> {
    return this.request<T>(endpoint, { method: 'DELETE' }, requireAuth);
  }

  // 檔案上傳請求
  async uploadFile<T>(endpoint: string, formData: FormData, requireAuth: boolean = false): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;
    const headers: HeadersInit = {};
    
    if (requireAuth && this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers,
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({
          message: `HTTP ${response.status}: ${response.statusText}`
        }));
        throw new Error(errorData.message || `上傳失敗: ${response.status}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('檔案上傳錯誤:', error);
      throw error;
    }
  }
}

// 創建 API 服務實例
export const apiService = new ApiService();

// 導出 API 服務類別供其他地方使用
export { ApiService };