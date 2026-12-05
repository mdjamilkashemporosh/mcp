import "dotenv/config";
import express from "express";
import cors from "cors";
import { z } from "zod";
import { ChatDeepSeek } from "@langchain/deepseek";
import { MCPAdapter } from "@langchain/mcp-adapters";
import { createAgent } from "langchain";

const PORT = Number(process.env.PORT ?? 3000);
const API_TOKEN = process.env.API_TOKEN;

// Create the MCP adapter and agent ONCE at startup, then reuse for every request
const adapter = new MCPAdapter({
  servers: {
    db: { transport: "stdio", command: "npx", args: ["tsx", "src/server.ts"] },
  },
});
const tools = await adapter.listTools();
const model = new ChatDeepSeek({ model: "deepseek-chat", temperature: 0 });
const agent = createAgent({ model, tools });

const app = express();
app.use(cors());
app.use(express.json({ limit: "100kb" }));

// Simple bearer-token auth (skip /health)
app.use((req, res, next) => {
  if (req.path === "/health" || !API_TOKEN) return next();
  if (req.headers.authorization !== `Bearer ${API_TOKEN}`) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  next();
});

app.get("/health", (_req, res) => {
  res.json({ status: "ok", tools: tools.map((t) => t.name) });
});

const ChatBody = z.object({ message: z.string().min(1).max(2000) });

app.post("/chat", async (req, res) => {
  const parsed = ChatBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Body must be { message: string }" });
  }
  try {
    const result = await agent.invoke({
      messages: [{ role: "user", content: parsed.data.message }],
    });
    res.json({ answer: result.messages.at(-1)?.content ?? "" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Agent failed" });
  }
});

const httpServer = app.listen(PORT, () => {
  console.log(`API listening on http://localhost:${PORT}`);
});

// Clean shutdown so the MCP child process is closed too
const shutdown = async () => {
  httpServer.close();
  await adapter.close();
  process.exit(0);
};
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
