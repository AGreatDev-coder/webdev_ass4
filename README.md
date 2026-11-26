# Lab 4: Secure Connect and Communication Platform

**Course:** Web Dev III (Unit – 4)  
**Marks:** 2.5  
**Mode:** 100% In-Class (Lab Practicals)

---

## 🌟 Overview

The **Secure Connect and Communication Platform** is a secure server-side Node.js application built without pre-built authentication or chat frameworks. It provides:
1. **User Authentication & Stateless Sessions:** Secure password hashing with `bcrypt` and token generation with `jsonwebtoken` (JWT).
2. **Protected Routes & RBAC:** Middleware securing endpoints, token verification via headers (`Authorization: Bearer <token>`, `x-access-token`) and cookies, plus Role-Based Access Control (`user` vs `admin`).
3. **Secure Notes API:** Full CRUD operations where notes are owned by authenticated users.
4. **Event-Driven Architecture:** Decoupled business event tracking using Node.js built-in `EventEmitter`.
5. **Real-Time Bidirectional Chat:** Multi-room messaging using `Socket.IO`.
6. **Interactive Web Client:** Full-featured frontend with dark-mode theme to visually test and interact with all modules in the browser.

---

## 🛠️ Technology Stack

- **Runtime:** Node.js
- **Framework:** Express.js
- **Tokens:** JSON Web Token (`jsonwebtoken`)
- **Hashing:** `bcrypt` / `bcryptjs`
- **Environment:** `dotenv`
- **Real-Time Communication:** `Socket.IO`
- **Database:** MongoDB & Mongoose
- **Event-Driven Pattern:** Node.js native `EventEmitter`

---

## 📁 Project Architecture

```
web_dev_ass4_3sem/
├── .env                          # Environment variables
├── .env.example                  # Example template
├── .gitignore                    # Git ignore file
├── package.json                  # Dependencies & scripts
├── server.js                     # Main server entry point
├── config/
│   └── db.js                     # MongoDB connection via Mongoose
├── controllers/
│   ├── authController.js         # Signup, login, me endpoints
│   ├── noteController.js         # Notes CRUD logic
│   └── adminController.js        # RBAC admin analytics
├── middleware/
│   ├── auth.js                   # JWT verification middleware
│   └── rbac.js                   # Role-Based Access Control middleware
├── models/
│   ├── User.js                   # User schema with bcrypt pre-save hashing
│   └── Note.js                   # Note schema with owner reference
├── routes/
│   ├── auth.js                   # Auth routes (/api/auth)
│   ├── notes.js                  # Protected Notes routes (/api/notes)
│   └── admin.js                 # Protected Admin routes (/api/admin)
├── sockets/
│   └── chatSocket.js             # Socket.IO connection & room handler
├── utils/
│   └── eventEmitter.js           # Node.js EventEmitter implementation
├── public/                       # Interactive Frontend Test Client
│   ├── index.html                # Responsive web dashboard
│   ├── style.css                 # Dark developer-friendly styling
│   └── app.js                    # Client-side API & Socket controller
├── test_all.js                   # Automated test suite matching lab figures
└── README.md                     # Documentation
```

---

## 🚀 Getting Started

### 1. Prerequisites
- Node.js (v18+ recommended)
- MongoDB running locally on port `27017` (default) or a remote MongoDB connection string

### 2. Environment Setup
Configure your `.env` file (already created):
```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/secure_connect_db
JWT_SECRET=supersecretjwtkey_webdev3_lab4_2026
JWT_EXPIRES_IN=1d
```

### 3. Start the Server
```bash
npm start
```
Console output will display:
```
[server] listening on http://localhost:5000
[db] MongoDB Connected: 127.0.0.1
```

### 4. Open Interactive Dashboard
Open your browser and navigate to:
```
http://localhost:5000
```

---

## 🧪 API Endpoints & Matching Lab Output

### 1. Authentication

#### A. Signup
- **Endpoint:** `POST /api/auth/signup`
- **Request Body:**
  ```json
  {
    "username": "victor",
    "email": "victor@example.com",
    "password": "123456"
  }
  ```
- **Response (Status: 201 Created):**
  ```json
  {
    "message": "User registered",
    "id": "f7cbca9b1af2a98e4bf03131",
    "username": "victor",
    "email": "victor@example.com"
  }
  ```

#### B. Login
- **Endpoint:** `POST /api/auth/login`
- **Request Body:**
  ```json
  {
    "email": "victor@example.com",
    "password": "123456"
  }
  ```
- **Response (Status: 200 OK):**
  ```json
  {
    "message": "Login successful",
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
  ```

---

### 2. Protected Notes API

#### A. Blocked Request (No Token)
- **Endpoint:** `GET /api/notes` (without token)
- **Response (Status: 403 Forbidden):**
  ```json
  {
    "message": "No token provided"
  }
  ```

#### B. Create Note
- **Endpoint:** `POST /api/notes`
- **Header:** `Authorization: Bearer <JWT>`
- **Request Body:**
  ```json
  {
    "title": "My First Note",
    "content": "This is my first note of web dev -III"
  }
  ```
- **Response (Status: 201 Created):**
  ```json
  {
    "_id": "b58b58fcc962dd6f6adebd3b",
    "title": "My First Note",
    "content": "This is my first note of web dev -III",
    "owner": "f7cbca9b1af2a98e4bf03131",
    "createdAt": "2026-07-10T10:02:50.134Z",
    "updatedAt": "2026-07-10T10:02:50.135Z"
  }
  ```

#### C. Get User Notes
- **Endpoint:** `GET /api/notes`
- **Header:** `Authorization: Bearer <JWT>`
- **Response (Status: 200 OK):**
  ```json
  [
    {
      "_id": "b58b58fcc962dd6f6adebd3b",
      "title": "My First Note",
      "content": "This is my first note of web dev -III",
      "owner": "f7cbca9b1af2a98e4bf03131",
      "createdAt": "2026-07-10T10:02:50.134Z",
      "updatedAt": "2026-07-10T10:02:50.135Z"
    }
  ]
  ```

---

### 3. Real-Time Chat (Socket.IO)

- Connect via `ws://localhost:5000`
- **Event `joinRoom`:**
  - Payload: `{ "room": "general", "username": "Aditi" }`
  - Server logs: `User connected: <socket.id>` and `<socket.id> joined room general`
- **Event `chatMessage`:**
  - Payload: `{ "room": "general", "user": "Aditi", "message": "Hey team, backend is ready 🚀" }`
  - Server logs: `[general] Aditi: Hey team, backend is ready 🚀`

---

## ⚡ Automated Test Suite

To run all automated verification tests:
```bash
npm test
```
The test script verifies:
1. Server health check
2. User signup with unique ID & hashed password
3. User login returning signed JWT
4. Protected routes returning 403 when token is missing
5. Notes API creation, listing, updating, and deleting
6. Role-Based Access Control (RBAC) restrictions
7. Socket.IO multi-client real-time messaging
