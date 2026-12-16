# Qonvo — Social Media Platform

*Say more. Scroll less.*

A full-stack social media platform built with **React 19 + Redux Toolkit** on the frontend and **Express 5 + PostgreSQL (Prisma ORM v8) + Redis + Socket.IO + Cloudinary** on the backend.

---

## Features

- **Authentication & Security:** JWT access & refresh token rotation (`httpOnly` cookies), Argon2 password hashing, email verification codes, password reset & change-password flows, and Redis-backed rate limiting.
- **Posts, Media & Interactions:** Create/edit/delete posts with multi-image & video uploads (Cloudinary + Multer), reactions (like/dislike), bookmarks, comments, tags, and search.
- **Real-Time Notifications:** Socket.IO with JWT handshake authentication, live notification bell & unread badge, PostgreSQL persistence, mark-as-read / mark-all-read, and click-to-highlight routing.
- **Direct Messaging:** Real-time 1:1 conversations over Socket.IO with media sharing, shared media gallery, cursor pagination, and real-time message deletion.
- **Communities & Moderation:** Create/join/leave communities, pin posts, manage member roles, and submit/resolve content reports.
- **Privacy & Settings:** Dedicated `/settings` page for security, privacy preferences (`isPrivate`, `showOnlineStatus`, `allowDmsFrom`), user blocking/unblocking, and light/dark theme switching.

---

## Tech Stack

- **Frontend:** React 19, Redux Toolkit, React Router 7, Bootstrap 5, React Icons, Socket.IO Client, Vite 8
- **Backend:** Node.js (ESM), Express 5, Prisma ORM v8 (`@prisma/client` / `@prisma/orm-postgres`), PostgreSQL, Redis (`ioredis`), Socket.IO 4, Cloudinary, Multer, Argon2, JWT (`jsonwebtoken`), Zod, Pino, `express-rate-limit` + `rate-limit-redis`

---

## Folder Structure

```text
Social Media/
├── README.md
├── Backend/
│   ├── config/
│   │   ├── cloudinary.js       # Cloudinary SDK configuration
│   │   ├── env.js              # Centralized & validated environment variables
│   │   ├── logger.js           # Pino structured logger
│   │   ├── redis.js            # Redis client & connection helper
│   │   └── socket.js           # Socket.IO server, JWT auth middleware & user rooms
│   ├── Controller/
│   │   ├── authController.js
│   │   ├── communityController.js
│   │   ├── messageController.js
│   │   ├── notificationController.js
│   │   ├── postController.js
│   │   ├── reportController.js
│   │   └── userController.js
│   ├── middleware/
│   │   ├── authMiddleware.js   # requireAuth / optionalAuth JWT verification
│   │   ├── errorHandler.js     # AppError & global Express error handler
│   │   ├── ratelimiter.js      # Redis-backed API & auth rate limiters
│   │   ├── uploadMiddleware.js # Multer memory storage & file filtering
│   │   └── validate.js         # Zod request validation middleware
│   ├── migrations/             # Prisma database migrations
│   ├── router/
│   │   ├── authRouter.js       # /api/auth
│   │   ├── communityRouter.js  # /api/communities
│   │   ├── healthRouter.js     # /api/health
│   │   ├── messageRouter.js    # /api/conversations
│   │   ├── notificationRouter.js # /api/notifications
│   │   ├── postRouter.js       # /api/posts
│   │   ├── reportRouter.js     # /api/reports
│   │   ├── uploadRouter.js     # /api/upload
│   │   └── userRouter.js       # /api/users
│   ├── src/prisma/
│   │   ├── contract.prisma     # Prisma 8 schema contract
│   │   └── db.js               # Prisma ORM + pg pool instance
│   ├── utils/                  # Cloudinary upload, notification & token helpers
│   ├── validators/             # Zod schemas
│   ├── .env.example
│   ├── prisma.config.js
│   ├── package.json
│   └── server.js               # Express + HTTP + Socket.IO entry point
└── Frontend/
    ├── public/
    │   ├── qonvo-app-icon.svg
    │   └── qonvo-logo.svg
    ├── src/
    │   ├── components/         # Feed, PostDetails, Messages, Communities, Profile, Settings, NotificationBell, etc.
    │   ├── config/
    │   │   └── env.js          # Centralized Vite env & API URL constants
    │   ├── routes/
    │   │   ├── App.jsx         # Root layout shell & navigation
    │   │   ├── App.css         # Light & dark theme variables & styles
    │   │   └── loaders.js      # React Router data loaders
    │   ├── store/
    │   │   ├── store.js        # Redux store configuration
    │   │   ├── PostSlice.js    # Posts state & async thunks
    │   │   ├── AuthSlice.js    # Auth & user state
    │   │   └── uiSlice.js      # Theme, modals & toast state
    │   └── main.jsx            # App entry & browser router
    ├── .env.example
    ├── index.html
    ├── package.json
    └── vite.config.js          # Vite config with /api & /socket.io dev proxies
```

