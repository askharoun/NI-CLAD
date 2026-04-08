import { NextResponse } from "next/server";
import {
  REPORT_STORAGE_KEY,
  SESSION_STORAGE_KEY,
} from "@/lib/sessionManager";

export async function GET() {
  return NextResponse.json({
    strategy: "client-local-storage",
    sessionStorageKey: SESSION_STORAGE_KEY,
    reportStorageKey: REPORT_STORAGE_KEY,
  });
}

export async function POST(request: Request) {
  const payload = await request.json().catch(() => null);

  return NextResponse.json({
    ok: true,
    receivedAt: Date.now(),
    currentQuestionId:
      payload && typeof payload.currentQuestionId === "number"
        ? payload.currentQuestionId
        : null,
  });
}
