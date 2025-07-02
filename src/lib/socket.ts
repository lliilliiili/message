// WebSocket 服務 (Socket.IO)

import { API_CONFIG } from './api';

// Socket.IO 訊息類型定義
// 定義客戶端發送到伺服器的訊息格式
export interface SocketMessage {
  content: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  senderProfilePicture?: string;
  tempId?: string; // 用於樂觀 UI，匹配客戶端生成的臨時 ID
}

// Socket 事件類型
export interface SocketEvents {
  // 發送事件
  joinRoom: (roomId: string) => void;
  leaveRoom: (roomId: string) => void;
  sendMessage: (message: SocketMessage) => void;
  
  // 接收事件
  newMessage: (message: SocketMessage) => void;
  roomJoined: (data: { success: boolean; room: string }) => void;
  roomLeft: (data: { success: boolean }) => void;
  messageSent: (data: { success: boolean; message: SocketMessage }) => void;
}

// WebSocket 服務類別
export class SocketService {
  private socket: any = null;
  private isConnected: boolean = false;
  private reconnectAttempts: number = 0;
  private maxReconnectAttempts: number = 5;
  private reconnectDelay: number = 1000;

  // 連接到 Socket.IO 服務器
  async connect(wsTicket?: string): Promise<void> {
    try {
      // 動態導入 socket.io-client (避免 SSR 問題)
      const { io } = await import('socket.io-client');
      
      console.log('[Socket] 開始連接...');
      
      // 🔍 重點修改：每次連線前都取得新票證，避免一次性票證或過期問題
      let finalTicket = wsTicket;
      if (!finalTicket) {
        console.log('[Socket] 沒有提供票證，嘗試取得新票證...');
        try {
          const { authService } = await import('./auth');
          const resp = await authService.getWebSocketTicket();
          finalTicket = resp.data?.ticket;
          console.log('[Socket] 成功取得新票證');
        } catch (e) {
          console.error('[Socket] 取得票證失敗:', e);
          throw new Error('無法取得 WebSocket 票證');
        }
      }
      
      console.log('[Debug] 使用票證:', finalTicket?.substring(0, 20) + '...', 'length:', finalTicket?.length);
      
      // 🔍 先斷開舊連線，確保使用全新 socket instance
      if (this.socket) {
        this.socket.disconnect();
        this.socket = null;
      }
      
      const wsUrl = process.env.NEXT_PUBLIC_WS_URL || 'ws://10.16.60.36:3001';

      console.log(`[Debug] Socket 選項: 直接連接 ${wsUrl}，使用 ws_ticket 認證`);
      
      // 🔍 啟用 socket.io-client 低階除錯（可在 DevTools Console 看到詳細 frame）
      if (typeof window !== 'undefined') {
        localStorage.debug = 'socket.io-client:*';
        console.log('[Debug] 已啟用 socket.io-client 除錯模式');
      }
      
      // 🔍 直接連接到 WebSocket 伺服器
      this.socket = io(wsUrl, {
        //path: '/chat',  // ← 如果後端使用 io.of('/chat') namespace，保留此行
        transports: ['websocket'],
        query: {
          ticket: finalTicket
        }
      });

      // 連接事件監聽
      this.socket.on('connect', () => {
        console.log('✅ Socket 連接成功 - socket.id:', this.socket.id);
        this.isConnected = true;
        this.reconnectAttempts = 0;
      });

      this.socket.on('disconnect', (reason: string) => {
        console.warn('❌ Socket 連接斷開 - 原因:', reason, '- socket.id:', this.socket?.id);
        if (reason === 'io server disconnect') {
          console.error('🚨 伺服器主動斷線！這通常表示：\n1. 認證欄位名稱錯誤（token vs ws_ticket）\n2. 票證過期或一次性票證重複使用\n3. 握手後 middleware 權限驗證失敗');
        }
        this.isConnected = false;
        this.handleReconnect();
      });

      this.socket.on('connect_error', async (err: Error) => {
        console.error('❌ Socket 連接錯誤:', err.message, err);
        this.isConnected = false;
        try {
          await this.refreshTicket();
          this.socket.connect();   // 直接嘗試帶新票再連一次
        } catch {
          this.handleReconnect();
        }
      });

    } catch (error) {
      console.error('Socket 初始化失敗:', error);
      throw new Error('無法連接到聊天服務器');
    }
  }

