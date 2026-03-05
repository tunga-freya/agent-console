import { NextRequest, NextResponse } from "next/server";

const BACKEND_URL = process.env.BACKEND_URL || "http://localhost:8000";

export async function POST(req: NextRequest) {
  try {
    const config = await req.json();

    const backendRes = await fetch(`${BACKEND_URL}/start`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(config),
    });

    if (!backendRes.ok) {
      const errorBody = await backendRes.text();
      console.error(`Backend error ${backendRes.status}:`, errorBody);
      return NextResponse.json(
        { error: `Backend returned ${backendRes.status}` },
        { status: backendRes.status }
      );
    }

    const data = await backendRes.json();
    return NextResponse.json(data);
  } catch (err) {
    console.error("API proxy error:", err);
    return NextResponse.json(
      { error: "Failed to reach backend service" },
      { status: 502 }
    );
  }
}
