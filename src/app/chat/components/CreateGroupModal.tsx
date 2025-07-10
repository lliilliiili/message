import React, { useMemo } from 'react';
import { XMarkIcon, MagnifyingGlassIcon } from '@heroicons/react/24/outline';
import { User } from '@/lib/api';
import { getUserId } from '../../../utils/getUserId';

interface CreateGroupModalProps {
  setShowCreateGroupModal: (show: boolean) => void;
  resetCreateGroupForm: () => void;
  groupName: string;
  setGroupName: (name: string) => void;
  userSearchQuery: string;
  setUserSearchQuery: (query: string) => void;
  selectedUsers: string[];
  allUsers: User[];
  loadingUsers: boolean;
  currentUser: User | null;
  handleUserSelect: (userId: string) => void;
  handleCreateGroup: () => void;
  isLoading: boolean;
}

export const CreateGroupModal: React.FC<CreateGroupModalProps> = ({
  setShowCreateGroupModal,
  resetCreateGroupForm,
  groupName,
  setGroupName,
  userSearchQuery,
  setUserSearchQuery,
  selectedUsers,
  allUsers,
  loadingUsers,
  currentUser,
  handleUserSelect,
  handleCreateGroup,
  isLoading,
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
          <h3 className="text-lg font-semibold text-gray-900">建立群組</h3>
          <button
            onClick={() => {
              setShowCreateGroupModal(false);
              resetCreateGroupForm();
            }}
            className="p-1 text-gray-400 hover:text-gray-600 rounded-lg transition-colors"
          >
            <XMarkIcon className="w-6 h-6" />
          </button>
        </div>
        
        {/* 彈窗內容 */}
        <div className="flex-1 overflow-hidden flex flex-col">
          {/* 群組名稱輸入 */}
          <div className="p-6 border-b border-gray-200">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              群組名稱
            </label>
            <input
              type="text"
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              placeholder="請輸入群組名稱"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              maxLength={50}
            />
          </div>
          
          {/* 用戶搜尋 */}
          <div className="p-6 border-b border-gray-200">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              新增用戶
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
          
          {/* 已選用戶 */}
          {selectedUsers.length > 0 && (
            <div className="px-6 py-3 border-b border-gray-200">
              <div className="text-sm font-medium text-gray-700 mb-2">
                已選用戶 ({selectedUsers.length})
              </div>
              <div className="flex flex-wrap gap-2">
                {selectedUsers.map(userId => {
                  const user = allUsers.find(u => getUserId(u) === userId);
                  return user ? (
                    <span
                      key={userId}
                      className="inline-flex items-center px-2 py-1 bg-blue-100 text-blue-800 text-sm rounded-full"
                    >
                      {user.username}
                      <button
                        onClick={() => handleUserSelect(userId)}
                        className="ml-1 text-blue-600 hover:text-blue-800"
                      >
                        <XMarkIcon className="w-4 h-4" />
                      </button>
                    </span>
                  ) : null;
                })}
              </div>
            </div>
          )}
          
          {/* 用戶列表 */}
          <div className="flex-1 overflow-y-auto">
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
              <div className="p-3">
                {filteredUsers
                  .filter(user => getUserId(user) !== getUserId(currentUser!)) // 排除當前用戶
                  .map(user => {
                    const uid = getUserId(user);
                    return (
                      <div
                        key={uid}
                        className="flex items-center space-x-3 p-3 rounded-lg transition-colors hover:bg-gray-50"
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
                        <div className="flex items-center space-x-2">
                          {/* 群組選擇框 */}
                          <div 
                            onClick={(e) => {
                              e.stopPropagation();
                              handleUserSelect(uid);
                            }}
                            className="w-5 h-5 border-2 border-gray-300 rounded cursor-pointer flex items-center justify-center hover:border-blue-500 transition-colors"
                          >
                            {selectedUsers.includes(uid) && (
                              <div className="w-3 h-3 bg-blue-500 rounded flex items-center justify-center">
                                <svg className="w-2 h-2 text-white" fill="currentColor" viewBox="0 0 20 20">
                                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                </svg>
                              </div>
                            )}
                          </div>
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
              setShowCreateGroupModal(false);
              resetCreateGroupForm();
            }}
            className="px-4 py-2 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
          >
            取消
          </button>
          <button
            onClick={handleCreateGroup}
            disabled={!groupName.trim() || selectedUsers.length === 0 || isLoading}
            className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
          >
            {isLoading ? '建立中...' : '建立群組'}
          </button>
        </div>
      </div>
    </div>
  );
}; 