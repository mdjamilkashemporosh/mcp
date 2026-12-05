"use client";

import { useEffect, useState } from "react";

type Health = "checking" | "online" | "offline";

export function StatusBadge({
  className = "",
  responsive = false,
}: {
  className?: string;
  responsive?: boolean;
}) {
  const [state, setState] = useState<Health>("checking");
  const [tools, setTools] = useState<string[]>([]);

  useEffect(() => {
    let cancelled = false;

    async function check() {
      try {
        const response = await fetch("/api/health", { cache: "no-store" });
        const data: unknown = await response.json().catch(() => null);

        if (!response.ok) throw new Error("offline");

        if (!cancelled) {
          setState("online");
          setTools(
            typeof data === "object" &&
              data !== null &&
              "tools" in data &&
              Array.isArray(data.tools)
              ? data.tools.filter(
                  (tool): tool is string => typeof tool === "string",
                )
              : [],
          );
        }
      } catch {
        if (!cancelled) setState("offline");
      }
    }

    void check();
    const timer = window.setInterval(check, 30_000);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, []);

  const label =
    state === "online"
      ? "Agent online"
      : state === "offline"
        ? "Agent offline"
        : "Checking";

  const title =
    tools.length > 0
      ? `Backend healthy · tools: ${tools.join(", ")}`
      : state === "offline"
        ? "Start the backend with `npm run api` from the project root."
        : "Checking the backend connection…";

  return (
    <span
      role="status"
      aria-label={label}
      title={title}
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.16em] transition-colors ${
        state === "online"
          ? "border-accent/25 bg-accent/[0.06] text-accent"
          : state === "offline"
            ? "border-red-400/25 bg-red-400/[0.06] text-red-300"
            : "border-line bg-white/[0.02] text-muted"
      } ${className}`}
    >
      <span className="relative flex size-1.5">
        {state === "online" && (
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-accent opacity-70" />
        )}
        <span
          className={`relative inline-flex size-1.5 rounded-full ${
            state === "online"
              ? "bg-accent"
              : state === "offline"
                ? "bg-red-400"
                : "bg-muted"
          }`}
        />
      </span>
      <span className={responsive ? "hidden sm:inline" : undefined}>
        {label}
      </span>
    </span>
  );
}
