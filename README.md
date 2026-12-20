# TrackDesk — Sprint & Bug Issue Tracker

A lean, production-style Sprint & Bug Issue Tracker REST API and dark-mode single-page dashboard built with Node.js, Express, MongoDB, Mongoose, and JWT authentication.

## Features

- **JWT Authentication & 1-Click Demo Workspace**: Register/login with hashed passwords (`bcryptjs`) or launch a pre-seeded demo account (`demo@trackdesk.dev` with 6 engineering bug tickets) via `POST /api/v1/auth/demo`.
- **Strict Ownership Isolation**: Every read, update, and delete query filters by both `_id` and `createdBy` (`req.user.userId`) to prevent horizontal privilege escalation (IDOR).
- **Rich Querying & Aggregation**:
  - Case-insensitive search across `title` and `project`
  - Filter by `status` (`open`, `in-progress`, `resolved`) and `priority` (`low`, `medium`, `high`, `critical`)
  - Sort by `latest`, `oldest`, or logical `priority` severity (`critical` > `high` > `medium` > `low`)
  - Pagination (`page`, `limit`) and per-status summary counts (`statusCounts`)
  - Compound MongoDB index `{ createdBy: 1, status: 1 }`
- **Production Security & Diagnostics**: `helmet`, `cors`, `express-rate-limit`, centralized error handling, and `GET /health` liveness endpoint.
- **Interactive Swagger UI & Dark-Mode Dashboard**: OpenAPI 3.0 docs at `/api-docs` and a zero-build Tailwind CSS + vanilla JS SPA at `/`.

## Tech Stack

- **Runtime & Framework**: Node.js, Express 4
- **Database & ODM**: MongoDB, Mongoose 8
- **Auth & Security**: JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, `helmet`, `cors`, `express-rate-limit`
- **API Docs**: `swagger-ui-express`, `yamljs` (OpenAPI 3.0)
- **Frontend**: Vanilla JavaScript + Tailwind CSS CDN (`public/index.html`)

## API Endpoints

### System
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | Public | Service health check (`{ status: "ok" }`) |
| `GET` | `/api-docs` | Public | Interactive Swagger UI documentation |

### Auth
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/register` | Public | Register a new user and issue JWT |
| `POST` | `/api/v1/auth/login` | Public | Authenticate user and issue JWT |
| `POST` | `/api/v1/auth/demo` | Public | Auto-create/login `demo@trackdesk.dev` with 6 seeded issues |

### Issues
All `/api/v1/issues` routes require `Authorization: Bearer <token>`.

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/v1/issues` | List user's issues with `search`, `status`, `priority`, `sort`, `page`, `limit`, and `statusCounts` |
| `POST` | `/api/v1/issues` | Create a new issue (`title`, `project`, `description`, `priority`, `status`) |
| `GET` | `/api/v1/issues/:id` | Fetch a single issue owned by the authenticated user |
| `PATCH` | `/api/v1/issues/:id` | Update issue fields owned by the authenticated user |
| `DELETE` | `/api/v1/issues/:id` | Delete an issue owned by the authenticated user |

## Local Setup

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Configure environment variables**

   Copy `.env.example` to `.env` and fill in your MongoDB connection string and JWT secret:

   ```bash
   cp .env.example .env
   ```

   Required variables:
   - `PORT` (default `5000`)
   - `MONGO_URI` (MongoDB Atlas or local MongoDB URI)
   - `JWT_SECRET` (random secret string for signing JWTs)
   - `JWT_LIFETIME` (e.g. `30d`)

3. **Start the server**

   ```bash
   npm start
   ```

   Open `http://localhost:5000` for the TrackDesk dashboard and `http://localhost:5000/api-docs` for Swagger UI.
