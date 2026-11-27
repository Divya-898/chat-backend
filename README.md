# 💬 Chat Backend (Node.js + TypeScript + PostgreSQL/MySQL + Firebase Firestore)

A production-grade, strictly typed chat backend designed for high scalability, combining:
- **Relational Database (PostgreSQL or MySQL)** for transactional consistency of users, chats, and memberships.
- **Firebase Firestore** for real-time document storage of high-volume messages, read receipts, and last seen tracking.
- **Clean Architecture & Repository Pattern** allowing seamless switching between live PostgreSQL/MySQL + Firebase Firestore or zero-config in-memory mode for development and testing.

---

## 🏗️ Architecture & Storage Strategy

```
+-------------------------------------------------------------+
|                     Express.js REST API                     |
|         (Strict TypeScript, Zod Validation, Clean Layer)    |
+------------------------------+------------------------------+
                               |
            +------------------+------------------+
            |                                     |
+-----------v-----------+             +-----------v-----------+
| Relational DB (Prisma)|             |   Firebase Firestore  |
|  (PostgreSQL / MySQL) |             |  (Document / Realtime)|
+-----------------------+             +-----------------------+
| - users               |             | - chats/{chatId}/     |
| - chats               |             |     messages/{msgId}  |
| - chat_members        |             |     - senderId, text  |
|   (1:1 & Group chats) |             |     - timestamp       |
|                       |             |     - readReceipts    |
|                       |             | - chats/{chatId}      |
|                       |             |     - lastSeen map    |
+-----------------------+             +-----------------------+
```

### Why this Hybrid Storage Design?
1. **Relational Database (Users & Chat Memberships)**:
   - Relational guarantees for user identity, uniqueness constraints, and chat memberships.
   - Enforces referential integrity (e.g. `ON DELETE CASCADE`) and composite keys (`[chatId, userId]`).
   - Fast transactional queries for listing a user's chats and membership authorization checks.
2. **Firebase Firestore (Messages, Read Receipts & Last Seen)**:
   - Optimized for massive write throughput and distributed messaging workloads.
   - Built-in realtime listener capability for mobile and web clients.
   - Fast time-series querying (`orderBy('timestamp', 'asc')`) and flexible subdocument updates (`readReceipts.${userId}`).

---

## 🚀 Quickstart (Zero Configuration)

You can run the entire backend and full test suite without installing external databases:

```bash
# 1. Install dependencies
npm install

# 2. Build TypeScript
npm run build

# 3. Seed sample data (users, 1:1 chat, messages, read receipt, group chat)
npm run seed

# 4. Run the automated test suite (50 tests with 100% pass rate)
npm test

# 5. Start dev server
npm run dev
```

The server will listen at `http://localhost:4000`.

---

## 🗄️ Relational Database Setup (PostgreSQL / MySQL)

### Option A: Using Docker Compose
Start PostgreSQL with Docker:
```bash
docker compose up -d postgres
```

### Option B: Local PostgreSQL or MySQL
Update `.env`:
```env
# For PostgreSQL:
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/chat_db?schema=public
DB_MODE=prisma

# For MySQL (change provider in prisma/schema.prisma to "mysql"):
# DATABASE_URL=mysql://root:password@localhost:3306/chat_db
# DB_MODE=prisma
```

Run Prisma migrations or push schema:
```bash
npx prisma db push
```

---

## 🔥 Firebase Firestore Setup

1. Place your Firebase Service Account JSON key in the project root:
   ```env
   FIRESTORE_MODE=firestore
   FIREBASE_SERVICE_ACCOUNT_PATH=./firebase-service-account.json
   FIREBASE_PROJECT_ID=your-project-id
   ```
2. **Or with Firestore Emulator**:
   ```env
   FIRESTORE_MODE=firestore
   FIRESTORE_EMULATOR_HOST=localhost:8080
   ```

---

## 📡 API Reference

### 1. Create or Get Chat (1:1 Direct Chat)
Idempotently retrieves an existing 1:1 chat between two users, or creates a new one.

