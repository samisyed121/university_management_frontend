# University Management System - Frontend

React frontend for the University Management System. It provides the user
interface for authentication, the admin dashboard, users, students, teachers,
courses, enrollments, attendance, and marks.

Backend repository:
<https://github.com/samisyed121/university_management_backend>

## Features

- Login and registration
- Protected admin routes
- Dashboard statistics
- CRUD interfaces for users, students, and teachers
- Course and enrollment management
- Attendance tracking
- Marks management
- Search, pagination, dialogs, loading states, and toast notifications

## Technology stack

- React 19
- React Router 7
- Vite 8
- Axios
- Tailwind CSS 4
- ESLint 10

## Requirements

- Node.js 20 or newer
- npm
- The backend API running locally or a deployed API URL

## Setup

Open a terminal in this repository and install the locked dependencies:

```powershell
npm ci
```

Copy the example environment file:

```powershell
Copy-Item .env.example .env
```

Set the API URL in `.env`:

```env
VITE_API_BASE_URL=http://127.0.0.1:8000
```

`VITE_API_BASE_URL` is optional locally because the app defaults to
`http://127.0.0.1:8000`.

## Run locally

Start the backend first:

```powershell
cd ..\university_management_backend
.\.venv\Scripts\Activate.ps1
uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

Then start the frontend in a separate terminal:

```powershell
npm run dev
```

Vite serves the app at <http://localhost:5173>.

## Available scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Vite development server |
| `npm run lint` | Run ESLint |
| `npm run build` | Create a production build in `dist/` |
| `npm run preview` | Preview the production build locally |

## Project structure

```text
frontend/
├── public/             # Static public assets
└── src/
    ├── components/     # Reusable UI components
    ├── context/        # Authentication and toast state
    ├── hooks/          # Shared React hooks
    ├── layouts/        # Page layouts
    ├── pages/          # Feature screens and routes
    ├── services/       # Axios API and endpoint services
    └── utils/          # Shared helper functions
```

## Quality checks

Run these before committing or deploying:

```powershell
npm run lint
npm run build
```
