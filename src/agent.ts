import "dotenv/config";
import { ChatDeepSeek } from "@langchain/deepseek";
import { MCPAdapter } from "@langchain/mcp-adapters";
import { createAgent } from "langchain";

const adapter = new MCPAdapter({
  servers: {
    db: { transport: "stdio", command: "npx", args: ["tsx", "src/server.ts"] },
  },
});

const tools = await adapter.listTools();
const model = new ChatDeepSeek({ model: "deepseek-chat", temperature: 0 });
const agent = createAgent({ model, tools });

const question =
  process.argv[2] ?? "Which customer spent the most on delivered orders?";
const result = await agent.invoke({
  messages: [{ role: "user", content: question }],
});

console.log(result.messages.at(-1)?.content);
await adapter.close();