- **Method**: `POST`
- **Path**: `/chat/create`
- **Request Body**:
  ```json
  {
    "userAId": "user_alice_01",
    "userBId": "user_bob_02"
  }
  ```
- **Response** (`201 Created` or `200 OK` if already exists):
  ```json
  {
    "success": true,
    "chatId": "fefbeb30-7362-4e5d-ab03-794387021d15",
    "isNew": false,
    "chat": {
      "id": "fefbeb30-7362-4e5d-ab03-794387021d15",
      "type": "DIRECT",
      "members": ["user_alice_01", "user_bob_02"],
      "createdAt": "2026-11-24T12:22:17.000Z"
    }
  }
  ```

---

### 2. Send Message
Stores message in Firebase Firestore with ISO timestamp. Automatically records the sender in the message's `readReceipts`.

- **Method**: `POST`
- **Path**: `/chat/:chatId/message/send`
- **Request Body**:
  ```json
  {
    "senderId": "user_alice_01",
    "text": "Hello Bob! How are you?"
  }
  ```
- **Response** (`201 Created`):
  ```json
  {
    "success": true,
    "message": {
      "id": "05e9ac93-a5e8-4f33-a54c-f063f24320ec",
      "chatId": "fefbeb30-7362-4e5d-ab03-794387021d15",
      "senderId": "user_alice_01",
      "text": "Hello Bob! How are you?",
      "timestamp": "2026-11-24T12:22:17.150Z",
      "readReceipts": {
        "user_alice_01": "2026-11-24T12:22:17.150Z"
      },
      "isDeleted": false,
      "editedAt": null
    }
  }
  ```

---

### 3. Get Messages
Retrieves messages for a chat ordered by timestamp with pagination limits.

- **Method**: `GET`
- **Path**: `/chat/:chatId/messages?limit=50&order=asc`
- **Query Parameters**:
  - `limit` (optional, default `50`, max `100`): Maximum messages to return.
  - `before` (optional ISO timestamp): Messages sent before this date.
  - `after` (optional ISO timestamp): Messages sent after this date.
  - `order` (optional, `asc` | `desc`, default `asc`).
- **Response** (`200 OK`):
  ```json
  {
    "success": true,
    "chatId": "fefbeb30-7362-4e5d-ab03-794387021d15",
    "count": 2,
    "messages": [
      {
        "id": "05e9ac93-a5e8-4f33-a54c-f063f24320ec",
        "chatId": "fefbeb30-7362-4e5d-ab03-794387021d15",
        "senderId": "user_alice_01",
        "text": "Hello Bob! How are you?",
        "timestamp": "2026-11-24T12:22:17.150Z",
        "readReceipts": {
          "user_alice_01": "2026-11-24T12:22:17.150Z",
          "user_bob_02": "2026-11-24T12:23:00.000Z"
        }
      }
    ]
  }
  ```

---

### 4. Mark Message Read
Updates read receipts in Firebase Firestore for a specific message and user.

- **Method**: `POST`
- **Path**: `/chat/:chatId/message/:messageId/read`
- **Request Body**:
  ```json
  {
    "userId": "user_bob_02"
  }
  ```
- **Response** (`200 OK`):
  ```json
  {
    "success": true,
    "messageId": "05e9ac93-a5e8-4f33-a54c-f063f24320ec",
    "userId": "user_bob_02",
    "readAt": "2026-11-24T12:23:00.000Z"
  }
  ```

---

### 5. Update Last Seen Message
Tracks the latest message viewed by a user per chat in Firestore document metadata.

- **Method**: `POST`
- **Path**: `/chat/:chatId/lastseen`
- **Request Body**:
  ```json
  {
    "userId": "user_bob_02",
    "messageId": "05e9ac93-a5e8-4f33-a54c-f063f24320ec"
  }
  ```
