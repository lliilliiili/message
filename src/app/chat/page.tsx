'use client';

import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { PaperClipIcon, PaperAirplaneIcon, MagnifyingGlassIcon, XMarkIcon, PhoneIcon, VideoCameraIcon, UserGroupIcon, ArrowLeftIcon, ChatBubbleLeftIcon, ClipboardDocumentIcon, CheckIcon } from '@heroicons/react/24/outline';
import { SidebarDemo } from '@/components/SideBarAndSetting/sidebar';
import { chatService } from '@/lib/chat';
import { authService } from '@/lib/auth';
import { socketService, SocketMessage } from '@/lib/socket';
import { Conversation, ChatMessage, User } from '@/lib/api';
import { nanoid } from 'nanoid';
import clsx from 'clsx';
import { emojiCategories, skinToneEmojis, skinTones, emojiKeywords, EmojiCategory } from '@/lib/emojiData';
import { AnimatedList } from '@/components/magicui/animated-list';
import { CreateGroupModal } from './components/CreateGroupModal';
import { PrivateChatModal } from './components/PrivateChatModal';
import { getUserId } from '@/utils/getUserId';
import { getConversationDisplayName } from '@/utils/getConversationDisplayName';
import { ChatSidebar } from './components/ChatSidebar';
import { ChatArea } from './components/ChatArea';
import { userService } from '@/lib/users';

// This is a shared type, ideally it would be in a types file.
export interface DisplayContact {
  id: string;
  name: string;
  avatar?: string | null;
  lastMessage: string;
  lastMessageSender?: string;
  timestamp: string;
  isOnline: boolean;
  type: 'one-on-one' | 'group';
  participants: Conversation['participants'];
}

export interface Notification {
  id: string;
  name: string;
  content: string;
  timestamp: string;
  avatar: string | null;
  conversationId: string;
  expiry: number;
  type: 'one-on-one' | 'group';
}

