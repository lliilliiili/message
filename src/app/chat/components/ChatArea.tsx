import React, { useRef, useEffect, useState, useMemo } from 'react';
import { MagnifyingGlassIcon, PhoneIcon, VideoCameraIcon, PaperClipIcon, PaperAirplaneIcon, XMarkIcon, ArrowLeftIcon, ClipboardDocumentIcon, CheckIcon } from '@heroicons/react/24/outline';
import { User, Conversation, ChatMessage } from '@/lib/api';
import { getUserId } from '@/utils/getUserId';
import { getConversationDisplayName } from '@/utils/getConversationDisplayName';
import { ChatAvatar } from './ChatSidebar'; // Re-use ChatAvatar from ChatSidebar
import { AnimatedList } from '@/components/magicui/animated-list';
import clsx from 'clsx';
import { emojiCategories, skinToneEmojis, skinTones, emojiKeywords, EmojiCategory } from '@/lib/emojiData';

// Re-defining some types here, ideally these would be in a shared types file.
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

interface Notification {
    id: string;
    name: string;
    content: string;
    timestamp: string;
    avatar: string | null;
    conversationId: string;
    expiry: number;
    type: 'one-on-one' | 'group';
}

interface DisplayMessage {
    id: string;
    type: 'message' | 'divider';
    date?: string;
    sender?: string;
    content?: string;
    timestamp?: string;
    isOwn?: boolean;
    original?: any;
    showSenderInfo?: boolean;
}

interface ChatAreaProps {
    currentUser: User | null;
    selectedContact: string;
    conversations: Conversation[];
    messages: ChatMessage[];
    displayMessages: any[];
    notifications: Notification[];
    setNotifications: React.Dispatch<React.SetStateAction<Notification[]>>;
    setSelectedContact: React.Dispatch<React.SetStateAction<string>>;
    handleSendMessage: (e: React.FormEvent) => void;
    newMessage: string;
    setNewMessage: React.Dispatch<React.SetStateAction<string>>;
    messageHeight: number;
    setMessageHeight: React.Dispatch<React.SetStateAction<number>>;
    textareaRef: React.Ref<HTMLTextAreaElement>;
    handleTextareaChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => void;
    handleKeyDown: (e: React.KeyboardEvent<HTMLTextAreaElement>) => void;
    messagesEndRef: React.Ref<HTMLDivElement>;
    allUsers: User[];
    handleStartPrivateChat: (userId: string) => Promise<void>;
}

