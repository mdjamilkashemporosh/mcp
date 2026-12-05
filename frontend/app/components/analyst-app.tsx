"use client";

import { useEffect, useRef, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import {
  ArrowUp,
  ChatBubble,
  Check,
  CopyIcon,
  Database,
  Menu,
  Plus,
  Spark,
  X,
} from "./icons";
import { StatusBadge } from "./status-badge";

type Role = "user" | "assistant" | "error";

type Message = {
  id: number;
  role: Role;
  content: string;
};

const SUGGESTIONS = [
  "Which customer spent the most on delivered orders?",
  "What is the total revenue by product category?",
  "List pending orders with customer names.",
  "Which product has the least stock?",
];

const TABLES = [
  { name: "customers", columns: "id · name · email · city", count: 4 },
  {
    name: "products",
    columns: "id · name · category · price · stock",
    count: 5,
  },
  {
    name: "orders",
    columns: "id · customer_id · product_id · quantity · status · order_date",
    count: 6,
  },
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function extractAnswer(value: unknown): string {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) {
    return value
      .map((part) => {
        if (typeof part === "string") return part;
        if (isRecord(part) && typeof part.text === "string") return part.text;
        return "";
      })
      .filter(Boolean)
      .join("\n");
  }
  return "";
}

function InlineText({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).filter(Boolean);

  return (
    <>
      {parts.map((part, index) => {
        if (part.startsWith("**") && part.endsWith("**")) {
          return (
            <strong key={index} className="font-semibold text-foreground">
              {part.slice(2, -2)}
            </strong>
          );
        }
        if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
          return (
            <code
              key={index}
              className="rounded-md bg-white/[0.07] px-1.5 py-0.5 font-mono text-[0.82em] text-accent"
            >
              {part.slice(1, -1)}
            </code>
          );
        }
        return <span key={index}>{part}</span>;
      })}
    </>
  );
}

type Block =
  | { kind: "table"; header: string[]; rows: string[][] }
  | { kind: "code"; code: string; lang: string }
  | { kind: "text"; text: string };

function isTableLine(line: string) {
  const trimmed = line.trim();
  return trimmed.startsWith("|") && trimmed.endsWith("|") && trimmed.length > 2;
}

function parseRow(line: string) {
  return line
    .trim()
    .slice(1, -1)
    .split("|")
    .map((cell) => cell.trim());
}

function isSeparatorRow(cells: string[]) {
  return cells.length > 0 && cells.every((cell) => /^:?-{1,}:?$/.test(cell));
}

function parseBlocks(text: string): Block[] {
  const lines = text.split("\n");
  const blocks: Block[] = [];
  let index = 0;

  while (index < lines.length) {
    const fence = lines[index].trim().match(/^```(\w*)$/);
    if (fence) {
      const lang = fence[1];
      const code: string[] = [];
      index += 1;
      while (index < lines.length && !lines[index].trim().startsWith("```")) {
        code.push(lines[index]);
        index += 1;
      }
      if (index < lines.length) index += 1;
      blocks.push({ kind: "code", code: code.join("\n"), lang });
      continue;
    }

    if (isTableLine(lines[index])) {
      const rows: string[][] = [];
      while (index < lines.length && isTableLine(lines[index])) {
        rows.push(parseRow(lines[index]));
        index += 1;
      }

      let header: string[] = [];
      let body = rows;
      if (rows.length >= 2 && isSeparatorRow(rows[1])) {
        header = rows[0];
        body = rows.slice(2);
      }

      blocks.push({ kind: "table", header, rows: body });
      continue;
    }

    blocks.push({ kind: "text", text: lines[index] });
    index += 1;
  }

  return blocks;
}

