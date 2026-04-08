import { NextResponse } from "next/server";
import { getQuestionBank } from "@/lib/questionParser";

export async function GET() {
  return NextResponse.json(getQuestionBank());
}