- **Response** (`200 OK`):
  ```json
  {
    "success": true,
    "lastSeen": {
      "userId": "user_bob_02",
      "messageId": "05e9ac93-a5e8-4f33-a54c-f063f24320ec",
      "updatedAt": "2026-11-24T12:23:05.000Z"
    }
  }
  ```
- **Query Chat Last Seen**: `GET /chat/:chatId/lastseen`

---

### 6. List User Chats
Lists all chats a given user belongs to, with member IDs resolved from the relational database.

- **Method**: `GET`
- **Path**: `/user/:userId/chats`
- **Response** (`200 OK`):
  ```json
  {
    "success": true,
    "userId": "user_alice_01",
    "chats": [
      {
        "chatId": "fefbeb30-7362-4e5d-ab03-794387021d15",
        "type": "DIRECT",
        "name": null,
        "createdAt": "2026-11-24T12:22:17.000Z",
        "members": ["user_alice_01", "user_bob_02"],
        "lastSeen": {
          "user_bob_02": {
            "userId": "user_bob_02",
            "messageId": "05e9ac93-a5e8-4f33-a54c-f063f24320ec",
            "updatedAt": "2026-11-24T12:23:05.000Z"
          }
        }
      }
    ]
  }
  ```

---

## 🎁 Bonus Features

### A. Group Chat Creation & Management
- **Create Group Chat**: `POST /chat/group/create`
  ```json
  {
    "name": "Core Engineering Team",
    "creatorId": "user_alice_01",
    "memberIds": ["user_bob_02", "user_charlie_03"]
  }
  ```
- **Add Member**: `POST /chat/:chatId/members/add`
  ```json
  {
    "userId": "user_alice_01",
    "newMemberId": "user_david_04"
  }
  ```
- **Remove Member**: `POST /chat/:chatId/members/remove`
  ```json
  {
    "userId": "user_alice_01",
    "memberIdToRemove": "user_charlie_03"
  }
  ```
- **Get Chat Details**: `GET /chat/:chatId`

### B. Message Edit and Delete
- **Edit Message**: `PUT /chat/:chatId/message/:messageId`
  ```json
  {
    "senderId": "user_alice_01",
    "text": "Corrected message text"
  }
  ```
- **Soft Delete Message**: `DELETE /chat/:chatId/message/:messageId`
  ```json
  {
    "senderId": "user_alice_01"
  }
  ```

---

## 🧪 Testing

Comprehensive unit and integration test suite using Jest and Supertest:

```bash
# Run all tests
npm test

# Run tests with coverage report
npm run test:coverage
```

### Coverage Highlights:
- **50 Tests passing across 6 test suites**.
- Full coverage across controllers, services, repositories, schemas, and routes.
- Verifies input validation, unauthorized access barriers (`403 Forbidden`), not found handlers (`404`), and idempotency.

---

## 📁 Project Directory Layout

```
chat-backend/
├── src/
│   ├── config/             # DB & Firebase configuration
│   ├── controllers/        # Request handling and HTTP responses
│   ├── errors/             # Standardized error hierarchy (AppError)
│   ├── middleware/         # Zod validation & centralized error handler
│   ├── repositories/       # Interface-driven storage implementations
│   │   ├── firestore/      # Firebase Admin Firestore repository
│   │   ├── in-memory/      # Fast in-memory repositories for dev & test
│   │   └── prisma/         # PostgreSQL / MySQL Prisma repository
│   ├── routes/             # Express route definitions (/chat, /user)
│   ├── services/           # Chat, Message & User business logic
│   ├── types/              # TypeScript interfaces & Zod schemas
│   ├── app.ts              # Express application factory
│   ├── seed.ts             # Database seeder script
│   └── server.ts           # Server bootstrap & graceful shutdown
├── prisma/
│   └── schema.prisma       # Database schema for PostgreSQL/MySQL
├── tests/
│   ├── integration/        # Full HTTP API test suite
│   └── unit/               # Service and repository unit tests
├── docker-compose.yml      # Local Postgres & Firestore emulator setup
├── requests.http           # REST client requests file
├── package.json
└── tsconfig.json
```
