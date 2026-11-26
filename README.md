# Lab 4: Secure Connect and Communication Platform

**Course:** Web Dev III (Unit – 4)  
**Marks:** 2.5  
**Mode:** 100% In-Class (Lab Practicals)

---

## 🌟 Overview

The **Secure Connect and Communication Platform** is a secure server-side Node.js application built without pre-built authentication or chat frameworks. It demonstrates:
1. **User Authentication & Stateless Sessions:** Secure password hashing with `bcrypt` and stateless JWT token issuance using `jsonwebtoken`.
2. **Protected Routes & RBAC:** Middleware securing endpoints via `Authorization: Bearer <token>`, `x-access-token`, and cookies, plus Role-Based Access Control (`user` vs `admin`).
3. **Secure Notes API:** Full CRUD operations where notes are strictly isolated and owned by the authenticated user.
4. **Event-Driven Architecture:** Decoupled business event tracking using Node.js native `EventEmitter`.
5. **Real-Time Bidirectional Chat:** Multi-room messaging using `Socket.IO`.
6. **Interactive Web Client:** Full-featured frontend with a developer-friendly dark theme to test all modules in the browser.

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
├── .env                          # Environment variables (Port, Mongo URI, JWT Secret)
├── .env.example                  # Environment template
├── .gitignore                    # Git ignore file
├── package.json                  # Dependencies & scripts
├── server.js                     # Main server entry point (Express + Socket.IO)
├── test_all.js                   # Automated test runner (26/26 tests passed)
├── postman_collection.json       # 1-Click Importable Postman Collection
├── README.md                     # Comprehensive documentation & API guide
├── config/
│   └── db.js                     # MongoDB connection via Mongoose
├── controllers/
│   ├── authController.js         # Signup, login, me endpoints
│   ├── noteController.js         # Notes CRUD logic
│   └── adminController.js        # RBAC admin analytics & user lists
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
└── screenshots/                  # Verified Postman test run screenshots
```

---

## 🚀 Quick Start Guide

### 1. Prerequisites
- Node.js (v18+ recommended)
- MongoDB running locally on port `27017` (default) or a remote MongoDB connection string

### 2. Environment Setup
Configure your `.env` file:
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
Console output:
```
[server] listening on http://localhost:5000
[db] MongoDB Connected: 127.0.0.1
```

### 4. Open Interactive Dashboard (Optional)
Visit `http://localhost:5000` in your browser to test Auth, Notes CRUD, and Real-Time Chat visually.

### 5. Run Automated Tests
```bash
npm test
```
Runs 26 automated unit and integration tests verifying all modules.

---

## 📮 Postman Step-by-Step API Testing Guide

> 💡 **Quick Import:** You can directly import `postman_collection.json` into Postman to have all requests pre-configured with URLs, Headers, and sample bodies!

---

### Step 1: User Signup
Registers a new user and hashes their password with bcrypt.

- **Method:** `POST`
- **URL:** `http://localhost:5000/api/auth/signup`
- **Headers:** `Content-Type: application/json`
- **Body (raw JSON):**
  ```json
  {
    "username": "victor",
    "email": "victor@example.com",
    "password": "123456"
  }
  ```
- **Response (`Status: 201 Created`):**
  ```json
  {
    "message": "User registered",
    "id": "6b0868897139965a04051af2",
    "username": "victor",
    "email": "victor@example.com"
  }
  ```

![User Signup Screenshot](screenshots/01-signup.png)

---

### Step 2: User Login
Authenticates the user and returns a signed stateless JWT token.

- **Method:** `POST`
- **URL:** `http://localhost:5000/api/auth/login`
- **Headers:** `Content-Type: application/json`
- **Body (raw JSON):**
  ```json
  {
    "email": "victor@example.com",
    "password": "123456"
  }
  ```
- **Response (`Status: 200 OK`):**
  ```json
  {
    "message": "Login successful",
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6..."
  }
  ```

![User Login Screenshot](screenshots/02-login.png)

> ⚠️ **Copy the JWT Token** from the response to authorize subsequent protected requests.

---

### Step 3: Protected Route Check (Without Token)
Verifies that unauthenticated requests to protected resources are blocked.

- **Method:** `GET`
- **URL:** `http://localhost:5000/api/notes`
- **Headers / Auth:** None (No Token provided)
- **Response (`Status: 403 Forbidden`):**
  ```json
  {
    "message": "No token provided"
  }
  ```

![Notes Blocked Without Token Screenshot](screenshots/03-notes-blocked-403.png)

---

### Step 4: Create First Note
Creates a note assigned to the authenticated user.

- **Method:** `POST`
- **URL:** `http://localhost:5000/api/notes`
- **Headers:**
  - `Content-Type: application/json`
  - `Authorization: Bearer <your_jwt_token>`
- **Body (raw JSON):**
  ```json
  {
    "title": "My First Note",
    "content": "This is my first note of web dev -III"
  }
  ```
- **Response (`Status: 201 Created`):**
  ```json
  {
    "_id": "6b086a757139965a04051af3",
    "title": "My First Note",
    "content": "This is my first note of web dev -III",
    "owner": "6b0868897139965a04051af2",
    "createdAt": "2026-11-26T17:20:53.817Z",
    "updatedAt": "2026-11-26T17:20:53.817Z"
  }
  ```

![Create First Note Screenshot](screenshots/04-create-first-note.png)

---

### Step 5: Create Second Note
Creates an additional note for the same user.

- **Method:** `POST`
- **URL:** `http://localhost:5000/api/notes`
- **Headers:**
  - `Content-Type: application/json`
  - `Authorization: Bearer <your_jwt_token>`
- **Body (raw JSON):**
  ```json
  {
    "title": "My Second Note",
    "content": "This is my second note of web dev -III"
  }
  ```