  // 監聽連接成功事件
  onConnect(callback: () => void): void {
    if (this.socket) {
      this.socket.on('connect', callback);
    } else {
      console.warn('Socket尚未初始化，無法監聽 onConnect 事件');
    }
  }

  // 監聽斷線事件
  onDisconnect(callback: (reason: string) => void): void {
    if (this.socket) {
      this.socket.on('disconnect', callback);
    }
  }

  // 刷新 WebSocket 票證
  private async refreshTicket(): Promise<void> {
    try {
      const { authService } = await import('./auth');   // 動態載入避免循環依賴
      const resp = await authService.getWebSocketTicket();
      const newTicket = resp.data?.ticket;
      if (!newTicket) throw new Error('No ws_ticket in response');
      this.socket.auth = { token: newTicket };          // 核心：換票
    } catch (e) {
      console.error('[socket] 取得新 ws_ticket 失敗:', e);
      throw e;
    }
  }

  // 處理重新連接
  private handleReconnect(): void {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++;
      console.log(`嘗試重新連接 (${this.reconnectAttempts}/${this.maxReconnectAttempts})`);
      
      setTimeout(async () => {
        if (!this.isConnected && this.socket) {
          try {
            await this.refreshTicket();      // ⬅️ 先去後端換新票
            this.socket.connect();           //    再重連
          } catch {
            // 拿不到票就放棄這次重連，等下一次
          }
        }
      }, this.reconnectDelay * this.reconnectAttempts);
    } else {
      console.error('達到最大重連次數，停止重連');
    }
  }

  // 斷開連接
  disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.isConnected = false;
    }
  }

  // 檢查連接狀態
  isSocketConnected(): boolean {
    return this.isConnected && this.socket?.connected;
  }

  // 加入聊天室
  joinRoom(roomId: string): void {
    if (!this.isSocketConnected()) {
      throw new Error('Socket 未連接');
    }
    
    console.log(`[Socket] 加入房間: ${roomId}`);
    
    // 🔍 調試用：暫時註解下面的 emit 來測試是否為 joinRoom 導致斷線
    // 如果註解後不再斷線，則確定是房間權限問題
    this.socket.emit(
      'joinRoom', 
      roomId, 
      (resp: { success?: boolean; error?: string }) => {
        console.log('[ack] joinRoom:', resp);
        if (!resp?.success) {
          console.error('joinRoom 失敗:', resp?.error);
        }
      }
    );
    
    // 🔍 如果要測試純連線（不進房），請註解上面的 emit 並取消註解下面這行：
    // console.log('[Debug] joinRoom 已暫時禁用，僅保持連線');
  }

  // 離開聊天室
  leaveRoom(roomId: string): void {
    if (!this.isSocketConnected()) {
      throw new Error('Socket 未連接');
    }
    
    this.socket.emit('leaveRoom', roomId);
  }

  // 發送訊息
  sendMessage(message: SocketMessage, 
              ack?: (resp: { success:boolean; message:SocketMessage }) => void): void {
    if (!this.isSocketConnected()) throw new Error('Socket 未連接');
    this.socket.emit('sendMessage', message, ack);
  }

  // 監聽新訊息
  onNewMessage(callback: (message: SocketMessage) => void): void {
    if (this.socket) {
      this.socket.on('newMessage', callback);
    }
  }

  // 監聽房間加入成功
  onRoomJoined(callback: (data: { success: boolean; room: string }) => void): void {
    if (!this.socket) {
      throw new Error('Socket 未初始化');
    }
    
    this.socket.on('roomJoined', callback);
  }

  // 監聽房間離開成功
  onRoomLeft(callback: (data: { success: boolean }) => void): void {
    if (!this.socket) {
      throw new Error('Socket 未初始化');
    }
    
    this.socket.on('roomLeft', callback);
  }

  // 監聽訊息發送成功
  onMessageSent(callback: (data: { success: boolean; message: SocketMessage }) => void): void {
    if (!this.socket) {
      throw new Error('Socket 未初始化');
    }
    
    this.socket.on('messageSent', callback);
  }

  // 移除事件監聽器
  off(event: string, callback?: Function): void {
    if (this.socket) {
      this.socket.off(event, callback);
    }
  }

  // 移除所有事件監聽器
  removeAllListeners(): void {
    if (this.socket) {
      this.socket.removeAllListeners();
    }
  }
}

// 創建 Socket 服務實例
export const socketService = new SocketService();