function DataTable({ header, rows }: { header: string[]; rows: string[][] }) {
  return (
    <div className="my-2 overflow-x-auto rounded-lg border border-line">
      <table className="w-full min-w-[420px] border-collapse text-left text-xs">
        {header.length > 0 && (
          <thead className="bg-white/[0.04]">
            <tr>
              {header.map((cell, index) => (
                <th
                  key={index}
                  className="border-b border-line px-3 py-2 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-muted"
                >
                  <InlineText text={cell} />
                </th>
              ))}
            </tr>
          </thead>
        )}
        <tbody className="divide-y divide-white/[0.04]">
          {rows.map((row, rowIndex) => (
            <tr key={rowIndex}>
              {row.map((cell, cellIndex) => (
                <td
                  key={cellIndex}
                  className="px-3 py-2 align-top text-foreground/85"
                >
                  <InlineText text={cell} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function RichText({ text }: { text: string }) {
  const blocks = parseBlocks(text);

  return (
    <div className="space-y-1.5">
      {blocks.map((block, index) => {
        if (block.kind === "table") {
          return (
            <DataTable key={index} header={block.header} rows={block.rows} />
          );
        }

        if (block.kind === "code") {
          return (
            <div
              key={index}
              className="my-2 overflow-hidden rounded-lg border border-line bg-ink/60"
            >
              {block.lang && (
                <div className="border-b border-line px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.16em] text-muted">
                  {block.lang}
                </div>
              )}
              <pre className="overflow-x-auto p-3 font-mono text-[11px] leading-5 text-foreground/85">
                <code>{block.code}</code>
              </pre>
            </div>
          );
        }

        const line = block.text;
        const trimmed = line.trim();

        if (!trimmed) return <span key={index} className="block h-1.5" />;

        const heading = trimmed.match(/^#{1,4}\s+(.*)$/);
        if (heading) {
          return (
            <p key={index} className="pt-1 font-semibold text-foreground">
              <InlineText text={heading[1]} />
            </p>
          );
        }

        const bullet = trimmed.match(/^[-*]\s+(.*)$/);
        if (bullet) {
          return (
            <div key={index} className="flex gap-2.5">
              <span className="mt-[0.62em] size-1 shrink-0 rounded-full bg-accent" />
              <p className="min-w-0">
                <InlineText text={bullet[1]} />
              </p>
            </div>
          );
        }

        const numbered = trimmed.match(/^(\d+)\.\s+(.*)$/);
        if (numbered) {
          return (
            <div key={index} className="flex gap-2.5">
              <span className="font-mono text-[11px] leading-6 text-accent">
                {numbered[1]}.
              </span>
              <p className="min-w-0">
                <InlineText text={numbered[2]} />
              </p>
            </div>
          );
        }

        return (
          <p key={index}>
            <InlineText text={line} />
          </p>
        );
      })}
    </div>
  );
}

function Avatar() {
  return (
    <span className="grid size-8 shrink-0 place-items-center rounded-xl border border-accent/25 bg-accent/10 text-accent">
      <Spark className="size-3.5" />
    </span>
  );
}

function Thinking() {
  return (
    <div className="flex items-start gap-3">
      <Avatar />
      <div className="rounded-2xl rounded-tl-md border border-line bg-white/[0.03] px-4 py-3">
        <div className="flex items-center gap-2.5">
          <span className="flex items-center gap-1">
            {[0, 1, 2].map((dot) => (
              <span
                key={dot}
                className="size-1.5 animate-bounce rounded-full bg-accent"
                style={{ animationDelay: `${dot * 120}ms` }}
              />
            ))}
          </span>
          <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">
            Inspecting schema…
          </span>
        </div>
      </div>
    </div>
  );
}

function Logo({ className = "size-8 rounded-[10px]" }: { className?: string }) {
  return (
    <span
      className={`grid shrink-0 place-items-center bg-accent text-ink shadow-[0_0_20px_-6px_rgba(205,245,100,0.7)] ${className}`}
    >
      <Spark className="size-4" />
    </span>
  );
}

function EmptyState({
  onPick,
  disabled,
}: {
  onPick: (question: string) => void;
  disabled: boolean;
}) {
  return (
    <div className="flex flex-1 flex-col justify-center py-8">
      <div className="inline-flex w-fit items-center gap-2 rounded-full border border-accent/20 bg-accent/[0.05] px-3 py-1 font-mono text-[9px] uppercase tracking-[0.18em] text-accent">
        <Spark className="size-3" />
        Data analyst
      </div>

      <h1 className="mt-5 max-w-xl font-display text-3xl font-semibold leading-[1.05] tracking-[-0.035em] text-balance sm:text-4xl">
        Ask your database{" "}
        <span className="font-serif font-normal italic tracking-[-0.02em] text-accent">
          anything.
        </span>
      </h1>
      <p className="mt-2 max-w-lg text-sm leading-6 text-muted">
        QueryMind inspects the schema and runs a single read-only query. Start
        with a suggestion or ask your own question below.
      </p>

      <div className="mt-6 grid gap-2 sm:grid-cols-2">
        {SUGGESTIONS.map((prompt, index) => (
          <button
            key={prompt}
            type="button"
            disabled={disabled}
            onClick={() => onPick(prompt)}
            className="group flex items-start gap-3 rounded-xl border border-line bg-white/[0.02] p-3 text-left transition hover:border-accent/30 hover:bg-accent/[0.04] disabled:opacity-50"
          >
            <span className="grid size-7 shrink-0 place-items-center rounded-lg border border-line bg-ink/60 font-mono text-[10px] text-muted transition group-hover:border-accent/30 group-hover:text-accent">
              {String(index + 1).padStart(2, "0")}
            </span>
            <span className="text-xs leading-5 text-foreground/80 transition group-hover:text-foreground">
              {prompt}
            </span>
          </button>
        ))}
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[9px] uppercase tracking-[0.16em] text-muted">
        <span className="flex items-center gap-1.5">
          <Database className="size-3 text-accent/70" /> customers
        </span>
        <span className="text-line-strong">/</span>
        <span className="flex items-center gap-1.5">
          <Database className="size-3 text-accent/70" /> products
        </span>
        <span className="text-line-strong">/</span>
        <span className="flex items-center gap-1.5">
          <Database className="size-3 text-accent/70" /> orders
        </span>
        <span className="ml-1 text-muted/60">· read-only</span>
      </div>
    </div>
  );
}

export function AnalystApp() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [recent, setRecent] = useState<string[]>([]);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const idRef = useRef(0);
  const requestRef = useRef(0);
  const inFlightRef = useRef(false);

  function nextId() {
    idRef.current += 1;
    return idRef.current;
  }

  useEffect(() => {
    const scroller = scrollRef.current;
    if (scroller) {
      scroller.scrollTo({ top: scroller.scrollHeight, behavior: "smooth" });
    }
  }, [messages, pending]);

  async function ask(raw: string) {
    const question = raw.trim();
    if (!question || inFlightRef.current) return;

    inFlightRef.current = true;
    const requestId = requestRef.current + 1;
    requestRef.current = requestId;

    setMessages((current) => [
      ...current,
      { id: nextId(), role: "user", content: question },
    ]);
    setRecent((current) =>
      [question, ...current.filter((item) => item !== question)].slice(0, 8),
    );
    setInput("");
    setPending(true);

    if (textareaRef.current) textareaRef.current.style.height = "auto";

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ message: question }),
      });

      const data: unknown = await response.json().catch(() => null);

      if (requestRef.current !== requestId) return;

      if (!response.ok) {
        const message =
          isRecord(data) && typeof data.error === "string"
            ? data.error
            : `The agent returned status ${response.status}.`;
        throw new Error(message);
      }

      const answer = extractAnswer(isRecord(data) ? data.answer : undefined);

      setMessages((current) => [
        ...current,
        {
          id: nextId(),
          role: "assistant",
          content: answer || "The agent returned an empty answer.",
        },
      ]);
    } catch (error) {
      if (requestRef.current !== requestId) return;

      setMessages((current) => [
        ...current,
        {
          id: nextId(),
          role: "error",
          content:
            error instanceof Error
              ? error.message
              : "Something went wrong while contacting the agent.",
        },
      ]);
    } finally {
      if (requestRef.current === requestId) {
        inFlightRef.current = false;
        setPending(false);
      }
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void ask(input);
  }

  function handleInput(event: ChangeEvent<HTMLTextAreaElement>) {
    setInput(event.target.value);
    const element = event.target;
    element.style.height = "auto";
    element.style.height = `${Math.min(element.scrollHeight, 160)}px`;
  }

  async function copyMessage(id: number, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId((current) => (current === id ? null : current));
      }, 1600);
    } catch {
      // Clipboard access can be blocked; copying is a progressive enhancement.
    }
  }

  function newChat() {
    requestRef.current += 1;
    inFlightRef.current = false;
    setMessages([]);
    setInput("");
    setPending(false);
    setSidebarOpen(false);
  }

  function askFromHistory(question: string) {
    if (pending) return;
    newChat();
    void ask(question);
  }

  const questionCount = messages.filter(
    (message) => message.role === "user",
  ).length;
  const firstQuestion = messages.find(
    (message) => message.role === "user",
  )?.content;
  const sessionTitle = firstQuestion ?? "New conversation";
  const sessionMeta =
    questionCount > 0
      ? `${questionCount} question${questionCount === 1 ? "" : "s"}`
      : "data analyst session";

  return (
    <div className="relative isolate flex h-dvh w-full overflow-hidden bg-ink text-foreground">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute inset-0 grid-lines grid-mask opacity-40" />
        <div className="absolute -top-40 right-0 size-[32rem] rounded-full bg-accent/[0.05] blur-[130px]" />
        <div className="absolute bottom-0 left-1/3 size-[28rem] rounded-full bg-violet/[0.05] blur-[130px]" />
      </div>

      {sidebarOpen && (
        <button
          type="button"
          aria-label="Close sidebar"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[280px] shrink-0 flex-col border-r border-line bg-[#080a0c] transition-transform duration-300 lg:static lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-16 shrink-0 items-center gap-2.5 border-b border-line px-4">
          <Logo />
          <span className="font-display text-[15px] font-semibold tracking-tight">
            QueryMind
          </span>
          <span className="ml-auto rounded-full border border-line px-1.5 py-0.5 font-mono text-[8px] uppercase tracking-[0.16em] text-muted">
            v1
          </span>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
            className="grid size-7 place-items-center rounded-lg text-muted transition hover:bg-white/5 hover:text-foreground lg:hidden"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="shrink-0 p-3">
          <button
            type="button"
            onClick={newChat}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-3 py-2.5 text-[13px] font-semibold text-ink transition hover:bg-accent-strong"
          >
            <Plus className="size-4" />
            New question
          </button>
        </div>

        <div className="scroll-thin flex-1 overflow-y-auto px-3 pb-4">
          <section>
            <p className="px-2 font-mono text-[9px] uppercase tracking-[0.2em] text-muted">
              Recent
            </p>
            <div className="mt-2 space-y-0.5">
              {recent.length === 0 ? (
                <p className="px-2 py-2 text-xs leading-5 text-muted/60">
                  Your questions will appear here.
                </p>
              ) : (
                recent.map((question) => (
                  <button
                    key={question}
                    type="button"
                    disabled={pending}
                    onClick={() => askFromHistory(question)}
                    className="group flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-xs text-muted transition hover:bg-white/[0.04] hover:text-foreground disabled:opacity-50"
                  >
                    <ChatBubble className="size-3.5 shrink-0 text-muted/60 transition group-hover:text-accent" />
                    <span className="min-w-0 truncate">{question}</span>
                  </button>
                ))
              )}
            </div>
          </section>

          <section className="mt-6">
            <p className="px-2 font-mono text-[9px] uppercase tracking-[0.2em] text-muted">
              Database
            </p>
            <div className="mt-2 space-y-0.5">
              {TABLES.map((table) => (
                <details
                  key={table.name}
                  className="group rounded-lg border border-transparent px-2 py-1.5 transition hover:border-line hover:bg-white/[0.02]"
                >
                  <summary className="flex cursor-pointer list-none items-center gap-2 font-mono text-[11px] text-foreground/75">
                    <Database className="size-3.5 shrink-0 text-accent/80" />
                    {table.name}
                    <span className="ml-auto text-[9px] uppercase tracking-[0.1em] text-muted">
                      {table.count} cols
                    </span>
                  </summary>
                  <p className="mt-1.5 pl-5 font-mono text-[10px] leading-4 text-muted">
                    {table.columns}
                  </p>
                </details>
              ))}
            </div>
          </section>
        </div>

        <div className="shrink-0 border-t border-line p-3">
          <div className="rounded-xl border border-line bg-white/[0.02] p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-muted">
                Connection
              </span>
              <StatusBadge />
            </div>
            <dl className="mt-3 space-y-1.5 font-mono text-[10px]">
              <div className="flex justify-between gap-2">
                <dt className="text-muted">Model</dt>
                <dd className="text-foreground/70">deepseek-chat</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted">Transport</dt>
                <dd className="text-foreground/70">MCP / stdio</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted">Access</dt>
                <dd className="text-accent">read-only</dd>
              </div>
            </dl>
          </div>
        </div>
      </aside>

      <main className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 shrink-0 items-center gap-3 border-b border-line bg-ink/80 px-4 backdrop-blur sm:px-6">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open sidebar"
            className="grid size-9 shrink-0 place-items-center rounded-lg border border-line text-muted transition hover:text-foreground lg:hidden"
          >
            <Menu className="size-4" />
          </button>

          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-semibold text-foreground">
              {sessionTitle}
            </p>
            <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-muted">
              {sessionMeta}
            </p>
          </div>

          <span className="hidden items-center gap-1.5 rounded-full border border-line px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.14em] text-muted md:flex">
            <span className="size-1.5 rounded-full bg-violet" />
            deepseek-chat
          </span>

          <StatusBadge responsive />

          <button
            type="button"
            onClick={newChat}
            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-line px-2.5 text-[11px] font-medium text-muted transition hover:border-line-strong hover:bg-white/[0.03] hover:text-foreground"
          >
            <Plus className="size-3.5" />
            <span className="hidden sm:inline">New</span>
          </button>
        </header>

        <div
          ref={scrollRef}
          aria-live="polite"
          className="scroll-thin flex-1 overflow-y-auto"
        >
          <div className="mx-auto flex min-h-full w-full max-w-3xl flex-col px-4 py-6 sm:px-6 sm:py-8">
            {messages.length === 0 ? (
              <EmptyState
                onPick={(question) => void ask(question)}
                disabled={pending}
              />
            ) : (
              <div className="space-y-6">
                {messages.map((message) => {
                  if (message.role === "user") {
                    return (
                      <div key={message.id} className="flex justify-end">
                        <div className="max-w-[88%] rounded-2xl rounded-br-md bg-accent px-4 py-3 text-[15px] leading-6 font-medium text-ink shadow-[0_10px_30px_-12px_rgba(205,245,100,0.45)]">
                          <p className="whitespace-pre-wrap">
                            {message.content}
                          </p>
                        </div>
                      </div>
                    );
                  }

                  if (message.role === "error") {
                    return (
                      <div key={message.id} className="flex items-start gap-3">
                        <span className="grid size-8 shrink-0 place-items-center rounded-xl border border-red-400/25 bg-red-400/10 font-mono text-sm text-red-300">
                          !
                        </span>
                        <div className="max-w-[88%] rounded-2xl rounded-tl-md border border-red-400/20 bg-red-400/[0.06] px-4 py-3 text-[15px] leading-6 text-red-200">
                          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-red-300/80">
                            Connection error
                          </p>
                          <p className="mt-1.5">{message.content}</p>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div key={message.id} className="flex items-start gap-3">
                      <Avatar />
                      <div className="min-w-0 max-w-[88%]">
                        <div className="rounded-2xl rounded-tl-md border border-line bg-white/[0.03] px-4 py-3 text-[15px] leading-6 text-foreground/90">
                          <RichText text={message.content} />
                        </div>
                        <div className="mt-1.5 flex items-center gap-3 pl-1">
                          <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted/70">
                            QueryMind
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              void copyMessage(message.id, message.content)
                            }
                            className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.16em] text-muted transition hover:text-accent"
                          >
                            {copiedId === message.id ? (
                              <>
                                <Check className="size-3" /> Copied
                              </>
                            ) : (
                              <>
                                <CopyIcon className="size-3" /> Copy
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}

                {pending && <Thinking />}
              </div>
            )}
          </div>
        </div>

        <div className="shrink-0 border-t border-line bg-ink/80 px-4 py-3 backdrop-blur sm:px-6 sm:py-4">
          <div className="mx-auto w-full max-w-3xl">
            <form onSubmit={handleSubmit}>
              <div className="rounded-2xl border border-line bg-panel/80 p-2 transition focus-within:border-accent/40 focus-within:ring-2 focus-within:ring-accent/10">
                <textarea
                  ref={textareaRef}
                  value={input}
                  onChange={handleInput}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && !event.shiftKey) {
                      event.preventDefault();
                      void ask(input);
                    }
                  }}
                  rows={1}
                  maxLength={2000}
                  placeholder="Ask about customers, products, or orders…"
                  aria-label="Ask the database a question"
                  className="max-h-40 min-h-[44px] w-full resize-none bg-transparent px-3 py-2 text-[15px] text-foreground outline-none placeholder:text-muted/70"
                />
                <div className="flex items-center justify-between gap-3 px-2 pb-1">
                  <p className="hidden font-mono text-[10px] uppercase tracking-[0.14em] text-muted sm:block">
                    Enter to send · Shift+Enter for newline
                  </p>
                  <button
                    type="submit"
                    disabled={!input.trim() || pending}
                    aria-label="Send question"
                    className="grid size-10 place-items-center rounded-xl bg-accent text-ink transition hover:bg-accent-strong disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {pending ? (
                      <span className="size-4 animate-spin rounded-full border-2 border-ink/30 border-t-ink" />
                    ) : (
                      <ArrowUp className="size-4" />
                    )}
                  </button>
                </div>
              </div>
              <p className="mt-2 text-center font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
                Read-only · one SELECT per query · 50 row limit
              </p>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}
