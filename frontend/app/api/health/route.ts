import { connection, NextResponse } from "next/server";

const BACKEND_URL = (
  process.env.BACKEND_URL ?? "http://localhost:3000"
).replace(/\/$/, "");
const API_TOKEN = process.env.API_TOKEN;

export async function GET() {
  // The health check is per-request and must never be prerendered at build time.
  await connection();

  try {
    const response = await fetch(`${BACKEND_URL}/health`, {
      cache: "no-store",
      signal: AbortSignal.timeout(8_000),
      headers: API_TOKEN ? { authorization: `Bearer ${API_TOKEN}` } : undefined,
    });

    if (!response.ok) {
      return NextResponse.json({ status: "offline" }, { status: 502 });
    }

    const data = (await response.json()) as {
      status?: string;
      tools?: string[];
    };

    return NextResponse.json({
      status: data.status ?? "ok",
      tools: data.tools ?? [],
    });
  } catch {
    return NextResponse.json({ status: "offline" }, { status: 502 });
  }
}
