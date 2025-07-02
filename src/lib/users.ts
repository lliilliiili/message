// 用戶相關 API 服務

import { apiService, API_CONFIG, User } from './api';

// 用戶服務類別
export class UserService {
  // 獲取所有用戶
  static async getAllUsers(): Promise<User[]> {
    try {
      const response = await apiService.get<User[]>(API_CONFIG.ENDPOINTS.USERS);
      return response;
    } catch (error) {
      throw new Error(`獲取用戶列表失敗: ${error instanceof Error ? error.message : '未知錯誤'}`);
    }
  }

  // 獲取所有用戶名
  static async getAllUsernames(): Promise<string[]> {
    try {
      const response = await apiService.get<{ usernames: string[] }>(
        API_CONFIG.ENDPOINTS.USERNAMES
      );
      return response.usernames;
    } catch (error) {
      throw new Error(`獲取用戶名列表失敗: ${error instanceof Error ? error.message : '未知錯誤'}`);
    }
  }

  // 根據用戶名獲取用戶資訊
  static async getUserByUsername(username: string): Promise<User> {
    try {
      const response = await apiService.get<User>(
        API_CONFIG.ENDPOINTS.USER_BY_USERNAME(username)
      );
      return response;
    } catch (error) {
      throw new Error(`獲取用戶資訊失敗: ${error instanceof Error ? error.message : '未知錯誤'}`);
    }
  }

  // 更新用戶頭貼
  static async updateProfilePicture(username: string, imageUrl: string): Promise<{ success: boolean; user: User }> {
    try {
      const response = await apiService.post<{ success: boolean; message: string; data: { user: User } }>(
        API_CONFIG.ENDPOINTS.UPLOAD_PROFILE_PICTURE,
        { username, imageUrl }
      );
      
      return {
        success: response.success,
        user: response.data.user
      };
    } catch (error) {
      throw new Error(`更新頭貼失敗: ${error instanceof Error ? error.message : '未知錯誤'}`);
    }
  }
}

// 導出用戶服務實例
export const userService = UserService;