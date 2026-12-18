# Incident Tracker

A full-stack MERN application for DevOps and engineering teams to track monitored **services**, **deployments**, and **incidents** in one place—from recording releases and triaging outages to tracking resolution timestamps.

---

## Features

- **Services**: Create, list (paginated), edit, and delete monitored services with owner, environment (`development`, `staging`, `production`), and operational status (`operational`, `degraded`, `down`). Prevents deleting a service with `409 Conflict` if incidents or deployments still reference it.
- **Incidents**: Create, list (paginated), edit, and delete incidents; filter by `status`, `severity`, and `service`; update status inline via a quick-status control (`PATCH /api/incidents/:id/status`). Mongoose hooks automatically set `resolvedAt` when `status` becomes `resolved` and clear it when reopened, while ignoring client-supplied `resolvedAt`.
- **Deployments**: Record deployments (`version`, `environment`, `status`, `deployedBy`, `notes`) linked to a service, and view a paginated deployment history filterable by service.
- **Dashboard**: Home view (`/`) displaying incident counts grouped by status and severity alongside the 5 most recent incidents and 5 most recent deployments.
- **Validation & Error Handling**: Client-side required checks paired with Mongoose schema validation, `:id` ObjectId parameter validation (`400`), referenced-service existence checks (`404`), duplicate-key handling (`409`), and a consistent `{ success: false, message, errors? }` error response shape.

---

## Tech Stack

- **Backend**: Node.js, Express `5.1.0` (CommonJS), Mongoose `8.19.1`, `cors`, `dotenv`
- **Frontend**: React `19.1.1`, React Router (`react-router-dom`), Vite `7.1.7`, plain CSS
- **Testing**: Jest `30.5.2`, Supertest `7.3.2`, `mongodb-memory-server` `12.0.0`

---

## Architecture

```text
server/
├── src/
│   ├── config/db.js                # MongoDB connection via MONGO_URI
│   ├── models/                     # Mongoose schemas & hooks (Service, Incident, Deployment)
│   ├── controllers/                # Request handlers & business logic
│   ├── routes/                     # Express routers mounted under /api
│   ├── middleware/                 # validateObjectId, notFound, errorHandler
│   ├── utils/                      # AppError, parsePagination
│   ├── app.js                      # Express app setup & middleware wiring
│   └── server.js                   # Env loading, DB connection, HTTP server start
└── tests/                          # Jest + Supertest API suites (in-memory MongoDB)

client/
├── vite.config.js                  # Dev proxy (/api -> http://localhost:5000)
└── src/
    ├── api/                        # apiClient.js + servicesApi, incidentsApi, deploymentsApi
    ├── components/                 # Layout, Spinner, ErrorMessage, Pagination, StatusBadge
    ├── hooks/useFetch.js           # Data fetching hook with loading/error/refetch
    ├── pages/                      # DashboardPage, IncidentsPage, ServicesPage, DeploymentsPage
    └── App.jsx                     # BrowserRouter route definitions
```

**Request flow:** React pages call resource helpers in `client/src/api/`, which send `fetch` requests through `apiClient.js` (proxied from `/api` to `http://localhost:5000` in dev) to Express routers in `server/src/routes/`. Routes validate `:id` params via `validateObjectId` and delegate to controllers, which query Mongoose models and return JSON. Any thrown `AppError`, Mongoose `ValidationError`/`CastError`, or duplicate-key error (`11000`) is caught by Express 5 and formatted by the central `errorHandler` middleware.

---

## API Endpoints

All endpoints are mounted under `/api`:

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Health check (`{ status: "ok" }`) |
| `POST` | `/api/services` | Create a service |
| `GET` | `/api/services` | List services (paginated `?page=&limit=`) |
| `GET` | `/api/services/:id` | Get a service by ID |
| `PUT` | `/api/services/:id` | Update a service |
| `DELETE` | `/api/services/:id` | Delete a service (`409` if in use) |
| `GET` | `/api/incidents/stats` | Incident counts grouped by `status` and `severity` |
| `POST` | `/api/incidents` | Create an incident (verifies service exists) |
| `GET` | `/api/incidents` | List incidents (`?status=&severity=&service=&page=&limit=`) |
| `GET` | `/api/incidents/:id` | Get an incident by ID |
| `PUT` | `/api/incidents/:id` | Update an incident |
| `PATCH` | `/api/incidents/:id/status` | Update incident status (`resolvedAt` managed by hooks) |
| `DELETE` | `/api/incidents/:id` | Delete an incident |
| `POST` | `/api/deployments` | Record a deployment (verifies service exists) |
| `GET` | `/api/deployments` | List deployments (`?service=&page=&limit=`) |
| `GET` | `/api/deployments/:id` | Get a deployment by ID |
| `DELETE` | `/api/deployments/:id` | Delete a deployment |

---

## Setup & Installation

**Prerequisites:** Node.js (v18+ recommended for Express 5) and a MongoDB connection string (local MongoDB or MongoDB Atlas).

```bash
git clone https://github.com/mohammadmemon7/incident-tracker.git
cd incident-tracker

npm --prefix server install
npm --prefix client install
```

Create `server/.env` from `server/.env.example`:

```bash
cp server/.env.example server/.env
```

Edit `server/.env`:
- `PORT`: Port the Express server listens on (defaults to `5000`; matches the Vite proxy target in `client/vite.config.js`).
- `MONGO_URI`: MongoDB connection URI (e.g., `mongodb://127.0.0.1:27017/incident-tracker` or an Atlas `mongodb+srv://` URI).

---

## Running the App

Start the backend and frontend in separate terminals from the repository root:

```bash
# Terminal 1 — Backend (http://localhost:5000)
npm --prefix server run dev

# Terminal 2 — Frontend (http://localhost:5173)
npm --prefix client run dev
```

Open **http://localhost:5173** in your browser. Vite proxies `/api/*` requests to `http://localhost:5000`.

---

## Running Tests

```bash
npm --prefix server test
```

The Jest + Supertest suite uses `mongodb-memory-server`, so tests run against an isolated in-memory MongoDB instance and never touch your configured development database.

---

## Screenshots

### Dashboard
![Dashboard](docs/screenshots/Screenshot%202026-12-18%20105854.png)

### Incidents
![Incidents](docs/screenshots/Screenshot%202026-12-18%20105906.png)

### Services
![Services](docs/screenshots/Screenshot%202026-12-18%20105913.png)

### Deployments
![Deployments](docs/screenshots/Screenshot%202026-12-18%20105922.png)

---

## AI Development Experience

TODO: to be filled by the author

---

## Known Limitations

- **No authentication or authorization**: All API routes and UI pages are open without user login or role checks.
- **No deployment edit**: deployments can be created, filtered and deleted, but there is no `PUT /api/deployments/:id` endpoint or edit UI.
- **Service dropdown cap**: Service dropdowns on `IncidentsPage` and `DeploymentsPage` fetch `limit=50` (the backend's max page size), so only the 50 newest services appear if more exist.
- **Browser `window.confirm` for deletes**: deleting a service, incident or deployment uses `window.confirm` instead of a custom confirmation modal.
- **Dev-only API proxy**: The `/api` proxy in `client/vite.config.js` applies only to `vite dev`; `vite preview` or static production hosting requires a reverse proxy or serving the built client from Express.
