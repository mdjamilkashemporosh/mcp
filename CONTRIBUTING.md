# Contributing to QueryMind

Thanks for taking the time to contribute. QueryMind is a reference
implementation, so the most valuable changes are the ones that keep the wiring
clear, correct, and easy to read.

By participating, you agree to follow the
[Code of Conduct](CODE_OF_CONDUCT.md).

## Before you start

- Open an issue for anything beyond a typo, a small fix, or a documentation
  improvement. It is better to agree on the approach before writing code.
- Check existing issues and pull requests to avoid duplicate work.
- Do **not** report security vulnerabilities in a public issue. Follow
  [SECURITY.md](SECURITY.md).

## Set up locally

You need Node.js 20 or newer and a DeepSeek API key.

```bash
git clone https://github.com/mdjamilkashemporosh/mcp.git
cd mcp
npm install
cp .env.example .env          # add DEEPSEEK_API_KEY and optionally API_TOKEN
npm run seed

cd frontend
npm install
cp .env.example .env.local    # keep API_TOKEN in sync with the root .env
```

## Run the project

```bash
# Terminal 1 — project root
npm run api        # http://localhost:3000

# Terminal 2
cd frontend
npm run dev        # http://localhost:3001
```

Ask a question in the console. If you are changing the agent or a tool, also
run the one-shot CLI to see the raw answer:

```bash
npm run agent -- "Which customer spent the most on delivered orders?"
```

## Project layout

| Path            | Contents                                       |
| --------------- | ---------------------------------------------- |
| `src/server.ts` | MCP stdio server and its tool definitions      |
| `src/agent.ts`  | One-shot LangChain agent CLI                   |
| `src/api.ts`    | Express API, auth middleware, routes           |
| `src/db.ts`     | SQLite connection helpers                      |
| `src/seed.ts`   | Sample data generator                          |
| `frontend/app/` | Next.js routes, proxy handlers, and console UI |

## Checks

Run these before opening a pull request:

```bash
# Backend types
npm run typecheck

# Frontend lint
cd frontend && npm run lint
```

For UI changes, also verify the production build:

```bash
cd frontend && npm run build
```

There is no automated test suite yet. For behavior changes, include a short
manual test note in the pull request: the question you asked, the tool calls
you expected, and what you saw.

## Engineering guidelines

- **Keep the database read-only.** `query_db` must stay `SELECT`-only, and the
  SQLite handle must stay read-only. Do not weaken either guard without a
  discussion in an issue.
- **Validate inputs.** Use Zod for new request bodies and tool inputs.
- **Never write to stdout in the MCP server.** stdio is the transport;
  diagnostics belong on `stderr` via `console.error`.
- **Match the existing style.** TypeScript strict mode, ESM, NodeNext imports
  with explicit `.js` extensions in `src/`, double quotes, two-space indentation.
- **Keep the token server-side.** Do not add `NEXT_PUBLIC_` variables that carry
  credentials, and do not move the backend URL or token into client code.
- **Update documentation.** If you add or change an endpoint, tool, environment
  variable, or script, update `README.md` and `frontend/README.md` in the same
  pull request.

## Commit messages

Use [Conventional Commits](https://www.conventionalcommits.org/):

```text
feat: add a tool for listing table row counts
fix: reject empty questions before calling the model
docs: clarify the API_TOKEN setup
chore: bump dependencies
```

Keep each commit focused. Avoid mixing refactors with behavior changes.

## Pull request checklist

- [ ] The change is scoped to one problem, with a clear description.
- [ ] `npm run typecheck` passes.
- [ ] `cd frontend && npm run lint` passes.
- [ ] UI changes build with `cd frontend && npm run build`.
- [ ] Behavior changes include manual test notes.
- [ ] Documentation is updated for any new endpoint, tool, env var, or script.
- [ ] No secrets, API keys, `data.db`, or `.env` files are committed.
- [ ] The read-only guarantees of the MCP tools are intact.

## License

By contributing, you agree that your contributions are licensed under the
[MIT License](LICENSE).