---

## Environment Configuration

Never commit `.env` files. Copy the `.env.example` templates in both workspaces.

### Backend (`Backend/.env`)

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `PORT` | No | `5000` | Port for the HTTP & Socket.IO server |
| `NODE_ENV` | No | `development` | Runtime environment (`development` \| `production`) |
| `DATABASE_URL` | **Yes** | — | PostgreSQL connection string |
| `CORS_ORIGIN` | No | `http://localhost:5173` | Allowed origin for CORS & Socket.IO |
| `JWT_ACCESS_SECRET` | **Yes** (prod) | dev fallback | Secret for signing access JWTs |
| `JWT_REFRESH_SECRET` | **Yes** (prod) | dev fallback | Secret for signing refresh JWTs |
| `ACCESS_TOKEN_EXPIRES_IN` | No | `15m` | Access token lifetime |
| `REFRESH_TOKEN_EXPIRES_DAYS` | No | `7` | Refresh token lifetime in days |
| `CLOUDINARY_CLOUD_NAME` | For uploads | `""` | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | For uploads | `""` | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | For uploads | `""` | Cloudinary API secret |
| `REDIS_URL` | No | `redis://localhost:6379` | Redis connection URL (caching & rate limiting) |

### Frontend (`Frontend/.env`)

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `VITE_API_BASE_URL` | No | `""` | Empty in dev (uses Vite proxy); set to backend origin in production |
| `VITE_API_PROXY_TARGET` | No | `http://localhost:5000` | Backend URL used by Vite's `/api` and `/socket.io` dev proxies |

---

## Getting Started

### Prerequisites
- Node.js (v20+ recommended)
- PostgreSQL
- Redis (optional for basic dev, recommended for rate limiting & verification/reset codes)
- Cloudinary account (for image/video uploads)

### 1. Setup & Start the Backend

```bash
cd Backend
npm install
cp .env.example .env   # Configure DATABASE_URL, JWT secrets, Cloudinary, and Redis

# Generate Prisma contract & run PostgreSQL migrations
npm run contract:emit
npm run db:migrate

npm run dev            # Development (nodemon)
# npm start            # Production (node)
```

### 2. Setup & Start the Frontend

```bash
cd Frontend
npm install
cp .env.example .env   # Optional in local dev
npm run dev
```

### Production Build & Lint

```bash
cd Frontend
npm run lint
npm run build
```

---

## API Overview

All API routes are prefixed with `/api`. Errors return `{ "message": "..." }` with standard HTTP status codes (`400`, `401`, `403`, `404`, `429`, `500`).

| Group | Base Path | Key Endpoints |
| --- | --- | --- |
| **Health** | `/api/health` | `GET /` |
| **Auth** | `/api/auth` | `POST /register`, `POST /login`, `POST /refresh`, `POST /logout`, `GET /me`, `POST /change-password`, `POST /send-verification`, `POST /verify-email`, `POST /forgot-password`, `POST /reset-password` |
| **Posts** | `/api/posts` | `GET /`, `GET /:id`, `POST /`, `PATCH /:id`, `DELETE /:id`, `PATCH /:id/stats`, `GET /:id/likes`, `POST /:id/react`, `POST /:id/bookmark`, `POST /:id/comments`, `DELETE /:id/comments/:commentId` |
| **Users** | `/api/users` | `GET /search`, `GET /me/activity`, `GET /me/settings`, `PATCH /me/settings`, `GET /me/blocked`, `PATCH /me`, `GET /:username`, `GET /:username/followers`, `GET /:username/following`, `POST/DELETE /:id/follow`, `POST/DELETE /:id/block` |
| **Upload** | `/api/upload` | `POST /` (single image/video), `POST /avatar` (profile picture), `POST /multiple` (up to 35 media files) |
| **Notifications** | `/api/notifications` | `GET /` (paginated), `PATCH /read-all`, `PATCH /:id/read` |
| **Messages** | `/api/conversations` | `GET /`, `POST /`, `GET /:id/messages` (cursor-paginated), `POST /:id/messages`, `DELETE /:id/messages/:messageId` |
| **Communities** | `/api/communities` | `GET /`, `POST /`, `GET /:slug`, `PATCH /:slug`, `GET /:slug/posts`, `GET /:slug/members`, `POST /:slug/join`, `DELETE /:slug/leave`, `PATCH /:slug/posts/:postId/pin`, `DELETE /:slug/posts/:postId`, `PATCH/DELETE /:slug/members/:userId` |
| **Reports** | `/api/reports` | `POST /`, `GET /community/:slug`, `PATCH /:id` |
