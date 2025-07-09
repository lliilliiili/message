// 認證相關 API 服務

import { apiService, API_CONFIG, ApiResponse, LoginResponse, RegisterRequest, RegisterResponse, User } from './api';

// 小工具：確保一定有 _id
function normalizeUser(u: Partial<User>): User {
  return { ...u, _id: (u as any)._id ?? (u as any).id } as User;
}

// 登入請求資料類型
export interface LoginRequest {
  emailOrUsername: string;
  password: string;
}

// 認證服務類別
export class AuthService {
  // 用戶註冊
  static async register(userData: RegisterRequest): Promise<ApiResponse<RegisterResponse>> {
    try {
      const response = await apiService.post<ApiResponse<RegisterResponse>>(
        API_CONFIG.ENDPOINTS.REGISTER,
        userData
      );
      
      // 如果註冊成功，保存 token
      if (response.success && response.data?.accessToken) {
        apiService.setToken(response.data.accessToken);
      }
      
      return response;
    } catch (error) {
      throw new Error(`註冊失敗: ${error instanceof Error ? error.message : '未知錯誤'}`);
    }
  }

  // 用戶登入
  static async login(credentials: LoginRequest): Promise<ApiResponse<LoginResponse>> {
    try {
      const response = await apiService.post<ApiResponse<LoginResponse>>(
        API_CONFIG.ENDPOINTS.LOGIN,
        credentials
      );
      
      // 如果登入成功，保存 token
      if (response.success && response.data?.accessToken) {
        apiService.setToken(response.data.accessToken);
      }
      
      return response;
    } catch (error) {
      throw new Error(`登入失敗: ${error instanceof Error ? error.message : '未知錯誤'}`);
    }
  }

  // 驗證 token 有效性
  static async validateToken(): Promise<ApiResponse<{ valid: boolean; user: User }>> {
    try {
      const response = await apiService.get<ApiResponse<{ valid: boolean; user: User }>>(
        API_CONFIG.ENDPOINTS.VALIDATE,
        true // 需要認證
      );
      
      return response;
    } catch (error) {
      // Token 無效時清除本地存儲的 token
      apiService.clearToken();
      throw new Error(`Token 驗證失敗: ${error instanceof Error ? error.message : '未知錯誤'}`);
    }
  }

  // 登出
  static logout(): void {
    apiService.clearToken();
  }

  // 檢查是否已登入
  static isLoggedIn(): boolean {
    if (typeof window === 'undefined') return false;
    const token = localStorage.getItem('auth_token');
    console.log('🔍 檢查登入狀態 - token存在:', !!token);
    if (token) {
      console.log('🔍 當前token前10個字符:', token.substring(0, 10) + '...');
    }
    return !!token;
  }

  // 調試：獲取token狀態
  static getTokenStatus(): { hasToken: boolean; tokenPreview?: string } {
    if (typeof window === 'undefined') return { hasToken: false };
    const token = localStorage.getItem('auth_token');
    return {
      hasToken: !!token,
      tokenPreview: token ? token.substring(0, 20) + '...' : undefined
    };
  }

  // 獲取當前用戶資訊
  static async getCurrentUser(): Promise<User | null> {
    try {
      if (!this.isLoggedIn()) {
        console.log('用戶未登入');
        return null;
      }
      
      const response = await this.validateToken();
      console.log('validateToken 完整回應:', response);
      console.log('response.data:', response.data);
      console.log('response.data?.user:', response.data?.user);
      
      if (response.data?.user) {
        const normalizedUser = normalizeUser(response.data.user);
        console.log('正規化後的用戶物件:', normalizedUser);
        console.log('用戶 _id:', normalizedUser._id);
        console.log('用戶 id:', (normalizedUser as any).id);
        return normalizedUser;
      }
      
      return null;
    } catch (error) {
      console.error('獲取用戶資訊失敗:', error);
      return null;
    }
  }

  // 獲取 WebSocket 票證
  static async getWebSocketTicket(): Promise<ApiResponse<{ ticket: string }>> {
    try {
      const response = await apiService.post<ApiResponse<{ ticket: string }>>(
        API_CONFIG.ENDPOINTS.WS_TICKET,
        {},
        true // 需要認證
      );
      
      return response;
    } catch (error) {
      throw new Error(`獲取 WebSocket 票證失敗: ${error instanceof Error ? error.message : '未知錯誤'}`);
    }
  }
}

// 導出認證服務實例
export const authService = AuthService;