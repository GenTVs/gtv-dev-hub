# GTV Dev Hub React Frontend

This folder contains the React + Vite frontend for GTV Dev Hub.

## Features

- React component architecture
- HashRouter navigation
- Project overview, listing, and detail pages
- Search and status filters
- Create and edit project modals
- Persistent CRUD through the Express API
- Loading, error, and Retry states
- Human-readable project timestamps
- Configurable backend URL through Vite environment variables

## Development

```cmd
npm install
npm run dev
```

The frontend requires the GTV Dev Hub backend API.

Create `.env.development` when needed:

```env
VITE_API_BASE_URL=http://localhost:3000/api
```

## Production Build

```cmd
npm run build
```