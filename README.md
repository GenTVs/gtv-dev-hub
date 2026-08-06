## Phase 3 Features

Phase 3 rebuilds the GTV Dev Hub frontend using React and Vite.

- React + Vite project setup
- Component-based structure
- Navbar, sidebar, content, and activity panel components
- Project cards rendered with `.map()`
- React state using `useState`
- LocalStorage persistence using `useEffect`
- Create project modal
- Edit project modal
- Delete project feature
- Search and status filter system
- Search result title and clear search button
- Project detail view
- Basic page navigation using React state
- Search bar only appears on the Projects page
- Responsive mobile layout

## Current Status

Phase 3 React + Vite rebuild checkpoint is complete.

## Next Phase

Phase 4 should continue in a new chat and focus on either:

- React Router and cleaner routing
- Backend API with Node.js / Express
- Database with SQLite or PostgreSQL
- Authentication and user accounts
- Real project/repository data system

## Phase 4A Features

Phase 4A upgrades the React version with React Router.

- Installed React Router
- Added `HashRouter` for GitHub Pages-friendly routing
- Replaced state-based page navigation with real routes
- Added route URLs:
	- `/#/overview`
	- `/#/projects`
	- `/#/project/:projectId`
	- `/#/stars`
	- `/#/settings`
	- `/#/profile`
- Updated navbar links with `NavLink`
- Updated sidebar links with `NavLink`
- Added project detail route using URL parameters
- Added 404 fallback route
- Extracted page components into `src/pages/`
- Cleaned `App.jsx`
- Verified production build with `npm run build`

## Phase 4A Status

Phase 4A React Router upgrade is complete.

## Next Phase

Phase 4B will focus on adding a backend API and database.

Possible stack:

- Node.js
- Express
- SQLite first
- PostgreSQL later
- REST API routes
- Real project data from a database

## Phase 4B Features

Phase 4B adds a persistent backend API and SQLite database to the React application.

- Added a Node.js and Express backend inside `server/`
- Added a file-backed SQLite database using `node:sqlite`
- Added automatic database and `projects` table initialization
- Added a reusable database seed script
- Added REST API project routes
- Added project data validation
- Added prepared SQLite statements
- Added CORS support for the React frontend
- Added JSON responses for unknown API routes
- Added global handling for malformed JSON and unexpected server errors
- Moved project routes into `src/routes/projectsRoutes.js`
- Connected the React frontend to the backend API
- Replaced project mock data and LocalStorage persistence with SQLite
- Connected create, read, update, and delete operations
- Added loading, backend-error, and Retry states
- Added human-readable project timestamps
- Added Vite environment-variable support for the API URL

## Phase 4B REST API

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Check API health |
| `GET` | `/api/projects` | Retrieve all projects |
| `GET` | `/api/projects/:projectId` | Retrieve one project |
| `POST` | `/api/projects` | Create a project |
| `PUT` | `/api/projects/:projectId` | Update a project |
| `DELETE` | `/api/projects/:projectId` | Delete a project |

## Phase 4B Project Structure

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