# Security Policy

## Supported versions

QueryMind is a reference implementation maintained on the `main` branch. Only
the latest commit is supported. There are no long-term support releases.

## Reporting a vulnerability

Please **do not** open a public issue for a security problem.

Send a private report to **mdjamilkashemporosh@gmail.com** with:

- a description of the issue and its impact;
- the steps or request needed to reproduce it;
- the affected file, endpoint, or tool;
- any suggested fix, if you have one.

You can expect an initial acknowledgement within a few days. This is a
volunteer-maintained project, so timelines are best effort. Please give a
reasonable window for a fix before disclosing publicly.

## Scope and known limitations

This repository is intentionally not production-hardened. The following are
known and documented in the [README](README.md#scope), not undisclosed
vulnerabilities:

- **Optional authentication.** `API_TOKEN` is optional. When it is unset, the
  Express API accepts requests from anyone who can reach it.
- **Unauthenticated console proxy.** The Next.js `/api/chat` and `/api/health`
  routes do not authenticate the browser. Anyone who can reach the console can
  use the configured backend token and consume model quota.
- **Permissive CORS.** The API calls `cors()` without an allowlist.
- **Header and tenant trust.** There is no per-user identity, authorization, or
  tenant isolation.
- **Prompt injection.** The model decides which SQL to run. The read-only handle
  and `SELECT`-only guard limit writes, but they do not prevent reading rows the
  operator considers sensitive, and they do not redact output.
- **No rate limiting, CSRF protection, CSP, audit logging, or secret rotation.**
- **No request timeout on the server.** The console aborts its fetch after 120
  seconds; the API itself does not impose a deadline.
- **Local data only.** `data.db` is unencrypted, unbacked-up, and recreated by
  the seed script.

Reports about these documented limitations are welcome as hardening
suggestions, but please frame them accordingly.

## Safe deployment checklist

If you deploy this beyond your machine, at minimum:

1. Set a strong, random `API_TOKEN` and share it with the frontend.
2. Put the console behind authentication and rate limiting.
3. Replace permissive CORS with an explicit allowlist.
4. Add TLS and a reverse proxy or platform ingress.
5. Use a database user or file permissions that enforce read-only access.
6. Apply row- and column-level redaction for sensitive data.
7. Add tracing, metrics, cost limits, and alerting.
8. Keep secrets out of the repository and rotate them on a schedule.
