# QueryMind — frontend

A full-screen AI data analyst workspace for asking a live SQLite database
questions in plain English. The Next.js app proxies chat and health requests to
the Express agent in the project root, so the bearer token never reaches the
browser.

## Workspace

- **Sidebar** — new question, recent questions, schema explorer, connection
  status, and model details.
- **Top bar** — current conversation, question count, model chip, live health,
  and a new-conversation action.
- **Main panel** — chat with suggested prompts, markdown tables/code, copy
  buttons, and a composer that fills the viewport.
- **Mobile** — the sidebar becomes a slide-over drawer.

## Architecture

```text
Browser
  │  POST /api/chat · GET /api/health
  ▼
Next.js route handlers (server-side proxy)
  │  Authorization: Bearer <API_TOKEN>
  ▼
Express agent  (http://localhost:3000)
  │  LangChain + DeepSeek
  ▼
MCP stdio server  →  read-only SQLite (data.db)
```

## Run it locally

The backend runs on **3000**; the frontend runs on **3001**.

```bash
# 1. Project root — start the agent API (keep this terminal open)
npm run seed   # regenerate data.db if needed
npm run api    # http://localhost:3000

# 2. This folder — start Next.js
npm run dev    # http://localhost:3001
```

Open <http://localhost:3001> and ask something like:

- “Which customer spent the most on delivered orders?”
- “What is the total revenue by product category?”
- “List pending orders with customer names.”

## Configuration

Create `.env.local` (see `.env.example`) in this folder:

| Variable      | Purpose                                                    |
| ------------- | ---------------------------------------------------------- |
| `BACKEND_URL` | Where the Express agent is listening. Defaults to `:3000`. |
| `API_TOKEN`   | Must match `API_TOKEN` in the root `.env`.                 |

Both are server-only. Do **not** prefix them with `NEXT_PUBLIC_`, or the token
will be bundled into client JavaScript.

The proxy routes live in:

- `app/api/chat/route.ts` — forwards `POST /chat`
- `app/api/health/route.ts` — forwards `GET /health`

If the backend is down, the UI shows an offline status badge and the console
returns a friendly connection error instead of failing silently.

## Scripts

```bash
npm run dev     # Next.js dev server on :3001
npm run build   # production build
npm run start   # production server on :3001
npm run lint    # ESLint
```

## Stack

Next.js 16 (App Router) · React 19 · Tailwind CSS v4 · Space Grotesk +
Instrument Serif + Geist · DeepSeek + LangChain + MCP + SQLite.