- **Response (`Status: 201 Created`):**
  ```json
  {
    "_id": "6b086aa41739965a04051af4",
    "title": "My Second Note",
    "content": "This is my second note of web dev -III",
    "owner": "6b0868897139965a04051af2",
    "createdAt": "2026-11-26T17:21:40.202Z",
    "updatedAt": "2026-11-26T17:21:40.202Z"
  }
  ```

![Create Second Note Screenshot](screenshots/05-create-second-note.png)

---

### Step 6: Get All Notes
Fetches all notes owned by the authenticated user.

- **Method:** `GET`
- **URL:** `http://localhost:5000/api/notes`
- **Headers:**
  - `Authorization: Bearer <your_jwt_token>`
- **Response (`Status: 200 OK`):**
  ```json
  [
    {
      "_id": "6b086a757139965a04051af3",
      "title": "My First Note",
      "content": "This is my first note of web dev -III",
      "owner": "6b0868897139965a04051af2",
      "createdAt": "2026-11-26T17:20:53.817Z",
      "updatedAt": "2026-11-26T17:20:53.817Z"
    },
    {
      "_id": "6b086aa41739965a04051af4",
      "title": "My Second Note",
      "content": "This is my second note of web dev -III",
      "owner": "6b0868897139965a04051af2",
      "createdAt": "2026-11-26T17:21:40.202Z",
      "updatedAt": "2026-11-26T17:21:40.202Z"
    }
  ]
  ```

![Get All Notes Screenshot](screenshots/06-get-all-notes.jpg)

---

### Step 7: Get Single Note By ID
Fetches a specific note by its `_id`.

- **Method:** `GET`
- **URL:** `http://localhost:5000/api/notes/:id` *(e.g. `http://localhost:5000/api/notes/6b086a757139965a04051af3`)*
- **Headers:**
  - `Authorization: Bearer <your_jwt_token>`
- **Response (`Status: 200 OK`):**
  ```json
  {
    "_id": "6b086a757139965a04051af3",
    "title": "My First Note",
    "content": "This is my first note of web dev -III",
    "owner": "6b0868897139965a04051af2",
    "createdAt": "2026-11-26T17:20:53.817Z",
    "updatedAt": "2026-11-26T17:20:53.817Z"
  }
  ```

![Get Single Note Screenshot](screenshots/07-get-single-note.png)

---

### Step 8: Update Note (PUT)
Updates the title or content of an existing note.

- **Method:** `PUT`
- **URL:** `http://localhost:5000/api/notes/:id`
- **Headers:**
  - `Content-Type: application/json`
  - `Authorization: Bearer <your_jwt_token>`
- **Body (raw JSON):**
  ```json
  {
    "title": "My First Note (Updated)",
    "content": "Content updated successfully"
  }
  ```
- **Response (`Status: 200 OK`):**
  ```json
  {
    "_id": "6b086a757139965a04051af3",
    "title": "My First Note (Updated)",
    "content": "Content updated successfully",
    "owner": "6b0868897139965a04051af2",
    "createdAt": "...",
    "updatedAt": "..."
  }
  ```

---

### Step 9: Delete Note
Deletes a note owned by the authenticated user.

- **Method:** `DELETE`
- **URL:** `http://localhost:5000/api/notes/:id`
- **Headers:**
  - `Authorization: Bearer <your_jwt_token>`
- **Response (`Status: 200 OK`):**
  ```json
  {
    "message": "Note deleted successfully"
  }
  ```

![Delete Note Screenshot](screenshots/08-delete-note.png)

---

### Step 10: Role-Based Access Control (RBAC Check)
Verifies that standard users cannot access administrative endpoints.

- **Method:** `GET`
- **URL:** `http://localhost:5000/api/admin/users`
- **Headers:**
  - `Authorization: Bearer <standard_user_token>`
- **Response (`Status: 403 Forbidden`):**
  ```json
  {
    "message": "Access denied: insufficient permissions"
  }
  ```
*(When accessed with an admin token, returns `200 OK` with the full list of registered users).*

---

### Step 11: Real-Time Chat (Socket.IO Activity)
Demonstrates bidirectional communication via WebSockets/Socket.IO.

1. Connect to `ws://localhost:5000` or open `http://localhost:5000` in the browser.
2. Join room `general`.
3. Send chat messages.
4. Server console outputs:
   ```
   [server] listening on http://localhost:5000
   User connected: sK92_xT31Qp
   sK92_xT31Qp joined room general
   User connected: pL04_vB88Rk
   pL04_vB88Rk joined room general

   [general] Aditi: Hey team, backend is ready 🚀
   [general] Rohan: Testing chat now...
   [general] Aditi: Messages arriving in real time 📭
   ```

---

## 🧪 Automated Test Verification

Run all test suites with:
```bash
npm test
```
**Results:**
- ✅ Health Check (`GET /api`) &rarr; 200 OK
- ✅ User Registration (`POST /api/auth/signup`) &rarr; 201 Created
- ✅ User Login (`POST /api/auth/login`) &rarr; 200 OK + JWT
- ✅ Protected Routes Middleware (No Token) &rarr; 403 Forbidden
- ✅ Protected Routes Middleware (Invalid Token) &rarr; 401 Unauthorized
- ✅ Create Note (`POST /api/notes`) &rarr; 201 Created
- ✅ Get Notes (`GET /api/notes`) &rarr; 200 OK
- ✅ Update Note (`PUT /api/notes/:id`) &rarr; 200 OK
- ✅ RBAC Enforcement (`GET /api/admin/users`) &rarr; 403/200 OK
- ✅ Socket.IO real-time multi-client chat broadcasting
- ✅ Node.js EventEmitter audit logs on every domain event
