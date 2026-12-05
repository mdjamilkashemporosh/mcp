# QueryMind

> Ask a SQLite database questions in plain English. A LangChain agent calls a
> read-only MCP server, and a Next.js console renders the answer.

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Node.js 20+](https://img.shields.io/badge/node-%3E%3D20-brightgreen.svg)](https://nodejs.org/)

QueryMind is a small, readable reference implementation of an AI data analyst.
It shows one complete path end to end: an HTTP request, a LangChain agent turn,
tool calls over the Model Context Protocol, a guarded read-only SQL query, and
a rendered conversation.

The agent never writes to the database. It inspects the schema through MCP,
submits a single `SELECT`, and explains the rows it gets back.

> **Not hardened for production.** See [Scope](#scope) before exposing this
> anywhere.

## What it does

- **Schema-aware answers.** The agent calls `describe_schema` first, so it knows
  the tables and columns before it queries.
- **Read-only by construction.** `query_db` accepts one `SELECT`, rejects
  semicolons, caps results at 50 rows, and opens SQLite with `readonly: true`.
- **Plain-English questions.** Ask about customers, products, orders, or totals;
  the agent picks the query and summarizes the result.
- **A real console.** Suggested prompts, recent questions, markdown tables and
  code, copy buttons, live health status, error and empty states, and a
  responsive sidebar.
- **Server-side proxying.** The browser talks to Next.js route handlers; the
  bearer token stays on the server.

## Demo 


https://github.com/user-attachments/assets/759ed899-09f9-41f4-9153-7e4797d707b3

<img width="2536" height="866" alt="image" src="https://github.com/user-attachments/assets/91ebc3b8-e861-4d52-8579-69e7f6f9f5d6" />

## Architecture

```mermaid
flowchart TB
  Browser["QueryMind console :3001"]
  Proxy["Next.js route handlers (/api/chat, /api/health)"]
  API["Express agent API :3000"]
  Agent["LangChain agent + DeepSeek"]
  MCP["MCP server (stdio)"]
  DB[("SQLite data.db (read-only)")]
  DeepSeek["DeepSeek chat API"]

  Browser --> Proxy
  Proxy --> API
  API --> Agent
  Agent --> DeepSeek
  Agent -->|"describe_schema, query_db"| MCP
  MCP --> DB
```

The API and the one-shot CLI each spawn the MCP server as a child process over
stdio. The MCP server opens `data.db` read-only for every tool call and closes
it again when the call returns.

## Components

| Piece       | Entry point     | Port   | Responsibility                                              |
| ----------- | --------------- | ------ | ----------------------------------------------------------- |
| MCP server  | `src/server.ts` | stdio  | Exposes `describe_schema` and `query_db` over SQLite        |
| Agent CLI   | `src/agent.ts`  | —      | One-shot question, prints the answer                        |
| Express API | `src/api.ts`    | `3000` | `POST /chat`, `GET /health`, optional bearer auth           |
| Console     | `frontend/`     | `3001` | Chat UI, schema explorer, health polling, server-side proxy |
| Seed script | `src/seed.ts`   | —      | Drops and recreates `data.db` with sample data              |

All model calls use DeepSeek `deepseek-chat` at `temperature: 0`. There are no
embeddings, vector stores, or external databases — SQLite is the only data
store. Console-specific notes live in [`frontend/README.md`](frontend/README.md).

## How a request flows

1. The console sends `POST /api/chat` to Next.js with `{ message }`.
2. The route handler forwards the body to the Express API with
   `Authorization: Bearer <API_TOKEN>`.
3. Express validates the body with Zod (1–2000 characters) and invokes the
   shared agent instance.
4. LangChain lets the model choose an MCP tool. A typical turn calls
   `describe_schema`, then `query_db`.
5. The MCP server runs the query against a read-only SQLite handle and returns
   JSON rows.
6. The model writes the answer; the console renders markdown, tables, and code
   blocks.

## Requirements

- **Node.js 20 or newer** (ESM, top-level `await`, `tsx`)
- A **DeepSeek** API key
- Build tools for `better-sqlite3` if no prebuilt binary is available for your
  platform

Redis, Ollama, Pinecone, and other external services are **not** used.

## Setup

```bash
# 1. Clone and install backend dependencies
git clone https://github.com/mdjamilkashemporosh/mcp.git
cd mcp
npm install

# 2. Create your env file and add DEEPSEEK_API_KEY
cp .env.example .env

# 3. Create the sample database
npm run seed
```

Then install the console:

```bash
cd frontend
npm install
cp .env.example .env.local
```

### Environment variables

Root `.env` (used by the API, CLI, and MCP server):

| Variable           | Required | Default / notes                                                     |
| ------------------ | -------- | ------------------------------------------------------------------- |
| `DEEPSEEK_API_KEY` | Yes      | Used by `ChatDeepSeek`. Without it, agent calls fail.               |
| `API_TOKEN`        | No       | Bearer token for the API. If unset, **the API is unauthenticated**. |
| `PORT`             | No       | `3000`                                                              |

Frontend `.env.local` (server-only — never prefix these with `NEXT_PUBLIC_`):

| Variable      | Required | Default / notes                            |
| ------------- | -------- | ------------------------------------------ |
| `BACKEND_URL` | No       | `http://localhost:3000`                    |
| `API_TOKEN`   | No       | Must match `API_TOKEN` in the root `.env`. |

If `API_TOKEN` is set in the root env, set the same value in
`frontend/.env.local` or the console will receive `401` responses.

## Run it

Start the API and the console in two terminals:

```bash
# Terminal 1 — project root
npm run api        # http://localhost:3000

# Terminal 2
cd frontend
npm run dev        # http://localhost:3001
```

Open <http://localhost:3001> and try:

- “Which customer spent the most on delivered orders?”
- “What is the total revenue by product category?”
- “List pending orders with customer names.”
- “Which product has the least stock?”

### Other ways to run the agent

```bash
# One-shot CLI — the question is passed as an argument
npm run agent -- "Which customer spent the most on delivered orders?"

# Run the MCP server by itself (stdio) — useful for MCP clients
npm run server
```

An MCP client can launch the server directly:

```json
{
  "mcpServers": {
    "querymind-db": {
      "command": "npx",
      "args": ["tsx", "/absolute/path/to/mcp/src/server.ts"]
    }
  }
}
```

Use an absolute path so the client can find the server regardless of its
working directory.

## Scripts

Backend (project root):

| Script              | What it does                                 |
| ------------------- | -------------------------------------------- |
| `npm run seed`      | Drop and recreate `data.db` with sample data |
| `npm run api`       | Start the Express API on `:3000`             |
| `npm run agent`     | Run a one-shot question through the agent    |
| `npm run server`    | Start the MCP stdio server                   |
| `npm run typecheck` | `tsc --noEmit`                               |

Frontend (`frontend/`):

| Script          | What it does                   |
| --------------- | ------------------------------ |
| `npm run dev`   | Next.js dev server on `:3001`  |
| `npm run build` | Production build               |
| `npm run start` | Production server on `:3001`   |
| `npm run lint`  | ESLint with the Next.js config |

## API

The Express API listens on `http://localhost:3000` by default.

| Method | Path      | Auth                       | Body / response                                                |
| ------ | --------- | -------------------------- | -------------------------------------------------------------- |
| `GET`  | `/health` | Never required             | `{ "status": "ok", "tools": ["describe_schema", "query_db"] }` |
| `POST` | `/chat`   | Bearer, if `API_TOKEN` set | `{ "message": string }` → `{ "answer": string }`               |

Errors:

- `400` — body is not `{ message: string }` with 1–2000 characters
- `401` — `Authorization` does not match `Bearer <API_TOKEN>`
- `500` — the agent or model call failed

Example:

```bash
curl -s localhost:3000/health

curl -s -X POST localhost:3000/chat \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $API_TOKEN" \
  -d '{"message":"How many orders are still pending?"}'
```

### MCP tools

| Tool              | Input             | Behavior                                                       |
| ----------------- | ----------------- | -------------------------------------------------------------- |
| `describe_schema` | none              | Lists every table and its columns. The agent calls this first. |
| `query_db`        | `{ sql: string }` | Runs one `SELECT`, returns JSON, max 50 rows.                  |

`query_db` rejects anything that does not start with `SELECT` and rejects any
statement containing `;`. That blocks writes and multi-statement input, but it
also means `WITH` CTEs and `EXPLAIN` are refused. The read-only SQLite handle is
the actual safety boundary; the string checks are a second layer.

## Project structure

```text
mcp/
├── src/
│   ├── server.ts      # MCP stdio server: describe_schema, query_db
│   ├── agent.ts       # One-shot LangChain agent CLI
│   ├── api.ts         # Express API with optional bearer auth
│   ├── db.ts          # SQLite open helpers (read-only / read-write)
│   └── seed.ts        # Recreates data.db with sample data
├── frontend/
│   ├── app/
│   │   ├── api/       # Server-side proxy route handlers
│   │   └── components/ # Console UI (chat, schema, status)
│   └── next.config.ts
├── .env.example
├── package.json
└── tsconfig.json
```

The console is pinned to port `3001` because the API uses `3000`.

## Scope

This repository is reference infrastructure. It shows how the pieces connect —
request, agent turn, MCP tool call, guarded SQL read, and rendering — and does
that part end to end. Everything past that point is intentionally left to you.

### Handled here

- An MCP stdio server with a meaningful, read-only tool surface:
  `describe_schema` and a single-statement `query_db`, both backed by
  `better-sqlite3` opened with `readonly: true`.
- Agent wiring with LangChain, the MCP adapter, and DeepSeek: tool discovery,
  tool calling, and a low-variance `temperature: 0` turn.
- An Express API with Zod validation, an optional bearer token, a health
  endpoint that reports the discovered tools, JSON limits, and graceful
  shutdown that closes the MCP child process.
- A complete client console: schema exploration, suggested prompts, recent
  questions, markdown tables and code, copy buttons, live health polling,
  loading/error/empty states, a responsive layout, and focus/screen-reader
  affordances.
- Same-origin proxying through Next.js route handlers, so the bearer token never
  reaches the browser.
- A seed script for the sample `customers`, `products`, and `orders` tables, and
  local run scripts for the API, the CLI, the MCP server, and the console.

### Left to you

- **Security.** Authentication is a single shared bearer token that is optional.
  If `API_TOKEN` is unset, the API is open to anyone who can reach it. The
  Next.js `/api/chat` route has no auth of its own, so anyone who can reach the
  console can spend your DeepSeek quota. There is no authorization, per-user
  scoping, CSRF protection, rate limiting, CSP, secret rotation, or audit trail.
  CORS is permissive. The read-only handle limits damage but does not redact
  sensitive rows, and prompt injection can still steer which rows are read.
  Securing it is your responsibility.
- **Data and persistence.** `data.db` is a local file with no schema migrations,
  backups, retention policy, or encryption. `npm run seed` drops and recreates
  its tables. Conversations are not persisted: every `/chat` call is a stateless
  single turn, with no checkpoints or long-term memory.
- **Multi-user and concurrency.** One Node process and one shared agent instance,
  no tenant isolation, no queue, no backpressure, and no per-user limits.
  Concurrent requests are not serialized.
- **Deployment.** No container image, reverse proxy, TLS, or platform
  configuration. Local development only. The console is pinned to port `3001`
  because the API uses `3000`.
- **Observability and cost control.** No tracing, metrics, or alerting. Token
  usage and per-request cost are neither surfaced nor enforced. The API has no
  server-side request timeout; only the console proxy aborts after 120 seconds.
- **Robustness and testing.** No automated test suite. Agent output can vary
  between runs even at `temperature: 0`, and answers depend on the model's query
  choices. The query guard rejects valid read-only SQL such as `WITH` CTEs.
- **Beyond the sample.** Supporting another database means changing the seed,
  the driver, and the MCP tools. Write actions, streaming responses, auth,
  charts, retrieval, and multi-agent orchestration are not wired.

Treat this as a reference for the wiring, not as something to expose unchanged.

## Troubleshooting

| Symptom                           | Fix                                                                    |
| --------------------------------- | ---------------------------------------------------------------------- |
| Console shows “Agent offline”     | Start the API with `npm run api` from the project root.                |
| `401 Unauthorized`                | Set the same `API_TOKEN` in the root `.env` and `frontend/.env.local`. |
| `Cannot reach the backend agent`  | Check `BACKEND_URL` in `frontend/.env.local` and the API port.         |
| `no such table`                   | Run `npm run seed` to recreate `data.db`.                              |
| `better-sqlite3` fails to install | Install build tools for your platform, then reinstall dependencies.    |
| DeepSeek authentication error     | Confirm `DEEPSEEK_API_KEY` is set in the root `.env`.                  |

## Contributing

Guidelines, local checks, and the pull request checklist are in
[`CONTRIBUTING.md`](CONTRIBUTING.md). By participating, you agree to the
[`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md).

## Security

Please do not open a public issue for a vulnerability. See
[`SECURITY.md`](SECURITY.md) for the reporting process and the known
limitations of this reference implementation.

## License

[MIT](LICENSE) © Md Jamil Kashem Porosh
