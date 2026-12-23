# University Management System Frontend

React application for the University Management System API. The interface
covers authentication, dashboards, users, students, teachers, courses,
enrollments, attendance, and marks.

## Requirements

- Node.js 20 or newer
- npm

## Local setup

Install the frontend dependencies:

```powershell
npm ci
```

By default, the app sends API requests to `http://127.0.0.1:8000`. To use
another backend URL, create a `.env` file in this directory:

```env
VITE_API_BASE_URL=http://127.0.0.1:8000
```

Start the backend separately before using API-backed features. See the
[backend repository](https://github.com/samisyed121/university_management_backend)
for setup instructions.

## Development

```powershell
npm run dev
```

Vite serves the app at <http://localhost:5173>.

## Checks and production build

```powershell
npm run lint
npm run build
```

Preview the production build locally with `npm run preview`.
