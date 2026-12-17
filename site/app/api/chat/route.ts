import { GoogleGenAI } from "@google/genai";
import { NextResponse } from "next/server";
import { runTurn } from "@/lib/geminiChat";

export const maxDuration = 60;

export async function POST(request: Request) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: "GEMINI_API_KEY is not configured on the server." }, { status: 500 });
  }

  const body = await request.json();
  const message = typeof body.message === "string" ? body.message : "";
  const previousInteractionId =
    typeof body.previousInteractionId === "string" ? body.previousInteractionId : undefined;

  if (!message.trim()) {
    return NextResponse.json({ error: "message is required" }, { status: 400 });
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const { outputText, interactionId, toolLog } = await runTurn(ai, message, previousInteractionId);
    return NextResponse.json({ outputText, interactionId, toolLog });
  } catch (e) {
    const detail = e instanceof Error ? e.message : String(e);
    return NextResponse.json({ error: `Chat failed: ${detail}` }, { status: 500 });
  }
}
