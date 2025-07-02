import { Conversation, User } from '@/lib/api';
import { getUserId } from './getUserId';

// 動態計算對話顯示名稱的工具函數
export function getConversationDisplayName(conversation: Conversation, currentUser: User | null): string {
  // 對於一對一聊天（包括 'one-on-one' 和 'private' 類型），使用對方的用戶名稱
  const isPrivateChat = (conversation.type === 'one-on-one' || conversation.type === 'private') && 
                       conversation.participants && 
                       Array.isArray(conversation.participants) && 
                       conversation.participants.length === 2;

  if (isPrivateChat) {
    const otherParticipant = conversation.participants.find(p => getUserId(p) !== getUserId(currentUser));
    
    if (otherParticipant) {
      const displayName = otherParticipant.username || '未知用戶';
      return displayName;
    } else {
      return '未知用戶';
    }
  } else {
    // 群組聊天使用設定的名稱，如果沒有則使用預設名稱
    const groupName = conversation.name || '未命名群組';
    return groupName;
  }
} 