export const ChatArea: React.FC<ChatAreaProps> = ({
    currentUser,
    selectedContact,
    conversations,
    messages,
    displayMessages,
    notifications,
    setNotifications,
    setSelectedContact,
    handleSendMessage,
    newMessage,
    setNewMessage,
    messageHeight,
    setMessageHeight,
    textareaRef,
    handleTextareaChange,
    handleKeyDown,
    messagesEndRef,
    allUsers,
    handleStartPrivateChat,
}) => {
    const [isViewingGroupInfo, setIsViewingGroupInfo] = useState(false);
    const [showMemberInfo, setShowMemberInfo] = useState<string | null>(null);
    const [memberInfoPosition, setMemberInfoPosition] = useState<{ top: number; left: number } | null>(null);
    const [isEmailCopied, setIsEmailCopied] = useState(false);
    const [showMsgSearch, setShowMsgSearch] = useState(false);
    const [messageSearchQuery, setMessageSearchQuery] = useState('');
    const [messageSearchResults, setMessageSearchResults] = useState<ChatMessage[]>([]);
    const [highlightedMessageId, setHighlightedMessageId] = useState<string | null>(null);
    const [showEmojiPicker, setShowEmojiPicker] = useState(false);
    const [activeEmojiCategory, setActiveEmojiCategory] = useState('recent');
    const [emojiSearchQuery, setEmojiSearchQuery] = useState('');
    const [recentEmojis, setRecentEmojis] = useState<string[]>([]);
    const [showSkinTonePicker, setShowSkinTonePicker] = useState<string | null>(null);
    const [selectedSkinTone, setSelectedSkinTone] = useState('');
    
    const msgSearchInputRef = useRef<HTMLInputElement>(null);
    const emojiPickerRef = useRef<HTMLDivElement>(null);
    const messageRefs = useRef(new Map());
    const highlightTimeoutRef = useRef<NodeJS.Timeout | null>(null);

    const selectedContactData = conversations.find(c => c._id === selectedContact) ? 
        // A bit of mapping to fit the DisplayContact shape needed by getConversationDisplayName
        getDisplayContacts(conversations, currentUser).find(c => c.id === selectedContact)
        : null;

    // Helper to generate display contacts within ChatArea
    function getDisplayContacts(conversations: Conversation[], currentUser: User | null): DisplayContact[] {
        if (!Array.isArray(conversations) || !currentUser) {
            return [];
        }
        return conversations.map(conv => ({
            id: conv._id,
            name: getConversationDisplayName(conv, currentUser),
            avatar: conv.type === 'one-on-one' ? conv.participants.find(p => getUserId(p) !== getUserId(currentUser))?.profilePicture : conv.group_picture,
            lastMessage: conv.lastMessage?.content || '',
            timestamp: conv.lastMessage?.timestamp || '',
            isOnline: true,
            type: conv.type as 'one-on-one' | 'group',
            participants: conv.participants || [],
        }));
    }

    // This logic is duplicated from page.tsx and should be handled there.
    // For now, it's here to make the component self-contained.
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


    const handleSearchResultClick = (messageId: string) => {
        if (highlightTimeoutRef.current) {
            clearTimeout(highlightTimeoutRef.current);
        }
        const messageElement = messageRefs.current.get(messageId);
        if (messageElement) {
          messageElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
          setHighlightedMessageId(messageId);
          highlightTimeoutRef.current = setTimeout(() => {
            setHighlightedMessageId(null);
            highlightTimeoutRef.current = null;
          }, 2000); // 2秒後移除高亮
        }
    };

    const handleCloseSearch = () => {
        setShowMsgSearch(false);
        setMessageSearchQuery('');
        setHighlightedMessageId(null);
        if (highlightTimeoutRef.current) {
            clearTimeout(highlightTimeoutRef.current);
            highlightTimeoutRef.current = null;
        }
    }

    const applySkintone = (emoji: string, skinTone: string) => {
        if (!skinTone || !skinToneEmojis.includes(emoji)) {
          return emoji;
        }
        return emoji + skinTone;
      };

      const saveRecentEmoji = (emoji: string) => {
        setRecentEmojis(prev => {
          const filtered = prev.filter(e => e !== emoji);
          const updated = [emoji, ...filtered].slice(0, 20); // 保留最近20個
          localStorage.setItem('recentEmojis', JSON.stringify(updated));
          return updated;
        });
      };
    
      const handleEmojiSelect = (emoji: string, skinTone?: string) => {
        const finalEmoji = skinTone ? applySkintone(emoji, skinTone) : emoji;
        setNewMessage(prev => prev + finalEmoji);
        saveRecentEmoji(finalEmoji);
        setShowSkinTonePicker(null);
        if (typeof textareaRef === 'object' && textareaRef?.current) {
          textareaRef.current.focus();
        }
      };
    
      const handleSkinToneSelect = (emoji: string, skinTone: string) => {
        handleEmojiSelect(emoji, skinTone);
      };

      const searchEmojis = useMemo(() => {
        if (!emojiSearchQuery.trim()) return [];
        const query = emojiSearchQuery.toLowerCase();
        const results: string[] = [];
        emojiCategories.forEach(category => {
          category.emojis.forEach(emoji => {
            const keywords = emojiKeywords[emoji] || [];
            if (keywords.some(keyword => keyword.toLowerCase().includes(query))) {
              results.push(emoji);
            }
          });
        });
        return results.slice(0, 50);
      }, [emojiSearchQuery]);
    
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

    // Effect to close emoji picker on outside click
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (emojiPickerRef.current && !emojiPickerRef.current.contains(event.target as Node)) {
                setShowEmojiPicker(false);
            }
        };
        if (showEmojiPicker) document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [showEmojiPicker]);

    // Effect to close member info on outside click
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            const memberInfoElements = document.querySelectorAll('[data-member-info]');
            let clickedOutside = true;
            memberInfoElements.forEach(element => {
                if (element.contains(event.target as Node)) clickedOutside = false;
            });
            if (clickedOutside) setShowMemberInfo(null);
        };
        if (showMemberInfo) document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [showMemberInfo]);

    if (!selectedContact) {
        return (
            <div className="flex-1 flex flex-col items-center justify-center h-full text-center text-[var(--color-text-secondary)] bg-[var(--color-bg-main)]">
                <div className="w-24 h-24 mb-4 text-gray-300">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1} stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 8.511c.884.284 1.5 1.128 1.5 2.097v4.286c0 1.136-.847 2.1-1.98 2.193l-3.72-3.72a1.5 1.5 0 01-2.122 0l-3.72-3.72a1.5 1.5 0 010-2.122l3.72-3.72a1.5 1.5 0 012.122 0l3.72 3.72zM15.75 11.25l-3.72-3.72a1.5 1.5 0 00-2.122 0l-3.72 3.72a1.5 1.5 0 000 2.122l3.72 3.72a1.5 1.5 0 002.122 0l3.72-3.72zM3.75 8.25a4.5 4.5 0 119 0 4.5 4.5 0 01-9 0z" />
                    </svg>
                </div>
                <h2 className="text-xl font-medium text-[var(--color-text-primary)]">沒有對話</h2>
                <p className="mt-2 text-sm max-w-xs">開始與朋友聊天，或從左側選擇一個現有的對話。</p>
            </div>
        );
    }

    if (isViewingGroupInfo && selectedContactData) {
        return (
            <div className="flex-1 h-full flex flex-col bg-[var(--color-surface)]">
                <div className="p-4 border-b border-[var(--color-border-hover)] flex items-center space-x-4">
                    <button onClick={() => setIsViewingGroupInfo(false)} className="p-2 text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-border-hover)] rounded-lg transition-colors" title="返回聊天">
                        <ArrowLeftIcon className="h-5 w-5" />
                    </button>
                    <div>
                        <h3 className="font-semibold text-[var(--color-text-primary)]">成員 ({selectedContactData.participants.length})</h3>
                        <p className="text-sm text-[var(--color-text-secondary)] truncate">{selectedContactData.name}</p>
                    </div>
                </div>
                <div className="flex-1 overflow-y-auto p-2 custom-scrollbar">
                    <ul>
                        {selectedContactData.participants.map(p => {
                            const fullUserInfo = allUsers.find(user => getUserId(user) === getUserId(p));
                            return (
                                <li key={p._id} className="relative">
                                    <div
                                        className="flex items-center space-x-4 p-3 rounded-lg hover:bg-[var(--color-border-hover)] cursor-pointer"
                                        onClick={(e) => {
                                            const userId = getUserId(p);
                                            if (showMemberInfo === userId) {
                                                setShowMemberInfo(null);
                                                setMemberInfoPosition(null);
                                            } else {
                                                const rect = e.currentTarget.getBoundingClientRect();
                                                setMemberInfoPosition({ top: rect.top, left: rect.left });
                                                setShowMemberInfo(userId);
                                                setIsEmailCopied(false);
                                            }
                                        }}
                                    >
                                        <div className="w-10 h-10 rounded-full overflow-hidden">
                                            <ChatAvatar contact={{ name: p.username, avatar: p.profilePicture }} />
                                        </div>
                                        <span className="font-medium text-[var(--color-text-primary)]">{p.username}</span>
                                    </div>

                                    {showMemberInfo === getUserId(p) && memberInfoPosition && (
                                        <>
                                            <div
                                                data-member-info
                                                className="fixed bg-[var(--color-surface)] border border-[var(--color-border-hover)] rounded-lg shadow-xl p-4 min-w-64 z-50"
                                                style={{
                                                    top: `${memberInfoPosition.top}px`,
                                                    left: `${memberInfoPosition.left - 10}px`,
                                                    transform: 'translateX(-100%)',
                                                    maxWidth: '90vw',
                                                    maxHeight: '90vh'
                                                }}
                                            >
                                                <div className="flex items-center space-x-3 mb-3">
                                                    <div className="w-12 h-12 rounded-full overflow-hidden">
                                                        <ChatAvatar contact={{ name: p.username, avatar: p.profilePicture }} />
                                                    </div>
                                                    <div>
                                                        <h4 className="font-semibold text-[var(--color-text-primary)]">{p.username}</h4>
                                                        <p className="text-sm text-[var(--color-text-secondary)]">用戶 ID: {p._id}</p>
                                                    </div>
                                                </div>
                                                <div className="space-y-2 text-sm">
                                                    <div className="flex items-center space-x-2">
                                                        <span className="text-[var(--color-text-secondary)]">狀態:</span>
                                                        <span className="text-green-600 flex items-center">
                                                            <span className="w-2 h-2 bg-green-500 rounded-full mr-2"></span>
                                                            在線
                                                        </span>
                                                    </div>
                                                    {fullUserInfo?.email && (
                                                        <div className="flex items-center justify-between">
                                                            <div className="flex items-center space-x-2 overflow-hidden">
                                                                <span className="text-[var(--color-text-secondary)] flex-shrink-0">電郵:</span>
                                                                <span className="text-[var(--color-text-primary)] truncate" title={fullUserInfo.email}>{fullUserInfo.email}</span>
                                                            </div>
                                                            <button
                                                                onClick={() => {
                                                                    navigator.clipboard.writeText(fullUserInfo.email);
                                                                    setIsEmailCopied(true);
                                                                    setTimeout(() => setIsEmailCopied(false), 2000);
                                                                }}
                                                                className="p-1 text-gray-400 hover:text-gray-600 rounded-md ml-2"
                                                            >
                                                                {isEmailCopied ? <CheckIcon className="w-4 h-4 text-green-500" /> : <ClipboardDocumentIcon className="w-4 h-4" />}
                                                            </button>
                                                        </div>
                                                    )}
                                                    <div className="flex items-center justify-between pt-2 border-t border-[var(--color-border-hover)]">
                                                        <button onClick={(e) => { e.stopPropagation(); handleStartPrivateChat(getUserId(p)).then(() => setIsViewingGroupInfo(false)); }} className="text-[var(--color-primary)] hover:text-[var(--color-accent)] transition-colors">發送私訊</button>
                                                        <button onClick={(e) => { e.stopPropagation(); setShowMemberInfo(null); }} className="text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition-colors">關閉</button>
                                                    </div>
                                                </div>
                                            </div>
                                        </>
                                    )}
                                </li>
                            );
                        })}
                    </ul>
                </div>
            </div>
        );
    }
    
    return (
        <div className="flex-1 flex flex-col bg-[var(--color-bg-main)]">
            {/* Chat Header */}
            <div className="relative bg-[var(--color-surface)] border-b-2 border-[var(--color-border-strong)] p-4">
              <div className="flex items-center justify-between w-full">
                <div 
                  className={clsx("flex items-center space-x-3", selectedContactData?.type === 'group' && "cursor-pointer")}
                  onClick={() => { if (selectedContactData?.type === 'group') setIsViewingGroupInfo(true); }}
                >
                  <div className="w-12 h-12 rounded-full">
                    <ChatAvatar contact={selectedContactData!} />
                  </div>
                  <div>
                    <h3 className="font-semibold text-[var(--color-text-primary)] flex items-center">
                      <span>{selectedContactData ? selectedContactData.name : '載入中...'}</span>
                      {selectedContactData?.type === 'group' && (<span className="text-sm text-[var(--color-text-secondary)] ml-2">({selectedContactData.participants.length})</span>)}
                    </h3>
                    <p className="text-sm text-[var(--color-text-secondary)]">{selectedContactData?.isOnline ? '在線' : '離線'}</p>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <button onClick={() => { setShowMsgSearch(prev => !prev); setMessageSearchQuery(''); setTimeout(() => msgSearchInputRef.current?.focus(), 100); }} className="p-2 text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-border-hover)] rounded-lg transition-colors"><MagnifyingGlassIcon className="h-5 w-5" /></button>
                  <button className="p-2 text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-border-hover)] rounded-lg transition-colors"><PhoneIcon className="h-5 w-5" /></button>
                  <button className="p-2 text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-border-hover)] rounded-lg transition-colors"><VideoCameraIcon className="h-5 w-5" /></button>
                </div>
                {showMsgSearch && (
                  <div className="absolute top-full left-0 right-0 bg-[var(--color-surface)] border-b border-[var(--color-border-hover)] p-2 shadow-md z-10">
                    <div className="relative">
                      <input ref={msgSearchInputRef} type="text" value={messageSearchQuery} onChange={(e) => setMessageSearchQuery(e.target.value)} placeholder="搜尋訊息..." className="w-full bg-[var(--color-bg-main)] border border-[var(--color-border-hover)] rounded-lg py-2 pl-10 pr-10 focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]" />
                      <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-[var(--color-text-secondary)]" />
                      <button onClick={handleCloseSearch} className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition-colors rounded-full">
                        <XMarkIcon className="h-5 w-5" />
                      </button>
                    </div>
                    {messageSearchQuery && messageSearchResults.length > 0 && (
                      <div className="mt-2 max-h-60 overflow-y-auto scrollbar-hide">
                        <ul>
                          {messageSearchResults.map(msg => (<li key={msg._id} onClick={() => handleSearchResultClick(msg._id)} className="p-2 hover:bg-[var(--color-border-hover)] rounded-lg cursor-pointer"><p className="text-sm font-semibold text-[var(--color-text-primary)]">{msg.senderName}</p><p className="text-sm text-[var(--color-text-secondary)] truncate">{msg.content}</p><p className="text-xs text-[var(--color-text-secondary)] text-right">{new Date(msg.timestamp).toLocaleString()}</p></li>))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Notifications */}
            {notifications.length > 0 && (
              <div className="absolute top-[85px] left-1/2 -translate-x-1/2 w-full max-w-md z-20 px-4">
                <AnimatedList>
                  {notifications.map((notification) => (<div key={notification.id} onClick={() => { setSelectedContact(notification.conversationId); setNotifications(prev => prev.filter(n => n.id !== notification.id)); }} className={clsx("relative mx-auto min-h-fit w-full max-w-[400px] cursor-pointer overflow-hidden rounded-2xl p-4 my-2", "transition-all duration-200 ease-in-out hover:scale-[103%]", "bg-white/80 backdrop-blur-md [box-shadow:0_0_0_1px_rgba(0,0,0,.03),0_2px_4px_rgba(0,0,0,.05),0_12px_24px_rgba(0,0,0,.05)]", "dark:bg-black/70 dark:backdrop-blur-md dark:[border:1px_solid_rgba(255,255,255,.1)] dark:[box-shadow:0_-20px_80px_-20px_#ffffff1f_inset]")}><div className="flex flex-row items-center gap-3"><div className="flex size-10 items-center justify-center rounded-2xl text-2xl overflow-hidden"><ChatAvatar contact={{ name: notification.name, avatar: notification.avatar, type: notification.type }} /></div><div className="flex flex-col overflow-hidden"><figcaption className="flex flex-row items-center whitespace-pre text-lg font-medium text-gray-800 dark:text-white "><span className="text-sm sm:text-lg truncate">{notification.name}</span><span className="mx-1">·</span><span className="text-xs text-gray-500">{notification.timestamp}</span></figcaption><p className="text-sm font-normal text-gray-600 dark:text-white/60 truncate">{notification.content}</p></div></div></div>))}
                </AnimatedList>
              </div>
            )}

            {/* Message List */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-[var(--color-bg-main)] custom-scrollbar scroll-hover-zone">
                {displayMessages.map((message: DisplayMessage) => {
                    if (message.type === 'divider') {
                        return (<div key={message.id} className="flex justify-center my-4"><div className="px-3 py-1 bg-[var(--color-border-hover)] text-[var(--color-text-secondary)] rounded-full text-sm">{message.date}</div></div>);
                    }
                    const messageRef = (el: HTMLDivElement | null) => { if (el) messageRefs.current.set(message.id, el); else messageRefs.current.delete(message.id); };
                    if (message.isOwn) {
                        const showStatusIndicator = (message.original as any)?.pending || (message.original as any)?.error;
                        return (
                            <div key={message.id} ref={messageRef} className={clsx('flex items-end gap-2 justify-end w-full', { 'bg-blue-500/10': highlightedMessageId === message.id })}>
                                <p className="text-xs text-[var(--color-text-secondary)] mb-1 flex-shrink-0">{message.timestamp}</p>
                                <div className={clsx('max-w-xs lg:max-w-md px-4 py-2 rounded-lg shadow-sm bg-[var(--color-primary)] text-white', message.original?.pending && 'opacity-60')}>
                                    <p className="text-sm" style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{message.content}</p>
                                    {showStatusIndicator && (<div className="flex items-center justify-end mt-1 h-4">{message.original?.pending && (<svg className="w-3 h-3 mr-1 animate-spin text-blue-100" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>)}{message.original?.error && (<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4 mr-1 text-red-300"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-8-5a.75.75 0 01.75.75v4.5a.75.75 0 01-1.5 0v-4.5A.75.75 0 0110 5zm0 10a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" /></svg>)}</div>)}
                                </div>
                            </div>
                        );
                    }
                    return (
                        <div key={message.id} ref={messageRef} className={clsx('flex items-start gap-3 w-full', { 'bg-blue-500/10': highlightedMessageId === message.id })}>
                            <div className="w-8 h-8 flex-shrink-0 rounded-full overflow-hidden mt-1">{message.showSenderInfo && (<ChatAvatar contact={{ name: message.sender, avatar: message.original.senderProfilePicture, type: 'one-on-one' }} />)}</div>
                            <div className="flex flex-col flex-1">
                                {message.showSenderInfo && selectedContactData?.type === 'group' && (<span className="text-sm font-medium text-[var(--color-text-secondary)] mb-1">{message.sender}</span>)}
                                <div className="flex items-end gap-2">
                                    <div className="max-w-xs lg:max-w-md px-4 py-2 rounded-lg shadow-sm bg-[var(--color-surface)] border border-[var(--color-border-hover)] text-[var(--color-text-primary)]"><p className="text-sm" style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{message.content}</p></div>
                                    <p className="text-xs text-[var(--color-text-secondary)] mb-1 flex-shrink-0">{message.timestamp}</p>
                                </div>
                            </div>
                        </div>
                    );
                })}
                <div ref={messagesEndRef} />
            </div>

            {/* Message Input */}
            <div className="bg-[var(--color-surface)] border-t border-[var(--color-border-hover)] p-4 relative">
                {showEmojiPicker && (
                    <div ref={emojiPickerRef} className="absolute bottom-full left-4 right-4 mb-2 bg-white border border-gray-200 rounded-lg shadow-lg z-10 w-96 max-w-full">
                        <div className="p-3 border-b border-gray-200">
                            <div className="relative">
                                <MagnifyingGlassIcon className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                                <input type="text" value={emojiSearchQuery} onChange={(e) => setEmojiSearchQuery(e.target.value)} placeholder="搜尋表情符號..." className="w-full pl-10 pr-8 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent" />
                                {emojiSearchQuery && (<button onClick={() => setEmojiSearchQuery('')} className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"><XMarkIcon className="w-4 h-4" /></button>)}
                            </div>
                        </div>
                        <div className="flex overflow-x-auto p-2 border-b border-gray-200 bg-gray-50">
                            {emojiCategories.map((category) => (<button key={category.id} onClick={() => setActiveEmojiCategory(category.id)} className={clsx('flex-shrink-0 px-3 py-2 mx-1 rounded-lg text-sm font-medium transition-colors', activeEmojiCategory === category.id ? 'bg-blue-500 text-white' : 'bg-white text-gray-600 hover:bg-gray-100')} title={category.name}><span className="text-lg">{category.icon}</span></button>))}
                        </div>
                        <div className="p-3 max-h-60 overflow-y-auto scrollbar-hide">
                            {getCurrentCategoryEmojis().length === 0 ? (<div className="text-center text-gray-500 py-8">{emojiSearchQuery ? '找不到相關表情符號' : activeEmojiCategory === 'recent' ? '尚無常用表情符號' : '載入中...'}</div>) : (<div className="grid grid-cols-10 gap-1">{getCurrentCategoryEmojis().map((emoji: string, index: number) => (<div key={`${emoji}-${index}`} className="relative"><button type="button" onClick={() => { if (skinToneEmojis.includes(emoji)) { setShowSkinTonePicker(showSkinTonePicker === emoji ? null : emoji); } else { handleEmojiSelect(emoji); } }} className="text-2xl hover:bg-gray-100 rounded p-3 transition-colors w-full h-12 flex items-center justify-center relative" title={emojiKeywords[emoji]?.[0] || emoji}>{emoji}{skinToneEmojis.includes(emoji) && (<span className="absolute bottom-0 right-0 w-2 h-2 bg-gray-400 rounded-full"></span>)}</button>{showSkinTonePicker === emoji && (<div className="absolute bottom-full left-0 mb-1 bg-white border border-gray-200 rounded-lg shadow-lg p-2 z-20 flex space-x-1">{skinTones.map((tone, toneIndex) => (<button key={toneIndex} onClick={() => handleSkinToneSelect(emoji, tone.modifier)} className="text-lg hover:bg-gray-100 rounded p-1 transition-colors" title={tone.name}>{applySkintone(emoji, tone.modifier)}</button>))}</div>)}</div>))}</div>)}
                        </div>
                    </div>
                )}
                <form onSubmit={handleSendMessage} className="flex items-end space-x-3">
                    <button type="button" className="p-2 text-gray-400 hover:text-gray-600 transition-colors mb-1"><PaperClipIcon className="w-5 h-5" /></button>
                    <button type="button" onClick={() => setShowEmojiPicker(!showEmojiPicker)} className="p-2 text-gray-400 hover:text-gray-600 transition-colors mb-1"><span className="text-xl">😊</span></button>
                    <div className="flex-1">
                        <textarea ref={textareaRef} value={newMessage} onChange={handleTextareaChange} onKeyDown={handleKeyDown} placeholder="輸入訊息... (Enter 發送，Shift+Enter 換行)" className="w-full px-4 py-2 border border-[var(--color-border-hover)] bg-[var(--color-surface)] text-[var(--color-text-primary)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent resize-none overflow-hidden" style={{ height: `${messageHeight}px`, minHeight: '40px', maxHeight: '120px' }} rows={1} />
                    </div>
                    <button type="submit" disabled={!newMessage.trim()} className="p-2 bg-[var(--color-primary)] text-white rounded-full hover:bg-[var(--color-accent)] disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors mb-1" title={!selectedContact ? '即時聊天未連接' : ''}><PaperAirplaneIcon className="w-5 h-5" /></button>
                </form>
            </div>
        </div>
    );
}; 