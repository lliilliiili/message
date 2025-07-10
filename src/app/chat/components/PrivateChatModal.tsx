import React, { useMemo } from 'react';
import { XMarkIcon, MagnifyingGlassIcon } from '@heroicons/react/24/outline';
import { User } from '@/lib/api';
import { getUserId } from '@/utils/getUserId';

interface PrivateChatModalProps {
  setShowPrivateChatModal: (show: boolean) => void;
  resetPrivateChatForm: () => void;
  userSearchQuery: string;
  setUserSearchQuery: (query: string) => void;
  loadingUsers: boolean;
  allUsers: User[];
  currentUser: User | null;
  handleStartPrivateChat: (userId: string) => void;
}

export const PrivateChatModal: React.FC<PrivateChatModalProps> = ({
  setShowPrivateChatModal,
  resetPrivateChatForm,
  userSearchQuery,
  setUserSearchQuery,
  loadingUsers,
  allUsers,
  currentUser,
  handleStartPrivateChat,
}) => {
  const filteredUsers = useMemo(() => {
    if (!userSearchQuery) {
      return allUsers;
    }
    return allUsers.filter(user =>
      user.username.toLowerCase().includes(userSearchQuery.toLowerCase()) ||
      (user.name && user.name.toLowerCase().includes(userSearchQuery.toLowerCase()))
    );
  }, [allUsers, userSearchQuery]);

  return (
    <div className="fixed inset-0 flex items-center justify-center z-50" style={{backgroundColor: 'rgba(0, 0, 0, 0.1)'}}>
      <div className="bg-white rounded-lg shadow-xl w-full max-w-md mx-4 max-h-[80vh] flex flex-col">
        {/* 彈窗標題 */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">開始私訊</h3>
          <button
            onClick={() => {
              setShowPrivateChatModal(false);
              resetPrivateChatForm();
            }}
            className="p-1 text-gray-400 hover:text-gray-600 rounded-lg transition-colors"
          >
            <XMarkIcon className="w-6 h-6" />
          </button>
        </div>
        
        {/* 彈窗內容 */}
        <div className="flex-1 overflow-hidden flex flex-col">
          {/* 用戶搜尋 */}
          <div className="p-6 border-b border-gray-200">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              選擇用戶
            </label>
            <div className="relative">
              <input
                type="text"
                value={userSearchQuery}
                onChange={(e) => setUserSearchQuery(e.target.value)}
                placeholder="搜尋用戶..."
                className="w-full px-3 py-2 pl-10 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
            </div>
          </div>
          
          {/* 用戶列表 */}
          <div className="flex-1 overflow-hidden">
            {loadingUsers ? (
              <div className="flex items-center justify-center py-8">
                <div className="text-gray-500">載入用戶中...</div>
              </div>
            ) : filteredUsers.length === 0 ? (
              <div className="flex items-center justify-center py-8">
                <div className="text-gray-500">
                  {userSearchQuery ? '找不到相關用戶' : '沒有可用的用戶'}
                </div>
              </div>
            ) : (
              <div className="max-h-80 overflow-y-auto p-3">
                {filteredUsers
                  .filter(user => getUserId(user) !== getUserId(currentUser!)) // 排除當前用戶
                  .map(user => {
                    const uid = getUserId(user);
                    return (
                      <div
                        key={uid}
                        onClick={() => handleStartPrivateChat(uid)}
                        className="flex items-center space-x-3 p-3 rounded-lg transition-colors hover:bg-blue-50 cursor-pointer"
                      >
                        <div className="w-10 h-10 bg-gray-300 rounded-full flex items-center justify-center text-white font-semibold overflow-hidden">
                          {user.profilePicture ? (
                            <img 
                              src={user.profilePicture} 
                              alt={user.username}
                              className="w-full h-full rounded-full object-cover"
                            />
                          ) : (
                            <span>{user.username.charAt(0).toUpperCase()}</span>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="font-medium text-gray-900 truncate">
                            {user.username}
                          </div>
                          {user.name && (
                            <div className="text-sm text-gray-500 truncate">
                              {user.name}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
              </div>
            )}
          </div>
        </div>
        
        {/* 彈窗底部按鈕 */}
        <div className="flex items-center justify-end space-x-3 p-6 border-t border-gray-200">
          <button
            onClick={() => {
              setShowPrivateChatModal(false);
              resetPrivateChatForm();
            }}
            className="px-4 py-2 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
          >
            取消
          </button>
        </div>
      </div>
    </div>
  );
}; 