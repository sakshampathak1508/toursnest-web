# Tours Nest Web

Next.js frontend for **Tours Nest** — auth, trips, itinerary, expenses, stays, documents, profile, notifications.

## Stack

- Next.js 14 (App Router) + TypeScript
- Tailwind CSS
- TanStack Query + Zustand
- react-hook-form + Zod

## Quick start

```bash
cp .env.example .env.local
npm install
npm run dev
```

App: http://localhost:3000  
API (default): http://localhost:8000/api/v1

Ensure the backend is running (`make up` in `toursnest-backend`).

## Pages

- `/` landing
- `/signup`, `/login`, `/verify-email`, `/forgot-password`, `/reset-password`
- `/dashboard` — My Trips, create, join by code
- `/explore` — public trips + request/join
- `/trips/[id]` — overview, itinerary, expenses, stays, documents
- `/trips/new` — create trip
- `/join/[token]` — invite landing
- `/profile` — account settings
- `/notifications` — in-app alerts