export default function ChatPage() {
  const [selectedContact, setSelectedContact] = useState<string>('');
  const [newMessage, setNewMessage] = useState('');
  const [currentView, setCurrentView] = useState<'chat' | 'settings'>('chat');
  const [zoomLevel, setZoomLevel] = useState(100);
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearchInput, setShowSearchInput] = useState(false);
  const [showMsgSearch, setShowMsgSearch] = useState(false);
  const [messageSearchQuery, setMessageSearchQuery] = useState('');
  const [messageSearchResults, setMessageSearchResults] = useState<ChatMessage[]>([]);
  const [highlightedMessageId, setHighlightedMessageId] = useState<string | null>(null);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [messageHeight, setMessageHeight] = useState(40);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isViewingGroupInfo, setIsViewingGroupInfo] = useState(false);
  const [showMemberInfo, setShowMemberInfo] = useState<string | null>(null); // 顯示成員資訊的用戶ID
  const [memberInfoPosition, setMemberInfoPosition] = useState<{ top: number; left: number; } | null>(null);
  const [isEmailCopied, setIsEmailCopied] = useState(false);
  
  // 表情符號選擇器狀態
  const [activeEmojiCategory, setActiveEmojiCategory] = useState('recent');
  const [emojiSearchQuery, setEmojiSearchQuery] = useState('');
  const [recentEmojis, setRecentEmojis] = useState<string[]>([]);
  const [showSkinTonePicker, setShowSkinTonePicker] = useState<string | null>(null);
  const [selectedSkinTone, setSelectedSkinTone] = useState('');
  
  // 後端資料狀態
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [socketConnected, setSocketConnected] = useState(false);
  const [lastMessage, setLastMessage] = useState<SocketMessage | null>(null);
  
  // 建立群組相關狀態
  const [showCreateGroupModal, setShowCreateGroupModal] = useState(false);
  const [showPrivateChatModal, setShowPrivateChatModal] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [userSearchQuery, setUserSearchQuery] = useState('');
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  
  // Refs
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const emojiPickerRef = useRef<HTMLDivElement>(null);
  const messageRefs = useRef(new Map());
  const searchInputRef = useRef<HTMLInputElement>(null);
  const msgSearchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const resizeWindow = async () => {
      try {
        // 檢查是否在 Tauri 環境中並動態導入 Tauri API
        if (typeof window !== 'undefined' && (window as any).__TAURI__) {
          const { invoke } = await import('@tauri-apps/api/core');
          await invoke('resize_and_center_window', { width: 1200, height: 800 });
          console.log('✅ 窗口大小已調整為 1200x800');
        } else {
          console.log('🌐 瀏覽器環境，跳過窗口大小調整');
        }
      } catch (e) {
        console.warn('⚠️ 無法調整窗口大小:', e);
        // 在瀏覽器環境中這是正常的，不需要拋出錯誤
      }
    };
    resizeWindow();
  }, []);

  const addMessageToList = useCallback((newMessage: ChatMessage) => {
    setMessages(prevMessages => {
      // 如果新訊息沒有 _id，為了避免去重邏輯錯誤，直接加入
      // 同時也給它一個臨時ID，避免React key出問題
      if (!newMessage._id) {
        return [...prevMessages, { ...newMessage, _id: nanoid() }];
      }

      // 如果有 _id，再檢查是否已存在
      if (prevMessages.some(m => m._id === newMessage._id)) {
        return prevMessages;
      }
      return [...prevMessages, newMessage];
    });
  }, []);

  // 自動移除過期的通知
  useEffect(() => {
    const interval = setInterval(() => {
      const now = Date.now();
      setNotifications(prev => prev.filter(n => n.expiry > now));
    }, 1000); // 每秒檢查一次

    return () => clearInterval(interval);
  }, []);

  // 載入常用表情符號
  useEffect(() => {
    const saved = localStorage.getItem('recentEmojis');
    if (saved) {
      setRecentEmojis(JSON.parse(saved));
    }
  }, []);

  // 獲取所有用戶列表
  const fetchAllUsers = async () => {
    try {
      setLoadingUsers(true);
      const users = await userService.getAllUsers();
      setAllUsers(users || []);
    } catch (error) {
      console.error('獲取用戶列表錯誤:', error);
      // 如果是認證錯誤，顯示提示並可能需要重新登入
      if (error instanceof Error && error.message.includes('登入')) {
        setError(error.message);
        // 可以考慮在這裡重定向到登入頁面
        setTimeout(() => {
          window.location.href = '/login';
        }, 2000);
      }
    } finally {
      setLoadingUsers(false);
    }
  };

  // 載入用戶列表
  useEffect(() => {
    if (showCreateGroupModal && allUsers.length === 0) {
      fetchAllUsers();
    }
  }, [showCreateGroupModal]);

  // 儲存常用表情符號
  const saveRecentEmoji = (emoji: string) => {
    setRecentEmojis(prev => {
      const filtered = prev.filter(e => e !== emoji);
      const updated = [emoji, ...filtered].slice(0, 20); // 保留最近20個
      localStorage.setItem('recentEmojis', JSON.stringify(updated));
      return updated;
    });
  };

  // 搜尋表情符號
  const searchEmojis = useMemo(() => {
    if (!emojiSearchQuery.trim()) return [];
    
    const query = emojiSearchQuery.toLowerCase();
    const results: string[] = [];
    
    // 搜尋所有分類的表情符號
    emojiCategories.forEach(category => {
      category.emojis.forEach(emoji => {
        const keywords = emojiKeywords[emoji] || [];
        if (keywords.some(keyword => keyword.toLowerCase().includes(query))) {
          results.push(emoji);
        }
      });
    });
    
    return results.slice(0, 50); // 限制搜尋結果數量
  }, [emojiSearchQuery]);

  // 取得當前分類的表情符號
  const getCurrentCategoryEmojis = () => {
    if (emojiSearchQuery.trim()) {
      return searchEmojis;
    }
    
    if (activeEmojiCategory === 'recent') {
      return recentEmojis;
    }
    
    const category = emojiCategories.find(cat => cat.id === activeEmojiCategory);
    return category?.emojis || [];
  };

  // 應用膚色修飾符
  const applySkintone = (emoji: string, skinTone: string) => {
    if (!skinTone || !skinToneEmojis.includes(emoji)) {
      return emoji;
    }
    return emoji + skinTone;
  };
  
  // 初始化和資料載入
  useEffect(() => {
    initializeChat();
    return () => {
      // 清理 Socket 連接
      socketService.removeAllListeners();
      socketService.disconnect();
    };
  }, []);

  // 初始化檢查認證狀態
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const tokenStatus = authService.getTokenStatus();
        console.log('🔍 Token狀態檢查:', tokenStatus);
        
        if (!tokenStatus.hasToken) {
          console.warn('⚠️ 沒有找到認證token，重定向到登入頁面');
          window.location.href = '/login';
          return;
        }
        
        // 嘗試驗證token是否有效
        const user = await authService.getCurrentUser();
        if (!user) {
          console.warn('⚠️ Token無效，重定向到登入頁面');
          window.location.href = '/login';
          return;
        }
        
        console.log('✅ 認證檢查通過，當前用戶:', user.username);
        setCurrentUser(user);
      } catch (error) {
        console.error('❌ 認證檢查失敗:', error);
        window.location.href = '/login';
      }
    };
    
    checkAuth();
  }, []);

  // 當選擇的對話改變時載入訊息
  useEffect(() => {
    if (selectedContact && currentUser) {
      loadMessages(selectedContact);
      // 切換對話時，如果正在查看群組資訊，則退出該視圖
      setIsViewingGroupInfo(false);
      // 切換對話時立即滾動到底部
      forceScrollToBottom();
    }
  }, [selectedContact, currentUser]);

  // 訊息搜尋邏輯
  useEffect(() => {
    if (messageSearchQuery.trim() === '') {
      setMessageSearchResults([]);
      return;
    }

    const results = messages.filter(msg =>
      msg.content.toLowerCase().includes(messageSearchQuery.toLowerCase())
    );
    setMessageSearchResults(results);
  }, [messageSearchQuery, messages]);

  // 自動滾動到最新訊息
  useEffect(() => {
    // 如果是初次載入訊息（切換對話後），使用立即滾動
    // 否則使用平滑滾動
    const isInitialLoad = messages.length > 0 && !messages.some(msg => (msg as any).pending);
    if (isInitialLoad) {
      forceScrollToBottom();
    } else {
      scrollToBottom();
    }
  }, [messages]);

  // 專門管理加入房間的邏輯
  useEffect(() => {
    // 當三個條件都滿足時，執行加入房間的副作用
    // 1. Socket 已連接
    // 2. 使用者資料已載入
    // 3. 已選擇一個聊天室
    if (socketConnected && currentUser && selectedContact) {
      console.log(`[✅ Room Manager] 所有條件滿足，準備加入房間: ${selectedContact}`);
      socketService.joinRoom(selectedContact);
    }
  }, [socketConnected, currentUser, selectedContact]);

  useEffect(() => {
    if (showMsgSearch) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'auto';
    }

    return () => {
      document.body.style.overflow = 'auto';
    };
  }, [showMsgSearch]);

  // 更新待處理訊息為真實訊息 (用 useCallback 包裝)
  const patchPendingMessage = useCallback((real: ChatMessage | SocketMessage) => {
    setMessages(prev => {
      const idx = prev.findIndex(
        m => m.pending && (
          (real as any).tempId
            ? m.tempId === (real as any).tempId          // 優先用 tempId
            : (m.conversationId === real.conversationId  // fallback
               && m.senderId === getUserId(currentUser))
        )
      );
      if (idx === -1) {
        // 如果找不到匹配的 pending message，可能是從未在 UI 中顯示過的訊息
        // (例如，在另一個客戶端發送的)，所以我們需要將其添加到列表中。
        // 但要先確認它是否已經因為其他原因存在了。
        if (!prev.some(m => m._id === (real as ChatMessage)._id)) {
          // 只在當前聊天室才加入
          if(real.conversationId === selectedContact) {
            return [...prev, { ...real, pending: false, error: false } as ChatMessage];
          }
        }
        return prev; // 找不到或已存在，就保持原狀
      }
      
      const next = [...prev];
      // 確保用真實訊息的所有欄位來替換，並明確設定 pending 和 error 狀態
      next[idx] = { ...(real as ChatMessage), pending: false, error: false };
      return next;
    });
  }, [currentUser, selectedContact]);

  /**
   * 根據新訊息更新對話列表 (conversations state)。
   * 會更新指定對話的最後一則訊息，並將其置頂。
   * (用 useCallback 包裝)
   * @param newMessage 從 WebSocket 收到的新訊息物件
   */
  const updateConversationsWithNewMessage = useCallback((newMessage: ChatMessage) => {
    setConversations(prevConvos => {
      // 1. 找到需要更新的對話
      const convoIndex = prevConvos.findIndex(c => c._id === newMessage.conversationId);
      
      // 如果找不到對話 (可能是全新的對話)，直接返回舊狀態。
      // 更完整的作法是去重新觸發 loadConversations()。
      if (convoIndex === -1) {
        console.warn(`Conversation with id ${newMessage.conversationId} not found.`);
        // 考慮在這裡呼叫 loadConversations() 來刷新整個列表
        return prevConvos;
      }

      // 2. 建立一個更新後的對話物件
      const updatedConvo = {
        ...prevConvos[convoIndex],
        lastMessage: { // 更新 lastMessage 欄位
          content: newMessage.content,
          timestamp: newMessage.timestamp,
          // 同時提供 sender (ID) 和 senderName (名稱) 以符合 Conversation 型別
          sender: newMessage.senderId,
          senderName: newMessage.senderName,
        },
      } as Conversation; // 加上型別斷言，解決錯誤

      // 3. 從舊列表中移除該對話
      const otherConvos = prevConvos.filter(c => c._id !== newMessage.conversationId);

      // 4. 將更新後的對話加到陣列最前面，並返回新的 state
      return [updatedConvo, ...otherConvos];
    });
  }, []); // 空依賴項陣列，因為它不依賴任何外部變數

  // 將 Socket 事件處理與業務邏輯分離
  
  // 1. 一個穩定的 effect 用於監聽 socket 事件，只負責接收訊息並寫入 state
  useEffect(() => {
    if (!socketConnected) return;

    console.log('[Socket Listener] Setting up onNewMessage listener.');
  
    const handleNewMessage = (msg: SocketMessage) => {
      console.log('[Socket Listener] Received new message via broadcast:', msg);
      setLastMessage(msg);
    };
  
    socketService.onNewMessage(handleNewMessage);
  
    return () => {
      console.log('[Socket Listener] Cleaning up onNewMessage listener.');
      socketService.off('newMessage', handleNewMessage);
    };
  }, [socketConnected]);
  
  useEffect(() => {
    if (!socketConnected) return;
  
    const handleMessageSent = (data: { success:boolean; message:SocketMessage }) => {
      if (data.success) {
        patchPendingMessage(data.message as ChatMessage);
      }
    };
  
    socketService.onMessageSent(handleMessageSent);
    return () => socketService.off('messageSent', handleMessageSent);
  }, [socketConnected, patchPendingMessage]);
  
  // 2. 另一個 effect 監聽新訊息的到來，並執行所有相關的業務邏輯
  useEffect(() => {
    if (!lastMessage || !currentUser) return;
  
    const realMessage = lastMessage as ChatMessage;
  
    // 更新對話列表的預覽
    updateConversationsWithNewMessage(realMessage);
  
    // 如果訊息不屬於當前對話，則顯示通知
    if (realMessage.conversationId !== selectedContact) {
      const conversation = conversations.find(c => c._id === realMessage.conversationId);
      if (conversation) {
        const newNotification: Notification = {
          id: realMessage._id,
          name: getConversationDisplayName(conversation, currentUser),
          content: realMessage.content,
          timestamp: new Date(realMessage.timestamp).toLocaleTimeString('zh-TW', {
            hour: '2-digit',
            minute: '2-digit'
          }),
          avatar: conversation.type === 'one-on-one' 
            ? (conversation.participants?.find(p => getUserId(p) !== getUserId(currentUser))?.profilePicture || null)
            : (conversation.group_picture || null),
          conversationId: realMessage.conversationId,
          expiry: Date.now() + 5000,
          type: conversation.type as 'one-on-one' | 'group',
        };
  
        const MAX_NOTIFICATIONS = 3;
  
        setNotifications(prev => {
          const updatedNotifications = [...prev, newNotification];
          if (updatedNotifications.length > MAX_NOTIFICATIONS) {
            updatedNotifications.shift();
          }
          return updatedNotifications;
        });
      }
      setLastMessage(null); // 清空訊息，準備接收下一則
      return; // 處理完通知後結束
    }
  
    // 如果訊息屬於當前對話
    if ((realMessage as any).tempId && realMessage.senderId === getUserId(currentUser)) {
      patchPendingMessage(realMessage as any);
    } else {
      addMessageToList(realMessage as any);
    }

    setLastMessage(null); // 清空訊息，準備接收下一則
  }, [lastMessage, currentUser, selectedContact, conversations, patchPendingMessage, updateConversationsWithNewMessage, addMessageToList]);

  // 初始化聊天功能
  const initializeChat = async () => {
    try {
      setLoading(true);
      
      // 檢查用戶是否已登入
      const user = await authService.getCurrentUser();
      if (!user) {
        // 如果用戶在登入頁面，則導向聊天頁面
        // 注意：這裡的 window.location 會使用瀏覽器原生的 history API
        // 如果是在Tauri環境下，可能需要考慮使用Tauri的窗口管理API
        if (window.location.pathname !== '/chat') {
          window.location.href = '/chat';
        }
        return;
      }
      setCurrentUser(user);

      // 並行載入對話列表與所有用戶
      await Promise.all([
        loadConversations(),
        fetchAllUsers()
      ]);
      
      // 初始化 Socket 連接
      await initializeSocket();
      
    } catch (err) {
      console.error('初始化聊天失敗:', err);
      setError('載入聊天資料失敗，請重新整理頁面');
    } finally {
      setLoading(false);
    }
  };

  // 載入對話列表
  const loadConversations = async () => {
    try {
      console.log('正在載入對話列表...');
      const conversationList = await chatService.getConversations();
      console.log('載入的對話列表:', conversationList);
      
      // 確保 conversationList 是陣列，如果不是則設為空陣列
      const safeConversationList = Array.isArray(conversationList) ? conversationList : [];
      setConversations(safeConversationList);
      
      // 如果有對話，選擇第一個
      if (safeConversationList.length > 0 && !selectedContact) {
        console.log('自動選擇第一個對話:', safeConversationList[0]._id);
        setSelectedContact(safeConversationList[0]._id);
      } else if (safeConversationList.length === 0) {
        console.log('目前沒有任何對話');
        // 清除任何之前的錯誤狀態
        setError('');
      }
    } catch (err) {
      console.error('載入對話列表失敗:', err);
      // 設為空陣列，避免後續處理出錯
      setConversations([]);
      setError('載入對話列表失敗');
    }
  };

  // 載入特定對話的訊息
  const loadMessages = async (conversationId: string) => {
    try {
      console.log('正在載入對話訊息:', conversationId);
      setError(''); // 清除之前的錯誤狀態
      const messageList = await chatService.getMessages(conversationId);
      console.log('載入的訊息列表:', messageList);
      
      // 確保 messageList 是陣列，如果不是則設為空陣列
      const safeMessageList = Array.isArray(messageList) ? messageList : [];
      setMessages(safeMessageList);
      
      // 載入訊息後強制滾動到底部
      setTimeout(() => {
        forceScrollToBottom();
      }, 150);
      
      if (safeMessageList.length === 0) {
        console.log('此對話暫無訊息');
      }
    } catch (err) {
      console.error('載入訊息失敗:', err);
      setMessages([]); // 設為空陣列，避免後續處理出錯
      setError('載入訊息失敗');
    }
  };

  // 初始化 Socket 連接
  const initializeSocket = async () => {
    try {
      // 獲取 WebSocket 票證
      const wsTicketResponse = await authService.getWebSocketTicket();
      const wsTicket = wsTicketResponse.data?.ticket;
      
      if (!wsTicket) {
        throw new Error('無法獲取 WebSocket 票證');
      }
      
      // 使用票證連接 Socket
      await socketService.connect(wsTicket);
      
      // 監聽連接成功事件
      socketService.onConnect(() => {
        console.log('Socket in page is connected.');
        setSocketConnected(true);
      });
      
      // 監聽斷線事件
      socketService.onDisconnect((reason) => {
        console.warn('[page] socket disconnected:', reason);
        setSocketConnected(false);
      });
      

      
    } catch (err) {
      console.error('Socket 連接失敗:', err);
      setError('即時聊天功能無法使用');
    }
  };

  // 滾動到底部
  const scrollToBottom = (immediate: boolean = false) => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ 
        behavior: immediate ? 'auto' : 'smooth' 
      });
    }
  };

  // 強制滾動到底部（立即滾動，用於切換對話時）
  const forceScrollToBottom = () => {
    // 使用 setTimeout 確保 DOM 已更新
    setTimeout(() => {
      if (messagesEndRef.current) {
        messagesEndRef.current.scrollIntoView({ behavior: 'auto' });
      }
    }, 100);
  };

  // 轉換對話資料為顯示格式
  const getDisplayContacts = (): DisplayContact[] => {
    // 確保 conversations 是陣列，避免 .map() 錯誤
    if (!Array.isArray(conversations) || !currentUser) {
      return [];
    }
    
    return conversations.map(conv => {
      // 使用工具函數動態計算顯示名稱
      const displayName = getConversationDisplayName(conv, currentUser);
      
      let displayAvatar: string | undefined | null;

      // 檢查是否為私人聊天（一對一或私訊）
      const isPrivateChat = (conv.type === 'one-on-one' || conv.type === 'private') && 
                           conv.participants && 
                           Array.isArray(conv.participants);

      if (isPrivateChat) {
        const otherParticipant = conv.participants.find(p => getUserId(p) !== getUserId(currentUser));
        if (otherParticipant) {
          displayAvatar = otherParticipant.profilePicture;
        } else {
          displayAvatar = null;
        }
      } else {
        displayAvatar = conv.group_picture;
      }
      
      // 處理最後訊息的顯示格式
      let displayLastMessage = '暫無訊息';
      let lastMessageSender = '';
      
      if (conv.lastMessage?.content) {
        const messageContent = conv.lastMessage.content;
        const senderName = conv.lastMessage.senderName;
        
        // 對於群組聊天，顯示發送者名稱
        if (conv.type === 'group' && senderName) {
          // 如果是當前用戶發送的訊息，顯示"你："
          if (senderName === currentUser.username) {
            displayLastMessage = `你：${messageContent}`;
          } else {
            displayLastMessage = `${senderName}：${messageContent}`;
          }
          lastMessageSender = senderName;
        } else {
          // 私訊或沒有發送者資訊的情況，直接顯示訊息內容
          displayLastMessage = messageContent;
          lastMessageSender = senderName || '';
        }
        
        // 限制訊息預覽長度
        if (displayLastMessage.length > 30) {
          displayLastMessage = displayLastMessage.substring(0, 30) + '...';
        }
      }
      
      // 安全地處理時間戳
      let formattedTimestamp = '';
      if (conv.lastMessage?.timestamp) {
        const date = new Date(conv.lastMessage.timestamp);
        if (!isNaN(date.getTime())) {
          const now = new Date();
          const diffInHours = Math.abs(now.getTime() - date.getTime()) / (1000 * 60 * 60);
          
          if (diffInHours < 24) {
            // 24小時內顯示時間
            formattedTimestamp = date.toLocaleTimeString('zh-TW', { 
              hour: '2-digit', 
              minute: '2-digit' 
            });
          } else if (diffInHours < 24 * 7) {
            // 一週內顯示星期
            formattedTimestamp = date.toLocaleDateString('zh-TW', { 
              weekday: 'short' 
            });
          } else {
            // 超過一週顯示日期
            formattedTimestamp = date.toLocaleDateString('zh-TW', { 
              month: 'short', 
              day: 'numeric' 
            });
          }
        }
      }
      
      return {
        id: conv._id || '',
        name: displayName,
        avatar: displayAvatar,
        lastMessage: displayLastMessage,
        lastMessageSender: lastMessageSender,
        timestamp: formattedTimestamp,
        isOnline: true, // 暫時設為 true，後續可以加入在線狀態 API
        type: conv.type as 'one-on-one' | 'group',
        participants: conv.participants || [],
      };
    });
  };

  // 過濾後的聯絡人列表
  const filteredContacts = useMemo(() => {
    if (!searchQuery.trim()) {
      return getDisplayContacts();
    }
    return getDisplayContacts().filter(contact => 
      contact.name.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [getDisplayContacts(), searchQuery]);
  const displayMessages = useMemo(() => {
    if (!Array.isArray(messages) || !currentUser) {
      return [];
    }

    const messageElements: (ChatMessage & { type: 'message' | 'divider'; date?: string; isOwn?: boolean; showSenderInfo?: boolean })[] = [];
    let lastDate: string | null = null;

    messages.forEach((msg, index) => {
      // 安全地處理時間戳，避免 Invalid Date 錯誤
      let messageDate: string | null = null;
      if (msg.timestamp) {
        const date = new Date(msg.timestamp);
        if (!isNaN(date.getTime())) {
          messageDate = date.toDateString();
        }
      }

      if (messageDate && messageDate !== lastDate) {
        const date = new Date(msg.timestamp!);
        messageElements.push({
          _id: `divider_${messageDate}`,
          type: 'divider',
          date: date.toLocaleDateString('zh-TW', { year: 'numeric', month: 'long', day: 'numeric' }),
          content: '',
          conversationId: '',
          senderId: '',
          senderName: '',
          senderProfilePicture: '',
          timestamp: msg.timestamp,
        });
        lastDate = messageDate;
      }

      const isOwn = msg.senderId === getUserId(currentUser);
      
      let showSenderInfo = false;
      const SENDER_INFO_TIMEOUT = 5 * 60 * 1000; // 5 minutes
      if (!isOwn) {
        const prevMsg = messages[index - 1];
        if (!prevMsg) {
          showSenderInfo = true;
        } else {
          const timeDiff = new Date(msg.timestamp).getTime() - new Date(prevMsg.timestamp).getTime();
          if (prevMsg.senderId !== msg.senderId || timeDiff > SENDER_INFO_TIMEOUT) {
            showSenderInfo = true;
          }
        }
      }

      messageElements.push({
        ...msg,
        type: 'message',
        isOwn: isOwn,
        showSenderInfo: showSenderInfo,
      });
    });

    return messageElements.map(item => {
      if (item.type === 'divider') {
        return {
          id: item._id,
          type: 'divider',
          date: item.date
        };
      }
      
      // 安全地處理訊息時間戳
      let formattedTimestamp = '';
      if (item.timestamp) {
        const date = new Date(item.timestamp);
        if (!isNaN(date.getTime())) {
          formattedTimestamp = date.toLocaleTimeString('zh-TW', { 
            hour: '2-digit', 
            minute: '2-digit' 
          });
        }
      }
      
      return {
        id: item._id,
        type: 'message',
        sender: item.senderName || '未知用戶',
        content: item.content || '',
        timestamp: formattedTimestamp,
        isOwn: item.isOwn,
        original: item, // 保留原始訊息物件
        showSenderInfo: item.showSenderInfo,
      };
    });
  }, [messages, currentUser]);

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedContact || !currentUser) return;

    // 1. 建立一個用於立即顯示在 UI 上的臨時訊息物件
    const tempId = nanoid();
    const optimisticMessage: ChatMessage = {
      _id: tempId, // 使用臨時 ID 作為 key
      content: newMessage.trim(),
      conversationId: selectedContact,
      senderId: getUserId(currentUser!),
      senderName: currentUser!.username,
      senderProfilePicture: currentUser!.profilePicture,
      timestamp: new Date().toISOString(), // 顯示一個臨時的時間戳
      pending: true, // 標記為待處理狀態
      tempId: tempId, // 包含臨時 ID 以便可靠地替換
    };

    console.log('[SEND] Adding optimistic message to UI:', optimisticMessage);

    // 2. 建立一個只包含後端所需欄位的訊息物件
    const messageToSend: SocketMessage = {
        content: newMessage.trim(),
        conversationId: selectedContact,
        senderId: getUserId(currentUser!),
        senderName: currentUser!.username,
        senderProfilePicture: currentUser!.profilePicture,
        tempId: tempId, // 將 tempId 一起發送到後端
    };

    // 3. 更新 UI
    setMessages(prev => [...prev, optimisticMessage]);
    // 立即更新對話列表的預覽訊息
    updateConversationsWithNewMessage(optimisticMessage);
    setNewMessage('');
    setMessageHeight(40); // 重置高度
    scrollToBottom();

    // 4. 透過 socket 發送精簡後的訊息
    socketService.sendMessage(messageToSend, (resp) => {
      console.log('Received ACK from server:', resp);
      if (resp?.success && resp.message) {
        // 使用從伺服器收到的確認訊息來更新 UI
        patchPendingMessage(resp.message as ChatMessage);
      } else {
        console.error('❌ [Socket ACK] Message sending failed.', resp);
        // 如果發送失敗，直接把 pending 關掉並標紅
        setMessages(prev => prev.map(m =>
          m.tempId === tempId ? { ...m, pending:false, error:true } : m
        ));
      }
    });
  };

  // 處理 Emoji 選擇
  const handleEmojiSelect = (emoji: string, skinTone?: string) => {
    const finalEmoji = skinTone ? applySkintone(emoji, skinTone) : emoji;
    setNewMessage(prev => prev + finalEmoji);
    saveRecentEmoji(finalEmoji);
    setShowSkinTonePicker(null); // 關閉膚色選擇器
    // 移除自動關閉邏輯，讓用戶可以連續選擇多個表情
    if (textareaRef.current) {
      textareaRef.current.focus();
    }
  };

  // 處理膚色選擇
  const handleSkinToneSelect = (emoji: string, skinTone: string) => {
    handleEmojiSelect(emoji, skinTone);
  };

  // 建立群組相關函數
  const handleUserSelect = (userId: string) => {
    if (!userId) return; // 沒有 ID 就忽略
    
    setSelectedUsers(prev => 
      prev.includes(userId)
        ? prev.filter(id => id !== userId) // 取消選取
        : [...prev, userId] // 加入選取
    );
  };

  // 開始與用戶私訊
  const handleStartPrivateChat = async (userId: string) => {
    if (!userId || !currentUser) return;
    
    try {
      setIsLoading(true);
      
      // 檢查是否已經有與該用戶的對話
      const existingConversation = conversations.find(conv => 
        conv.type === 'one-on-one' && 
        conv.participants?.some(p => getUserId(p) === userId)
      );
      
      if (existingConversation) {
        // 如果已有對話，直接選擇該對話
        setSelectedContact(existingConversation._id);
        setShowPrivateChatModal(false);
        return;
      }
      
      // 建立新的一對一對話
      const newConversation = await chatService.createRoom([userId]);
      
      // 重新載入對話列表以確保顯示正確的名稱
      await loadConversations();
      
      // 選擇新建立的對話
      setSelectedContact(newConversation._id);
      
      // 關閉私訊彈窗
      setShowPrivateChatModal(false);
      
    } catch (error) {
      console.error('開始私訊失敗:', error);
      setError(error instanceof Error ? error.message : '開始私訊失敗');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateGroup = async () => {
    if (!groupName.trim() || selectedUsers.length === 0) return;
    
    try {
      setIsLoading(true);
      
      // 建立群組對話
      const newConversation = await chatService.createRoom(selectedUsers, groupName);
      
      // 更新對話列表
      setConversations(prev => [newConversation, ...prev]);
      
      // 選擇新建立的對話
      setSelectedContact(newConversation._id);
      
      // 關閉彈窗並重置表單
      setShowCreateGroupModal(false);
      setGroupName('');
      setSelectedUsers([]);
      setUserSearchQuery('');
      
    } catch (error) {
      console.error('建立群組失敗:', error);
      setError(error instanceof Error ? error.message : '建立群組失敗');
    } finally {
      setIsLoading(false);
    }
  };

  const resetCreateGroupForm = () => {
    setGroupName('');
    setSelectedUsers([]);
    setUserSearchQuery('');
  };

  const resetPrivateChatForm = () => {
    setUserSearchQuery('');
  };

  // 過濾用戶列表
  const filteredUsers = useMemo(() => {
    if (!userSearchQuery.trim()) return allUsers;
    
    const query = userSearchQuery.toLowerCase();
    return allUsers.filter(user => 
      user.username.toLowerCase().includes(query) ||
      user.name?.toLowerCase().includes(query) ||
      user.email.toLowerCase().includes(query)
    );
  }, [allUsers, userSearchQuery]);

  // 自動調整 textarea 高度
  const handleTextareaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setNewMessage(e.target.value);
    
    // 自動調整高度
    const textarea = e.target;
    textarea.style.height = 'auto';
    const newHeight = Math.min(Math.max(textarea.scrollHeight, 40), 120); // 最小40px，最大120px
    textarea.style.height = `${newHeight}px`;
    setMessageHeight(newHeight);
  };

  // 處理鍵盤事件
  const handleSearchResultClick = (messageId: string) => {
    const messageElement = messageRefs.current.get(messageId);
    if (messageElement) {
      messageElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setHighlightedMessageId(messageId);
      setTimeout(() => {
        setHighlightedMessageId(null);
      }, 2000); // 2秒後移除高亮
    }
    setShowMsgSearch(false); // 關閉搜尋
    setMessageSearchQuery('');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage(e as any);
    }
  };

  // 點擊外部關閉 Emoji 選擇器
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (emojiPickerRef.current && !emojiPickerRef.current.contains(event.target as Node)) {
        setShowEmojiPicker(false);
      }
    };

    if (showEmojiPicker) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showEmojiPicker]);

  // 點擊外部關閉成員資訊彈窗
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      // 檢查點擊是否在成員資訊彈窗外部
      const memberInfoElements = document.querySelectorAll('[data-member-info]');
      let clickedOutside = true;
      
      memberInfoElements.forEach(element => {
        if (element.contains(event.target as Node)) {
          clickedOutside = false;
        }
      });
      
      if (clickedOutside) {
        setShowMemberInfo(null);
      }
    };

    if (showMemberInfo) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showMemberInfo]);

  const selectedContactData = getDisplayContacts().find(c => c.id === selectedContact);

  return (
    <SidebarDemo 
      currentView={currentView}
      setCurrentView={setCurrentView}
      zoomLevel={zoomLevel}
      setZoomLevel={setZoomLevel}
      currentUser={currentUser}
    >
    <div className="flex h-full">
        <ChatSidebar
          currentUser={currentUser}
          socketConnected={socketConnected}
          conversations={conversations}
          getDisplayContacts={getDisplayContacts}
          filteredContacts={filteredContacts}
          selectedContact={selectedContact}
          setSelectedContact={setSelectedContact}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          showSearchInput={showSearchInput}
          setShowSearchInput={setShowSearchInput}
          setShowCreateGroupModal={setShowCreateGroupModal}
          resetCreateGroupForm={resetCreateGroupForm}
          setShowPrivateChatModal={setShowPrivateChatModal}
          resetPrivateChatForm={resetPrivateChatForm}
          fetchAllUsers={fetchAllUsers}
          allUsers={allUsers}
        />
        <ChatArea
          currentUser={currentUser}
          selectedContact={selectedContact}
          conversations={conversations}
          messages={messages}
          displayMessages={displayMessages}
          notifications={notifications}
          setNotifications={setNotifications}
          setSelectedContact={setSelectedContact}
          handleSendMessage={handleSendMessage}
          newMessage={newMessage}
          setNewMessage={setNewMessage}
          messageHeight={messageHeight}
          setMessageHeight={setMessageHeight}
          textareaRef={textareaRef}
          handleTextareaChange={handleTextareaChange}
          handleKeyDown={handleKeyDown}
          messagesEndRef={messagesEndRef}
          allUsers={allUsers}
          handleStartPrivateChat={handleStartPrivateChat}
        />
            </div>
      
      {showCreateGroupModal && (
        <CreateGroupModal
          setShowCreateGroupModal={setShowCreateGroupModal}
          resetCreateGroupForm={resetCreateGroupForm}
          groupName={groupName}
          setGroupName={setGroupName}
          userSearchQuery={userSearchQuery}
          setUserSearchQuery={setUserSearchQuery}
          selectedUsers={selectedUsers}
          allUsers={allUsers}
          loadingUsers={loadingUsers}
          filteredUsers={filteredUsers}
          currentUser={currentUser}
          handleUserSelect={handleUserSelect}
          handleCreateGroup={handleCreateGroup}
          isLoading={isLoading}
        />
      )}

      {showPrivateChatModal && (
        <PrivateChatModal
          setShowPrivateChatModal={setShowPrivateChatModal}
          resetPrivateChatForm={resetPrivateChatForm}
          userSearchQuery={userSearchQuery}
          setUserSearchQuery={setUserSearchQuery}
          loadingUsers={loadingUsers}
          filteredUsers={filteredUsers}
          currentUser={currentUser}
          handleStartPrivateChat={handleStartPrivateChat}
        />
      )}
    </SidebarDemo>
  );
}