# GTV Dev Hub 1.0.0

**Classic Core / Final feature release**
Feature development is frozen. Maintenance is limited to critical bug fixes.

GTV Dev Hub is a small educational dashboard built with React, Vite, React Router (HashRouter), Express and SQLite. The active application lives in `react-version/` and `server/`. The root HTML, vanilla JavaScript in `src/` and `reference/` are retained for project history and have no role in the release build.

## Run locally

Use Node.js 24 (verified on 24.8.0) and npm. Node may warn that the built-in SQLite module is experimental. From the repository root, open two terminals.

### API

```sh
cd server
npm ci
```

Copy `.env.example` to `.env.development` only if you do not already have local configuration. Set `JWT_SECRET` to a unique random secret of at least 32 characters using a password manager. Keep it private and stable. Startup requires this value. The token lifetime defaults to seven days and can be set with `JWT_EXPIRES_IN`.

```sh
npm run dev
```

The default health endpoint is [localhost:3000/api/health](http://localhost:3000/api/health). Use `npm start` for normal startup without watch mode. Set `PORT` to override the port.

SQLite opens `server/data/gtv-dev-hub.db` by default. An optional `DATABASE_PATH` overrides the file relative to the server working directory. Back up an existing file with the server stopped before upgrading. Startup applies additive migrations in a transaction. No reset is needed.

Optional `npm run seed` inserts legacy examples only when the project table is empty. It reads the same local configuration. Ownerless private examples stay hidden.

### Frontend

```sh
cd react-version
npm ci
npm run dev
```

Open [localhost:5173](http://localhost:5173) or the URL printed by Vite. The default API base is `http://localhost:3000/api`. To change it, set `VITE_API_BASE_URL` in the frontend's ignored `.env.development` or in the build environment. Include `/api` and omit the trailing slash. Vite variables are public browser configuration. Never put secrets there.

## Using Classic Core

- Explore projects by name, owner, description or language. Press Enter to search and filter by status.
- Register or log in with a username or email. Profile lists your projects and links to Stars. Logout clears the browser session.
- Create a project with a language, description, status, visibility and plain-text README. Use its detail page to edit. Delete from a project card after confirmation.
- Star or unstar from project details. A fork creates an independent owned copy of the metadata and README with a fresh main branch. The initial visibility matches the source.
- Open the records panel on a project to read issues, branches, commit history, pull requests and releases. Refresh records for changes by other users.
- The dashboard shows up to 12 recent events for projects visible to you. Deleting a project removes its records and activity. Copies retain their content and lose the parent link.

### Access and data model

| Action | Access |
| --- | --- |
| Read projects and records | Everyone for public projects, owner only for private projects |
| Star and fork | Signed-in readers, including readers of public legacy projects |
| Open issues and comment | Signed-in readers of owned projects |
| Close or reopen issues | Issue author or project owner |
| Edit, delete, manage branches, record commits, manage pull requests and publish tags | Project owner only |

Public legacy projects are read-only. Ownerless private rows remain stored and inaccessible. Hidden projects return 404. Public forks remain independent if the source later becomes private. Fork counts and parent links respect current visibility.

The migration adds `readme` and nullable `parent_id` to projects. Existing manual star and fork values remain stored for compatibility. Display counts come from unique user/project pairs in `stars` and visible child projects. Other tables are `issues`, `comments`, `branches`, `commits`, `pulls`, `releases` and `activity`.

Each project receives a protected `main` branch. Branches used by open requests must be kept until those requests close or merge. Commit records retain branch names after branch deletion. Pull requests use two distinct branches of the same project. Merge records one target-branch commit in the same transaction. Closed and merged requests are final. Release tags are unique per project.

## REST reference

All paths below are relative to `/api`. Send JSON and use the Bearer authorization header for authenticated requests. Responses never include password hashes. The JSON request limit is 100 KB.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/health` | Health check |
| POST | `/auth/register`, `/auth/login` | Create a session |
| GET | `/auth/me` | Current account |
| GET, POST | `/projects` | Visible projects or create |
| GET, PUT, DELETE | `/projects/:id` | Read, update or delete |
| GET | `/projects/activity` | Recent visible events |

The remaining routes are relative to `/api/projects/:id`.

| Method | Path | Purpose |
| --- | --- | --- |
| PUT, DELETE | `/star` | Star or unstar |
| POST | `/fork` | Create a copy |
| GET | `/workspace` | All project records |
| POST | `/issues`, `/issues/:number/comments` | Open issue or comment |
| PATCH | `/issues/:number` | Set state to open or closed |
| POST, DELETE | `/branches`, `/branches/:number` | Create or delete a branch |
| POST | `/commits` | Record branch and message |
| POST, PATCH | `/pulls`, `/pulls/:number` | Open a request or set state to merged or closed |
| POST | `/releases` | Publish tag, title and notes |

## Verification

From the repository root after installing both packages, run the following commands.

```sh
npm --prefix server test
npm --prefix react-version test
npm --prefix react-version run lint
npm --prefix react-version run build
git diff --check
```

Backend tests use Node's test runner, Supertest and isolated in-memory databases. Frontend tests use Vitest, jsdom, React Testing Library, jest-dom and user-event. The production output is `react-version/dist/`. Run `npm --prefix react-version run preview` with the API running to review it.

## Boundaries

This is a local educational application. JWTs are stored in browser local storage and signed using HS256. Passwords use scrypt. Logout removes the local token. A previously issued token remains valid until expiry. The development API permits cross-origin requests. Use trusted local environments.

Projects and their records load without pagination. The application models collaboration with database records only. It has no Git transport, file storage, source merge engine, binary releases, external GitHub dependency or AI integration.
