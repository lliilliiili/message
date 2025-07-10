// 用戶相關 API 服務

import { apiService, API_CONFIG, User, ApiResponse } from './api';
import { authService } from './auth';

// 用戶服務類別
export class UserService {
  // 檢查登入狀態的輔助方法
  private static checkAuthStatus(): void {
    if (!authService.isLoggedIn()) {
      throw new Error('用戶未登入，請先登入後再試');
    }
  }

  // 獲取所有用戶
  static async getAllUsers(): Promise<User[]> {
    try {
      // 檢查登入狀態
      this.checkAuthStatus();
      
      const response = await apiService.get<ApiResponse<User[]>>(
        API_CONFIG.ENDPOINTS.USERS,
        true // 需要認證
      );
      // API 回應將使用者陣列包裝在 data 屬性中，這裡直接回傳 data
      return response.data || [];
    } catch (error) {
      // 如果是401錯誤，清除token並提示重新登入
      if (error instanceof Error && error.message.includes('401')) {
        authService.logout();
        throw new Error('登入已過期，請重新登入');
      }
      throw new Error(`獲取用戶列表失敗: ${error instanceof Error ? error.message : '未知錯誤'}`);
    }
  }

  // 獲取所有用戶名
  static async getAllUsernames(): Promise<string[]> {
    try {
      // 檢查登入狀態
      this.checkAuthStatus();
      
      const response = await apiService.get<{ usernames: string[] }>(
        API_CONFIG.ENDPOINTS.USERNAMES,
        true // 需要認證
      );
      return response.usernames;
    } catch (error) {
      // 如果是401錯誤，清除token並提示重新登入
      if (error instanceof Error && error.message.includes('401')) {
        authService.logout();
        throw new Error('登入已過期，請重新登入');
      }
      throw new Error(`獲取用戶名列表失敗: ${error instanceof Error ? error.message : '未知錯誤'}`);
    }
  }

  // 根據用戶名獲取用戶資訊
  static async getUserByUsername(username: string): Promise<User> {
    try {
      // 檢查登入狀態
      this.checkAuthStatus();
      
      const response = await apiService.get<User>(
        API_CONFIG.ENDPOINTS.USER_BY_USERNAME(username),
        true // 需要認證
      );
      return response;
    } catch (error) {
      // 如果是401錯誤，清除token並提示重新登入
      if (error instanceof Error && error.message.includes('401')) {
        authService.logout();
        throw new Error('登入已過期，請重新登入');
      }
      throw new Error(`獲取用戶資訊失敗: ${error instanceof Error ? error.message : '未知錯誤'}`);
    }
  }

  // 更新用戶頭貼
  static async updateProfilePicture(username: string, imageUrl: string): Promise<{ success: boolean; user: User }> {
    try {
      // 檢查登入狀態
      this.checkAuthStatus();
      
      const response = await apiService.post<{ success: boolean; message: string; data: { user: User } }>(
        API_CONFIG.ENDPOINTS.UPLOAD_PROFILE_PICTURE,
        { username, imageUrl },
        true // 需要認證
      );
      
      return {
        success: response.success,
        user: response.data.user
      };
    } catch (error) {
      // 如果是401錯誤，清除token並提示重新登入
      if (error instanceof Error && error.message.includes('401')) {
        authService.logout();
        throw new Error('登入已過期，請重新登入');
      }
      throw new Error(`更新頭貼失敗: ${error instanceof Error ? error.message : '未知錯誤'}`);
    }
  }
}

// 導出用戶服務實例
export const userService = UserService;