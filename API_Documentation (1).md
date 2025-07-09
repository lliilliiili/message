# API 文檔 - 後端 API Gateway

## 概述
本文檔列出所有後端 API Gateway 的可用端點，包括 HTTP API 和 WebSocket 事件。所有回應都遵循標準化的格式。

**基礎 URL**: API URL 由環境變數 `NEXT_PUBLIC_API_URL` 控制。在開發環境中，預設為 `http://10.16.60.36:3000`。
**WebSocket URL**: WebSocket URL 由環境變數 `NEXT_PUBLIC_WS_URL` 控制。在開發環境中，預設為 `ws://10.16.60.36:3001`。
**標準回應格式**:
```json
{
  "success": true,
  "message": "操作成功的訊息",
  "data": { ... } // 端點回傳的資料
}
```

## 認證機制
- 使用 JWT Token 進行身份驗證
- 需要認證的端點需在 Header 中包含: `Authorization: Bearer <token>`

---

## 🔐 認證相關 API

### POST /auth/register
用戶註冊

**請求體**:
```json
{
  "username": "string",
  "name": "string",
  "email": "string",
  "password": "string"
}
```

**回應 (`data` 部分)**:
```json
{
  "user": {
    "_id": "string",
    "username": "string",
    "email": "string",
    "name": "string"
  },
  "accessToken": "string"
}
```

### POST /auth/login
用戶登入

**請求體**:
```json
{
  "emailOrUsername": "string",
  "password": "string"
}
```

**回應 (`data` 部分)**:
```json
{
  "accessToken": "string",
  "user": {
    "_id": "string",
    "username": "string",
    "email": "string"
  },
  "ws_ticket": "string" // 用於 WebSocket 連接認證的短期票證
}
```

### GET /auth/validate
驗證 HTTP Token 有效性

**需要認證**: ✅ (在 Header 中包含 `Authorization: Bearer <token>`)

**回應 (`data` 部分)**:
```json
{
  "valid": true,
  "user": {
    "_id": "string",
    "username": "string",
    "email": "string"
  },
  "ws_ticket": "string" // 用於 WebSocket 連接認證的短期票證
}
```

### POST /auth/ws-ticket
獲取 WebSocket 連線票證 (Ticket)

**需要認證**: ✅

**回應 (`data` 部分)**:
```json
{
  "ticket": "string"
}
```

---

## 👥 用戶相關 API

### GET /users
獲取所有用戶

**回應 (`data` 部分)**:
```json
[
  {
    "_id": "string",
    "username": "string",
    "email": "string",
    "name": "string",
    "profilePicture": "string",
    "status": "string",
    "friends": ["string"],
    "createdAt": "date",
    "updatedAt": "date"
  }
]
```

### GET /users/usernames
獲取所有用戶名

**回應 (`data` 部分)**:
```json
[ "string" ]
```

### GET /users/:username
根據用戶名獲取用戶資訊

**參數**:
- `username` (path): 用戶名

**回應 (`data` 部分)**:
```json
{
  "_id": "string",
  "username": "string",
  "email": "string",
  "name": "string",
  "profilePicture": "string",
  "status": "string",
  "friends": ["string"],
  "createdAt": "date",
  "updatedAt": "date"
}
```

### GET /users/:id/friends
獲取用戶的好友列表

**需要認證**: ✅

**參數**:
- `id` (path): 用戶 ID

**回應 (`data` 部分)**: `[UserObject]`


### POST /users/:id/friends
添加好友

**需要認證**: ✅

**參數**:
- `id` (path): 用戶 ID
**請求體**:
```json
{
  "friendId": "string"
}
```
**回應 (`data` 部分)**: `null`


### DELETE /users/:id/friends/:friendId
移除好友

**需要認證**: ✅

**參數**:
- `id` (path): 用戶 ID
- `friendId` (path): 好友 ID

**回應 (`data` 部分)**: `null`

---

## 💬 聊天相關 API

### GET /chat/conversations
獲取用戶的所有對話

**需要認證**: ✅

**回應 (`data` 部分)**:
```json
[
  {
    "_id": "string",
    "name": "string",
    "type": "string",
    "participants": [
      {
        "_id": "string",
        "username": "string",
        "profilePicture": "string"
      }
    ],
    "lastMessage": {
      "content": "string",
      "timestamp": "date",
      "senderName": "string"
    },
    "lastMessageAt": "date",
    "createdAt": "date",
    "updatedAt": "date",
    "group_picture": "string"
  }
]
```

### GET /chat/conversations/:conversationId/messages
獲取特定對話的所有訊息

**需要認證**: ✅

**參數**:
- `conversationId` (path): 對話 ID

