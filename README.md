# Quiz App — Backend API

A RESTful Quiz/Assessment API built with **Node.js**, **Express**, **MongoDB (Mongoose)**, and **JWT authentication**.

---

## Features

- JWT-based authentication (register / login)
- Role-based access control: `admin` | `user`
- Full Quiz & Question CRUD (admin-only writes)
- Timed quiz attempts with auto-submit support
- Score calculation on submit (partial/empty answers accepted)
- Edge cases:
  - ❌ Re-attempt blocked with **409**
  - ❌ Delete blocked with **409** if submissions exist (deactivate suggested)
  - ❌ Activate blocked with **400** if quiz has 0 questions
  - ❌ Non-admin on admin routes → **403**
  - ✅ Auto-submit endpoint accepts partial / empty answers

---

## Quick Start

### 1. Prerequisites

- Node.js 18+
- MongoDB (local or Atlas)

### 2. Install Dependencies

```bash
cd quiz-app-backend
npm install
```

### 3. Configure Environment

```bash
cp .env.example .env
# Then edit .env with your values
```

### 4. Run

```bash
# Development (with auto-reload)
npm run dev

# Production
npm start
```

The server starts on `http://localhost:5000` by default.

---

## Environment Variables

| Variable | Description | Example |
|----------|-------------|---------|
| `MONGO_URI` | MongoDB connection string | `mongodb://localhost:27017/quizapp` |
| `JWT_SECRET` | Secret key for signing JWTs | `a-long-random-string` |
| `JWT_EXPIRES_IN` | Token expiry duration | `7d` |
| `ADMIN_SECRET` | Secret passed at registration to create an admin account | `super-secret-admin-key` |
| `PORT` | HTTP port | `5000` |
| `NODE_ENV` | `development` or `production` | `development` |

### Admin Registration

Pass `adminSecret` in the register request body. If it matches `ADMIN_SECRET`, the user is created with `role: "admin"`. Anyone who omits it (or provides wrong value) gets `role: "user"`.

---

## API Endpoint Reference

### Base URL: `http://localhost:5000/api`

All protected routes require:
```
Authorization: Bearer <jwt_token>
```

---

### Auth

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/auth/register` | ❌ | Register user (pass `adminSecret` to become admin) |
| POST | `/auth/login` | ❌ | Login and receive JWT |
| GET | `/auth/me` | ✅ Any | Get current user profile |

**Register body:**
```json
{
  "name": "Alice",
  "email": "alice@example.com",
  "password": "password123",
  "adminSecret": "optional-admin-secret"
}
```

**Login body:**
```json
{ "email": "alice@example.com", "password": "password123" }
```

---

### Quizzes

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/quizzes` | ✅ Any | List quizzes (admin: all; user: active only). Includes `submissionCount`. |
| GET | `/quizzes/:id` | ✅ Any | Get quiz by ID |
| POST | `/quizzes` | ✅ Admin | Create a new quiz |
| PUT | `/quizzes/:id` | ✅ Admin | Update quiz. **400** if activating with 0 questions. |
| DELETE | `/quizzes/:id` | ✅ Admin | Delete quiz. **409** if submissions exist. |
| PATCH | `/quizzes/:id/deactivate` | ✅ Admin | Set `isActive = false` |
| GET | `/quizzes/:id/submissions` | ✅ Admin | All completed attempts for quiz |

**Create/Update quiz body:**
```json
{
  "title": "JavaScript Fundamentals",
  "description": "Test your JS knowledge",
  "timeLimit": 30,
  "isActive": false
}
```

---

### Questions

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/quizzes/:quizId/questions` | ✅ Any | List questions (admin: with correct answers; user: without) |
| POST | `/quizzes/:quizId/questions` | ✅ Admin | Add question to quiz |
| PUT | `/questions/:id` | ✅ Admin | Edit question |
| DELETE | `/questions/:id` | ✅ Admin | Delete question |

**Create/Update question body:**
```json
{
  "text": "What does `typeof null` return in JavaScript?",
  "options": ["null", "undefined", "object", "string"],
  "correctOptionIndex": 2
}
```

---

### Attempts

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/quizzes/:id/attempts/start` | ✅ User | Start attempt. **409** if already completed. |
| POST | `/attempts/:id/submit` | ✅ User | Submit attempt (partial/empty answers OK). **409** if already submitted. |
| GET | `/attempts/history` | ✅ User | Authenticated user's completed attempt history |

**Submit body (partial answers accepted — missing = null = wrong):**
```json
{
  "answers": [
    { "questionId": "6633abc...", "selectedOptionIndex": 2 },
    { "questionId": "6633abd...", "selectedOptionIndex": null }
  ]
}
```

**Submit response:**
```json
{
  "success": true,
  "data": {
    "_id": "...",
    "quiz": "...",
    "score": 7,
    "totalQuestions": 10,
    "percentage": 70,
    "status": "completed",
    "submittedAt": "2024-01-01T12:00:00.000Z"
  }
}
```

---

### Health Check

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/health` | ❌ | Server liveness check |

---

## Response Shape

**Success:**
```json
{ "success": true, "data": { ... } }
```

**Error:**
```json
{ "success": false, "message": "Human-readable error message" }
```

---

## Project Structure

```
quiz-app-backend/
├── config/           # Database connection
├── controllers/      # Route handlers
├── middleware/       # JWT auth + error handler
├── models/           # Mongoose schemas
├── routes/           # Express routers
├── utils/            # JWT generation helper
├── .env.example      # Environment variable template
├── server.js         # App entry point
└── README.md
```
