import { NextResponse } from "next/server";

const BACKEND_URL = (
  process.env.BACKEND_URL ?? "http://localhost:3000"
).replace(/\/$/, "");
const API_TOKEN = process.env.API_TOKEN;

function authHeaders(): Record<string, string> {
  return API_TOKEN ? { authorization: `Bearer ${API_TOKEN}` } : {};
}

export async function POST(request: Request) {
  const body = await request.text();

  try {
    const response = await fetch(`${BACKEND_URL}/chat`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        ...authHeaders(),
      },
      body,
      cache: "no-store",
      signal: AbortSignal.timeout(120_000),
    });

    const text = await response.text();

    return new NextResponse(text, {
      status: response.status,
      headers: {
        "content-type":
          response.headers.get("content-type") ?? "application/json",
      },
    });
  } catch {
    return NextResponse.json(
      {
        error:
          "Cannot reach the backend agent. Start it with `npm run api` from the project root, then try again.",
      },
      { status: 502 },
    );
  }
}
