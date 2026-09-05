# GTV Dev Hub

GTV Dev Hub is a GitHub-inspired developer dashboard for managing GTV Community projects, bots, tools, and experiments.

The project began as a Vanilla JavaScript prototype, was rebuilt with React and Vite, upgraded with React Router, and now includes a persistent Express and SQLite backend.

## Current Status

**Phase 5 is complete.**

GTV Dev Hub now supports authenticated users, persistent login, project ownership, Public and Private projects, and owner-only project modification.

## Features

### React Frontend

- React + Vite component architecture
- `HashRouter` navigation
- Overview, projects, project detail, stars, settings, profile, and 404 routes
- Project search and status filters
- Create and edit project modals
- Persistent create, read, update, and delete operations
- Loading, backend-error, and Retry states
- Human-readable project timestamps
- Responsive desktop and mobile layouts
- Configurable API URL through Vite environment variables

### Express Backend

- Node.js and Express REST API
- SQLite database using `node:sqlite`
- Automatic database and table initialization
- Reusable database seed script
- Prepared SQLite statements
- Project data validation
- CORS support
- Modular project routes
- JSON 404 responses
- Malformed JSON and global server error handling

### Authentication and Ownership

- User registration and login
- Secure password hashing with scrypt
- JWT authentication
- Persistent frontend login
- Protected profile route
- User-owned projects
- Public and Private project visibility
- Owner-only project updates and deletion
- Legacy projects preserved as read-only data

## Frontend Routes

| Route | Description |
| --- | --- |
| `/#/overview` | Main dashboard |
| `/#/projects` | Searchable and filterable project list |
| `/#/project/:projectId` | Individual project details |
| `/#/stars` | Starred projects placeholder |
| `/#/settings` | Settings placeholder |
| `/#/profile` | Profile placeholder |

## REST API

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Check API health |
| `GET` | `/api/projects` | Retrieve all projects |
| `GET` | `/api/projects/:projectId` | Retrieve one project |
| `POST` | `/api/projects` | Create a project |
| `PUT` | `/api/projects/:projectId` | Update a project |
| `DELETE` | `/api/projects/:projectId` | Delete a project |
| `POST` | `/api/auth/register` | Register a user |
| `POST` | `/api/auth/login` | Log in |
| `GET` | `/api/auth/me` | Retrieve the authenticated user |

## Project Structure

```text
gtv-dev-hub/
├── react-version/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   └── utils/
│   ├── .env.example
│   └── package.json
├── server/
│   ├── data/
│   ├── src/
│   │   ├── routes/
│   │   │   └── projectsRoutes.js
│   │   ├── database.js
│   │   ├── seed.js
│   │   └── server.js
│   └── package.json
├── src/
└── README.md
```

The original Vanilla JavaScript version remains in the repository root, while the current React application is inside `react-version/`.

## Getting Started

The project was developed with Node.js `v24.3.0`. Use a recent Node.js version that supports `node:sqlite`.

### 1. Clone the Repository

```cmd
git clone https://github.com/GenTVs/gtv-dev-hub.git
cd gtv-dev-hub
```

### 2. Start the Backend

```cmd
cd server
npm install
npm run seed
npm run dev
```

The API runs at:

```text
http://localhost:3000
```

### 3. Start the React Frontend

Open a second terminal from the repository root:

```cmd
cd react-version
npm install
copy .env.example .env.development
npm run dev
```

The frontend normally runs at:

```text
http://localhost:5173
```

The local environment file should contain:

```env
VITE_API_BASE_URL=http://localhost:3000/api
```

## Available Scripts

### Backend

| Command | Description |
| --- | --- |
| `npm run dev` | Start the API with automatic restart |
| `npm start` | Start the API normally |
| `npm run seed` | Insert the starter projects into an empty database |
| `npm test` | Run the automated API test suite |

### React Frontend

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite development server |
| `npm run build` | Create a production build |
| `npm run preview` | Preview the production build locally |

## Automated Testing

The Express API includes automated integration tests using Node.js's built-in test runner, Supertest, and an isolated in-memory SQLite database.

The test suite covers:

- API health checks
- Project listing and retrieval
- Missing and invalid project IDs
- Unknown API routes
- Project validation
- Full create, read, update, and delete lifecycle
- Malformed JSON requests
- Invalid status and visibility values
- Invalid star and fork counts
- Authentication lifecycle
- Registration validation
- Login validation
- Project ownership
- Private prject visibility
- Unauthorized project mutations
- Legacy project protection
- Password-hash response protection

Run the test suite from the `server/` folder:

```cmd
npm test
```

## Project Evolution

- **Phase 1** - Vanilla JavaScript frontend prototype
- **Phase 2** - Vanilla JavaScript architecture refactor
- **Phase 3** - React + Vite rebuild
- **Phase 4A** - React Router and HashRouter upgrade
- **Phase 4B** - Express REST API, SQLite database, and persistent frontend CRUD
- **Phase 4C** - Automated REST API testing with `node:test`, Supertest, and in-memory SQLite
- **Phase 5** - Authentication, persistent user sessions, project ownership, and Private/Public permissions

## Possible Next Steps

- Automated frontend tests
- PostgreSQL migration
- Backend and frontend deployment
- Improved form validation and notifications