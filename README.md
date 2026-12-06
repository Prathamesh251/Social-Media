# Pulse — Social Media Platform

A full-stack MERN social media application featuring a React + Redux Toolkit frontend and a RESTful Express + MongoDB backend.

## Tech Stack

- **Frontend:** React 19, Redux Toolkit, React Router 7, Bootstrap 5, React Icons, Vite
- **Backend:** Node.js, Express 5, Mongoose, MongoDB, dotenv

---

## Folder Structure

```text
Social Media/
├── README.md
├── Backend/
│   ├── config/
│   │   └── env.js              # Centralized & validated environment variables
│   ├── Controller/
│   │   └── postController.js   # Request handlers for posts & comments
│   ├── Model/
│   │   └── Posts.js            # Mongoose schemas (Post, Comment) with virtual `id`
│   ├── router/
│   │   └── postRouter.js       # Express routes mounted at /api/posts
│   ├── utils/
│   │   └── db.js               # MongoDB connection helper
│   ├── .env.example            # Backend environment template
│   ├── .gitignore
│   ├── package.json
│   └── server.js               # Express app entry point, CORS, & error middleware
└── Frontend/
    ├── public/
    │   └── favicon.svg
    ├── src/
    │   ├── components/         # Reusable UI & feature components
    │   ├── config/
    │   │   └── env.js          # Centralized Vite env & API URL constants
    │   ├── routes/
    │   │   ├── App.jsx         # Root layout shell
    │   │   ├── App.css         # Global & theme styles
    │   │   └── loaders.js      # React Router data loaders
    │   ├── store/
    │   │   ├── store.js        # Redux store configuration
    │   │   ├── PostSlice.js    # Posts state & Express API async thunks
    │   │   ├── AuthSlice.js    # Client auth & profile state
    │   │   └── uiSlice.js      # Theme, modals, and toast notifications
    │   └── main.jsx            # App entry & router setup
    ├── .env.example            # Frontend environment template
    ├── .gitignore
    ├── eslint.config.js
    ├── index.html
    ├── package.json
    └── vite.config.js          # Vite config & /api dev proxy
```

---

## Environment Configuration

Never commit `.env` files. Use the provided `.env.example` templates in both workspaces.

### Backend (`Backend/.env`)

Copy `Backend/.env.example` to `Backend/.env`:

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `PORT` | No | `5000` | Port for the Express server |
| `NODE_ENV` | No | `development` | Runtime environment (`development` \| `production`) |
| `MONGO_URI` | **Yes** | — | MongoDB connection string |
| `CORS_ORIGIN` | No | `*` | Allowed origin for CORS (e.g. `http://localhost:5173`) |

### Frontend (`Frontend/.env`)

Copy `Frontend/.env.example` to `Frontend/.env`:

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `VITE_API_BASE_URL` | No | `""` | Empty in dev (uses Vite proxy); set to backend origin in production |
| `VITE_API_PROXY_TARGET` | No | `http://localhost:5000` | Backend URL used by Vite's `/api` dev proxy |

---

## Getting Started

### 1. Start the Backend

```bash
cd Backend
npm install
cp .env.example .env   # Then set MONGO_URI
npm run dev            # Development (nodemon)
# npm start            # Production (node)
```

### 2. Start the Frontend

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

## API Conventions

- **Base Path:** All API routes are prefixed with `/api`.
- **Resource Naming:** Plural, lowercase nouns (`/api/posts`, `/api/posts/:id/comments`).
- **Content Type:** `application/json` for all request and response bodies.
- **Identifiers:** MongoDB `_id` is exposed with a virtual string `id` (`toJSON: { virtuals: true }`). Invalid ObjectIds return `404` cleanly instead of crashing with cast errors.
- **Timestamps:** All posts include `createdAt` and `updatedAt` managed by Mongoose (`timestamps: true`), sorted newest-first (`createdAt: -1`).
- **Error Format:** Errors return an appropriate HTTP status code and a JSON object:
  ```json
  { "message": "Human-readable error description" }
  ```
- **Standard Status Codes:**
  - `200 OK` — Successful read, update, or delete
  - `201 Created` — Resource successfully created
  - `400 Bad Request` — Validation error or missing required fields
  - `404 Not Found` — Resource or route does not exist
  - `500 Internal Server Error` — Unexpected server failure

### Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Health check (`{ status, environment }`) |
| `GET` | `/api/posts` | Fetch all posts sorted by `createdAt` descending |
| `GET` | `/api/posts/:id` | Fetch a single post by ID |
| `POST` | `/api/posts` | Create a new post (`title`, `body`, optional `tags`, `userId`) |
| `PATCH` | `/api/posts/:id` | Partially update a post (`title`, `body`, `tags`, `reactions`, `views`) |
| `DELETE` | `/api/posts/:id` | Delete a post by ID |
| `POST` | `/api/posts/:id/comments` | Add a comment (`body`, optional `user`) to a post |

---

## Architecture & Coding Conventions

- **Backend Layering:** Routes (`router/`) map HTTP verbs to handlers; Controllers (`Controller/`) handle validation, status codes, and persistence; Models (`Model/`) define Mongoose schemas and virtuals; Config (`config/env.js`) validates environment variables at startup.
- **Frontend State & Data:** Async API calls live in Redux Toolkit thunks (`store/PostSlice.js`) using centralized URLs from `src/config/env.js`. Route-level preloading uses React Router loaders (`routes/loaders.js`).
