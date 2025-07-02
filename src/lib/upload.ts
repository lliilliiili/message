// 檔案上傳相關 API 服務

import { apiService, API_CONFIG, ApiResponse } from './api';

// 上傳回應類型
export interface UploadResponse {
  filename: string;
  originalName: string;
  size: number;
  path: string;
  url: string;
}

// 檔案上傳服務類別
export class UploadService {
  // 上傳圖片
  static async uploadImage(file: File): Promise<ApiResponse<UploadResponse>> {
    try {
      // 檢查檔案類型
      if (!file.type.startsWith('image/')) {
        throw new Error('只能上傳圖片檔案');
      }

      // 檢查檔案大小 (10MB)
      const maxSize = 10 * 1024 * 1024; // 10MB in bytes
      if (file.size > maxSize) {
        throw new Error('檔案大小不能超過 10MB');
      }

      const formData = new FormData();
      formData.append('image', file);

      const response = await apiService.uploadFile<ApiResponse<UploadResponse>>(
        API_CONFIG.ENDPOINTS.UPLOAD_PROFILE_PICTURE,
        formData
      );

      return response;
    } catch (error) {
      throw new Error(`圖片上傳失敗: ${error instanceof Error ? error.message : '未知錯誤'}`);
    }
  }

  // 獲取用戶上傳的照片 URL
  static getPhotoUrl(filename: string): string {
    return `${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.GET_PHOTO(filename)}`;
  }

  // 獲取系統預設圖片 URL
  static getImageUrl(filename: string): string {
    return `${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.GET_IMAGE(filename)}`;
  }

  // 驗證圖片檔案
  static validateImageFile(file: File): { valid: boolean; error?: string } {
    // 檢查檔案類型
    if (!file.type.startsWith('image/')) {
      return { valid: false, error: '只能上傳圖片檔案' };
    }

    // 檢查檔案大小 (10MB)
    const maxSize = 10 * 1024 * 1024; // 10MB in bytes
    if (file.size > maxSize) {
      return { valid: false, error: '檔案大小不能超過 10MB' };
    }

    // 檢查支援的圖片格式
    const supportedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
    if (!supportedTypes.includes(file.type)) {
      return { valid: false, error: '不支援的圖片格式，請使用 JPEG、PNG、GIF 或 WebP' };
    }

    return { valid: true };
  }

  // 預覽圖片
  static createImagePreview(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        if (e.target?.result) {
          resolve(e.target.result as string);
        } else {
          reject(new Error('無法讀取檔案'));
        }
      };
      reader.onerror = () => reject(new Error('檔案讀取失敗'));
      reader.readAsDataURL(file);
    });
  }
}

// 導出檔案上傳服務實例
export const uploadService = UploadService;