**回應 (`data` 部分)**:
```json
[
  {
    "_id": "string",
    "content": "string",
    "conversationId": "string",
    "senderId": "string",
    "senderName": "string",
    "senderProfilePicture": "string",
    "timestamp": "date"
  }
]
```

### POST /chat/messages
發送並儲存訊息

**需要認證**: ✅

**請求體**:
```json
{
  "content": "string",
  "conversationId": "string",
  "senderId": "string"
}
```

**回應 (`data` 部分)**: `MessageObject`

### POST /chat/rooms
建立新的聊天室 (私訊或群聊)

**需要認證**: ✅

**請求體**:
```json
{
  "memberIds": ["string"],
  "name": "string" 
}
```
> **注意**: 
> - `memberIds` 應包含除了建立者本人以外的所有成員 ID。
> - `name` 是可選的。如果提供 `name`，將會建立一個群聊。如果省略 `name`，且 `memberIds` 只包含一位成員，則會建立一個私訊。

**回應 (`data` 部分)**: `ConversationObject` (與 `GET /chat/conversations` 中的單一對話物件格式相同)

---

## 📁 檔案相關 API

### POST /upload/profile-picture
更新用戶頭貼

**請求體**:
```json
{
  "username": "string",
  "imageUrl": "string"
}
```

**回應 (`data` 部分)**:
```json
{
  "user": "UserObject"
}
```

### GET /upload/photos/:filename
獲取用戶上傳的照片 (例如頭貼)

**參數**:
- `filename` (path): 圖片檔名

**回應**: 圖片檔案 (binary)

### GET /upload/images/:filename
獲取系統預設圖片 (例如預設頭貼、群組圖片)

**參數**:
- `filename` (path): 圖片檔名

**回應**: 圖片檔案 (binary)

---

## 📊 資料管理 API (已移除)
`/data` 相關端點已被移除

---

## 🏠 基礎 API

### GET /
健康檢查

**回應**:
```
"Hello World!"
```

---

## 🔌 WebSocket 事件 (Socket.IO)

API Gateway 作為 WebSocket 代理，將客戶端請求轉發到後端 WebSocket 服務。

**連接 URL**: `http://localhost:3000/chat`
**命名空間**: `/chat`

### 連接認證
客戶端需要在連接時提供由 `/login` 或 `/validate` 端點取得的 `ws_ticket`。

```javascript
import { io } from "socket.io-client";

const socket = io('http://localhost:3000/chat', {
  auth: {
    token: your_ws_ticket // 這裡放入登入時取得的 ws_ticket
  }
});
```

### 監聽事件 (由客戶端發送)

#### `joinRoom`
加入聊天室

**發送資料**:
```json
"roomId" // 對話 ID (conversationId)
```

#### `leaveRoom`
離開聊天室

**發送資料**:
```json
"roomId" // 對話 ID (conversationId)
```

#### `sendMessage`
發送訊息

**發送資料**:
```json
{
  "content": "string",
  "conversationId": "string",
  "senderId": "string",
  "senderName": "string",
  "senderProfilePicture": "string"
}
```
> **注意**: 此事件會將訊息廣播給房間內的所有人 (包括自己)，並觸發後端的訊息儲存。

### 接收事件 (由伺服器廣播)

#### `newMessage`
接收新訊息 (廣播到房間內所有用戶)

**接收資料**:
```json
{
  "_id": "string",
  "content": "string",
  "conversationId": "string",
  "senderId": "string",
  "senderName": "string",
  "senderProfilePicture": "string",
  "timestamp": "date"
}
```
> **注意**: 當任一使用者透過 `sendMessage` 發送訊息時，伺服器會將處理並儲存後的完整訊息物件透過此事件廣播給房間內的所有成員。

#### `updateConversations`
當用戶的對話列表有變動時 (例如被加入新群組)，伺服器會發送此事件。
客戶端收到後應重新呼叫 `GET /chat/conversations` API 來獲取最新的對話列表。

**接收資料**:
```json
{
  "message": "You have a new conversation, please refresh your list."
}
```

---

## 🔧 環境配置

### 開發環境
- **後端端口**: 3000
- **資料庫**: MongoDB
- **圖片儲存**: MinIO
- **靜態資源**: `/public` 目錄

### 測試帳號
```
用戶名: royli, 密碼: roy123123@
用戶名: morgan, 密碼: morgan
用戶名: hank, 密碼: lcrissb
```

---

## 📝 備註

1. 所有需要認證的 API 都使用 JWT Guard 保護。
2. WebSocket 連接使用短期票證 (`ws_ticket`) 進行認證。
3. API 回應格式統一使用標準的 JSON 格式。
4. 錯誤處理會回傳適當的 HTTP 狀態碼和錯誤訊息。
5. 關於 `data` 端點的 API 已被移除。 