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