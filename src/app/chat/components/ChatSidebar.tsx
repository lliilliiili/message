import React, { useRef } from 'react';
import { UserGroupIcon, ChatBubbleLeftIcon, MagnifyingGlassIcon } from '@heroicons/react/24/outline';
import { User, Conversation } from '@/lib/api';
import { getConversationDisplayName } from '../../../utils/getConversationDisplayName';

interface ChatAvatarProps {
  contact: { name?: string, avatar?: string | null, type?: 'one-on-one' | 'group' };
}

// Helper to generate a consistent, light color from a string
const generateColor = (str: string, isGroup: boolean = false) => {
  let hash = 0;
  if (!str || str.length === 0) {
    return isGroup ? `hsl(200, 65%, 88%)` : `hsl(100, 75%, 88%)`;
  }
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
    hash = hash & hash;
  }
  const hue = hash % 360;
  const saturation = isGroup ? '65%' : '75%';
  const lightness = '88%';
  return `hsl(${hue}, ${saturation}, ${lightness})`;
};

export const ChatAvatar: React.FC<ChatAvatarProps> = ({ contact }) => {
  const name = contact.name || '...';
  const isGroup = contact.type === 'group';

  if (contact.avatar) {
    return <img src={contact.avatar} alt={name} className="w-full h-full object-cover rounded-full" />;
  }

  const color = generateColor(name, isGroup);
  const initial = isGroup ? '👥' : name.charAt(0).toUpperCase();

  return (
    <div className="w-full h-full rounded-full flex items-center justify-center font-semibold" style={{ backgroundColor: color }}>
      <span className="text-xl text-gray-800 opacity-70">{initial}</span>
    </div>
  );
};

interface DisplayContact {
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

interface ChatSidebarProps {
  currentUser: User | null;
  socketConnected: boolean;
  conversations: Conversation[];
  getDisplayContacts: () => DisplayContact[];
  filteredContacts: DisplayContact[];
  selectedContact: string;
  setSelectedContact: (id: string) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  showSearchInput: boolean;
  setShowSearchInput: (show: boolean) => void;
  setShowCreateGroupModal: (show: boolean) => void;
  resetCreateGroupForm: () => void;
  setShowPrivateChatModal: (show: boolean) => void;
  resetPrivateChatForm: () => void;
  fetchAllUsers: () => void;
  allUsers: User[];
}

export const ChatSidebar: React.FC<ChatSidebarProps> = ({
  currentUser,
  socketConnected,
  filteredContacts,
  selectedContact,
  setSelectedContact,
  searchQuery,
  setSearchQuery,
  showSearchInput,
  setShowSearchInput,
  setShowCreateGroupModal,
  resetCreateGroupForm,
  setShowPrivateChatModal,
  resetPrivateChatForm,
  fetchAllUsers,
  allUsers
}) => {
  const searchInputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="w-80 bg-[var(--color-surface)] border-r border-[var(--color-border-hover)] flex flex-col">
      {/* 用戶資料 */}
      <div className="p-4 border-b border-[var(--color-border-hover)] bg-[var(--color-bg-main)]">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 rounded-full flex items-center justify-center text-white font-semibold text-lg overflow-hidden">
            <ChatAvatar contact={{ name: currentUser?.username, avatar: currentUser?.profilePicture }} />
          </div>
          <div>
            <h3 className="font-semibold text-gray-900">{currentUser?.username || '訪客'}</h3>
            <p className="text-sm text-green-600 flex items-center">
              <span className="w-2 h-2 bg-green-500 rounded-full mr-2"></span>
              {socketConnected ? '在線' : '離線'}
            </p>
          </div>
        </div>
      </div>

      {/* 聊天室標題 */}
      <div className="p-4 border-b border-[var(--color-border-hover)] bg-[var(--color-bg-main)]">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900">聊天室</h2>
          <div className="flex items-center space-x-2">
            {/* 建立群組按鈕 */}
            <button
              onClick={() => {
                setShowCreateGroupModal(true);
                resetCreateGroupForm();
              }}
              className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
              title="建立群組"
            >
              <UserGroupIcon className="w-5 h-5" />
            </button>
            {/* 私訊按鈕 */}
            <button
              onClick={() => {
                setShowPrivateChatModal(true);
                resetPrivateChatForm();
                if (allUsers.length === 0) {
                  fetchAllUsers();
                }
              }}
              className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
              title="開始私訊"
            >
              <ChatBubbleLeftIcon className="w-5 h-5" />
            </button>
            {/* 搜尋按鈕 */}
            <button
              onClick={() => {
                setShowSearchInput(!showSearchInput);
                if (!showSearchInput) {
                  setTimeout(() => {
                    searchInputRef.current?.focus();
                  }, 100);
                } else {
                  setSearchQuery('');
                }
              }}
              className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
              title="搜尋聯絡人"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* 搜尋框 - 條件顯示 */}
      {showSearchInput && (
        <div className="p-4 border-b border-[var(--color-border-hover)] bg-[var(--color-bg-main)]">
          <div className="relative">
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="搜尋聯絡人..."
              className="w-full bg-gray-100 border border-gray-300 rounded-lg py-2 pl-10 pr-4 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
          </div>
        </div>
      )}

      {/* 聯絡人列表 */}
      <div className="flex-1 overflow-y-auto custom-scrollbar bg-[var(--color-surface)]">
        {filteredContacts.length > 0 ? (
          filteredContacts.map((contact) => (
            <div
              key={contact.id}
              className={`p-4 border-b border-[var(--color-border-hover)] cursor-pointer hover:bg-[var(--color-border-hover)] ${
                selectedContact === contact.id ? 'bg-[var(--color-border-hover)] border-l-4 border-l-[var(--color-primary)]' : ''
              }`}
              onClick={() => setSelectedContact(contact.id)}
            >
              <div className="flex items-center space-x-3">
                <div className="relative">
                  <div className="w-12 h-12 rounded-full">
                    <ChatAvatar contact={contact} />
                  </div>
                  {contact.isOnline && (
                    <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-white"></div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-1">
                    <h4 className="font-medium text-[var(--color-text-primary)] truncate">{contact.name}</h4>
                    <div className="flex items-center space-x-2">
                      <span className="text-xs text-[var(--color-text-secondary)] flex-shrink-0">{contact.timestamp}</span>
                      {/* 可以在這裡添加未讀訊息數量指示器 */}
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-[var(--color-text-secondary)] truncate flex-1">{contact.lastMessage}</p>
                    {/* 如果有未讀訊息，可以在這裡顯示未讀數量 */}
                  </div>
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="flex flex-col items-center justify-center h-full p-8 text-center">
            <div className="w-16 h-16 bg-[var(--color-border-hover)] rounded-full flex items-center justify-center text-3xl mb-4">
              💬
            </div>
            <h3 className="text-lg font-medium text-[var(--color-text-primary)] mb-2">
              沒有對話
            </h3>
            <p className="text-sm text-[var(--color-text-secondary)] max-w-xs">
              {searchQuery.trim() ? '沒有找到符合搜尋條件的對話' : '開始與朋友聊天吧！'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}; 