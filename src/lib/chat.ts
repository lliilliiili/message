// 聊天相關 API 服務

import { apiService, API_CONFIG, Conversation, ChatMessage, ApiResponse } from './api';
import { authService } from './auth';

// 聊天服務類別
export class ChatService {
  // 獲取用戶的所有對話
  static async getConversations(): Promise<Conversation[]> {
    try {
      // 獲取當前用戶資訊
      const currentUser = await authService.getCurrentUser();
      
      const response = await apiService.get<ApiResponse<any[]>>(
        API_CONFIG.ENDPOINTS.CONVERSATIONS,
        true // 需要認證
      );
      
      // 檢查 API 回應格式
      if (!response.success || !response.data) {
        throw new Error(response.message || '獲取對話列表失敗');
      }
      
      // 轉換 API 資料格式：將 id 轉換為 _id
      const conversations: Conversation[] = response.data.map((conv: any) => {
        // 保留原始的 name 資料，不要在這裡預處理
        // 讓前端在渲染時動態計算顯示名稱
        return {
          _id: conv.id, // API 使用 id，前端期望 _id
          name: conv.name || '', // 保留原始名稱，即使是空字串
          type: conv.type,
          participants: conv.participants || [],
          lastMessage: conv.lastMessage,
          lastMessageAt: conv.lastMessageAt,
          createdAt: conv.createdAt || new Date().toISOString(),
          updatedAt: conv.updatedAt || new Date().toISOString(),
          group_picture: conv.group_picture
        };
      });
      
      return conversations;
    } catch (error) {
      throw new Error(`獲取對話列表失敗: ${error instanceof Error ? error.message : '未知錯誤'}`);
    }
  }

  // 獲取特定對話的所有訊息
  static async getMessages(conversationId: string): Promise<ChatMessage[]> {
    try {
      const response = await apiService.get<ApiResponse<any[]>>(
        API_CONFIG.ENDPOINTS.MESSAGES(conversationId),
        true // 需要認證
      );
      
      // 檢查 API 回應格式
      if (!response.success) {
        throw new Error(response.message || '獲取訊息失敗');
      }
      
      // 如果沒有訊息資料，返回空陣列（這是正常情況）
      if (!response.data || !Array.isArray(response.data)) {
        console.log('此對話暫無訊息或資料格式異常，返回空陣列');
        return [];
      }
      
      // 轉換 API 資料格式：將 id 轉換為 _id
      const messages: ChatMessage[] = response.data.map((msg: any) => ({
        _id: msg.id || msg._id, // API 可能使用 id 或 _id
        content: msg.content || '',
        conversationId: msg.conversationId || conversationId,
        senderId: msg.senderId || '',
        senderName: msg.senderName || '未知用戶',
        senderProfilePicture: msg.senderProfilePicture,
        timestamp: msg.timestamp || new Date().toISOString()
      }));
      
      return messages;
    } catch (error) {
      console.error('獲取訊息時發生錯誤:', error);
      // 不要拋出錯誤，而是返回空陣列，讓 UI 顯示「暫無訊息」
      return [];
    }
  }

  // 建立新對話（私訊或群聊）
  static async createRoom(memberIds: string[], name?: string): Promise<Conversation> {
    try {
      const payload: { memberIds: string[], name?: string } = { memberIds };
      if (name && name.trim() !== '') {
        payload.name = name;
      }
      
      const response = await apiService.post<ApiResponse<any>>(
        API_CONFIG.ENDPOINTS.ROOMS,
        payload,
        true //需要認證
      );

      if (!response.success || !response.data) {
        throw new Error(response.message || '建立對話失敗');
      }

      // 後端返回的應該是 conversation 物件，我們需要將 id 轉為 _id
      const conv = response.data;
      
      // 保留原始的 name 資料，不要在這裡預處理
      // 讓前端在渲染時動態計算顯示名稱
      return {
        _id: conv.id,
        name: conv.name || '', // 保留原始名稱，即使是空字串
        type: conv.type,
        participants: conv.participants || [],
        lastMessage: conv.lastMessage,
        lastMessageAt: conv.lastMessageAt,
        createdAt: conv.createdAt,
        updatedAt: conv.updatedAt,
        group_picture: conv.group_picture
      };
    } catch (error) {
      throw new Error(`建立對話失敗: ${error instanceof Error ? error.message : '未知錯誤'}`);
    }
  }
}

// 導出聊天服務實例
export const chatService = ChatService;