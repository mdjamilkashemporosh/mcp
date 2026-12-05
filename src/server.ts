import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { openReadOnly } from "./db.js";

const server = new McpServer({ name: "db-server", version: "1.0.0" });
const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] });
const fail = (t: string) => ({
  isError: true,
  content: [{ type: "text" as const, text: t }],
});

server.registerTool(
  "describe_schema",
  { description: "List all tables and columns. Call this first." },
  async () => {
    const db = openReadOnly();
    const tables = db
      .prepare("SELECT name FROM sqlite_master WHERE type='table'")
      .all() as { name: string }[];
    const out = tables.map((t) => ({
      table: t.name,
      columns: db.prepare(`PRAGMA table_info(${t.name})`).all(),
    }));
    db.close();
    return text(JSON.stringify(out, null, 2));
  },
);

server.registerTool(
  "query_db",
  {
    description: "Run ONE read-only SQL SELECT (SQLite). Max 50 rows.",
    inputSchema: { sql: z.string() },
  },
  async ({ sql }) => {
    const q = sql.trim().replace(/;+\s*$/, "");
    if (!/^select\b/i.test(q) || q.includes(";"))
      return fail("Only one SELECT allowed.");
    const db = openReadOnly();
    try {
      return text(JSON.stringify(db.prepare(q).all().slice(0, 50), null, 2));
    } catch (e) {
      return fail(`SQL error: ${(e as Error).message}`);
    } finally {
      db.close();
    }
  },
);

await server.connect(new StdioServerTransport());
console.error("MCP server running"); // never console.log on stdio
