# Message-NextJS 專案架構與功能概覽

本文件旨在提供對 `message-nextjs` 專案的技術架構、目錄結構和核心功能的全面理解。

## 1. 技術棧

- **前端框架**: Next.js (with React)
- **語言**: TypeScript
- **樣式**: Tailwind CSS
- **即時通訊**: Socket.IO Client
- **UI 元件**:
  - Heroicons (for icons)
  - Magic UI (for animations like `AnimatedList`)
- **工具庫**:
  - `clsx`: 用於條件式地組合 CSS class。
  - `nanoid`: 用於生成唯一的臨時 ID（用於 Optimistic UI）。

## 2. 目錄結構

專案遵循 Next.js 的 App Router 結構，主要邏輯集中在 `src` 目錄下。

```
.
├── src
│   ├── app
│   │   └── chat
│   │       ├── components
│   │       │   ├── ChatArea.tsx         # 主要聊天區域 (訊息列表、輸入框)
│   │       │   ├── ChatSidebar.tsx      # 左側邊欄 (聯絡人列表)
│   │       │   ├── CreateGroupModal.tsx # 建立群組的彈出視窗
│   │       │   └── PrivateChatModal.tsx # 建立私訊的彈出視窗
│   │       └── page.tsx                 # 聊天頁面的主容器與狀態管理中心
│   │
│   ├── components
│   │   ├── SideBarAndSetting            # 應用程式外層的側邊欄與設定
│   │   └── magicui                      # 特效 UI 元件
│   │
│   ├── lib
│   │   ├── api.ts                       # 定義後端 API 的 TypeScript 類型
│   │   ├── auth.ts                      # 身份驗證相關服務
│   │   ├── chat.ts                      # 聊天相關服務 (獲取對話、訊息)
│   │   ├── emojiData.ts                 # 表情符號選擇器的數據
│   │   └── socket.ts                    # WebSocket (Socket.IO) 服務封裝
│   │
│   └── utils
│       ├── getConversationDisplayName.ts # 輔助函數：獲取對話的顯示名稱
│       └── getUserId.ts                 # 輔助函數：統一獲取用戶 ID
│
├── public/                              # 靜態資源 (圖片等)
├── tailwind.config.ts                   # Tailwind CSS 配置文件
└── tsconfig.json                        # TypeScript 配置文件
```

## 3. 核心架構：元件化與狀態管理

專案的核心設計理念是將複雜的 UI 拆分為功能獨立的元件，並集中管理狀態。

- **`page.tsx` (主容器)**:
  - 這是聊天功能的「大腦」，幾乎所有的**狀態 (State)** 和**業務邏輯**都存放在這裡。
  - 它負責：
    - 初始化數據（獲取用戶資訊、對話列表）。
    - 建立和管理 WebSocket 連接。
    - 處理所有來自子元件的事件（如發送訊息、建立群組）。
    - 將狀態和處理函數透過 props 傳遞給子元件。
- **`components/*` (展示型元件)**:
  - 這些元件（如 `ChatSidebar`, `ChatArea`）主要負責**展示 UI**。
  - 它們接收從 `page.tsx` 傳來的 props，並在用戶互動時呼叫傳入的處理函數。
  - 這種模式使得 UI 元件可重用性高，且邏輯清晰。

## 4. 主要功能詳解

### 4.1. 即時通訊

- **連接**: 頁面載入時，會透過 `authService` 獲取一個 WebSocket ticket，然後使用此 ticket 初始化 `socketService` 以建立安全連接。
- **房間機制**: 當用戶選擇一個對話時，前端會發送一個 `joinRoom` 事件給伺服器，確保只接收當前對話的訊息。
- **收發訊息**:
  - **發送**: 訊息透過 `socketService.sendMessage` 發送。
  - **接收**: `socketService` 監聽 `newMessage` 事件，並觸發 `page.tsx` 中的狀態更新。
- **Optimistic UI**:
  - 為了提升用戶體驗，當用戶發送訊息時，該訊息會**立即**以「待處理」狀態顯示在畫面上，而無需等待伺服器確認。
  - 前端會為這則待處理訊息生成一個唯一的 `tempId`。
  - 當伺服器確認收到並廣播該訊息回來時，前端會使用這個 `tempId` 找到對應的待處理訊息，並將其更新為「已確認」的狀態。

### 4.2. 聊天介面

- **對話列表 (`ChatSidebar.tsx`)**:
  - 動態顯示用戶的所有對話（一對一和群組）。
  - 對於群組，顯示群組名稱；對於一對一聊天，顯示對方的用戶名。
  - 顯示每則對話的最後一條訊息預覽和時間戳。
  - 提供搜尋功能以過濾聯絡人。

- **聊天區域 (`ChatArea.tsx`)**:
  - **訊息分組**: 訊息會根據日期自動分組，並顯示日期分隔線。
  - **寄件人資訊**: 在群聊中，會顯示非本人訊息的寄件人頭像和名稱。
  - **訊息輸入框**:
    - 支援 `Shift+Enter` 換行。
    - 輸入框高度會根據內容自動調整。
  - **表情符號選擇器**:
    - 提供分類、搜尋和最近使用功能。
    - 支援膚色選擇。

### 4.3. 群組與成員管理

- **建立群組/私訊**:
  - 提供彈出視窗讓用戶可以搜尋並選擇成員來建立新的群組或開始私訊。
- **群組成員檢視**:
  - 點擊群組聊天標題，可以展開一個顯示所有成員的側邊面板。
  - 在成員列表中點擊任一成員，會彈出一個包含該成員詳細資訊（如 Email）的卡片。
  - 提供一鍵複製 Email 的功能。

### 4.4. 通知系統

- 當用戶正在查看 A 對話，但收到來自 B 對話的訊息時，畫面頂部會出現一個動畫通知。
- 點擊通知可以直接跳轉到對應的 B 對話。
- 通知在 5 秒後會自動消失。

## 5. 未來可改進方向

- **全域狀態管理**: 隨著功能增加，可以考慮引入 `React Context` 或 `Zustand` 等狀態管理庫，以避免過深的 props-drilling。
- **共用類型**: 將分散在各個檔案中的 TypeScript 類型（如 `DisplayContact`, `Notification`）統一到一個或多個 `types.ts` 檔案中。
- **錯誤處理**: 增強 UI 上的錯誤提示，例如當訊息發送失敗或 API 請求錯誤時，給予用戶更明確的回饋。 