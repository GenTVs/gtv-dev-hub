# GTV Dev Hub frontend 1.0.0

The React and Vite client uses HashRouter and the local Express API. See the [root setup guide](../README.md) for the backend and release scope.

Use Node.js 24. From this directory run `npm ci` and `npm run dev`. Start the API separately. The default base is `http://localhost:3000/api`. To override it, set `VITE_API_BASE_URL` in `.env.development` or at build time. Vite variables are public.

- `npm test` runs Vitest and Testing Library in jsdom.
- `npm run lint` checks the frontend with ESLint.
- `npm run build` writes the production client to `dist/`.
- `npm run preview` serves that build locally.

Routes include `/#/overview`, `/#/projects`, `/#/project/:projectId`, `/#/login` and `/#/register`. Profile and Stars require a session. Project details include the README and collaboration records.
