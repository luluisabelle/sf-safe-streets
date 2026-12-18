import { NextResponse } from "next/server";
import { Resend } from "resend";
import { checkRateLimit, clientIp } from "@/lib/rateLimit";

const FEEDBACK_TO = "lulupinczower@gmail.com";
// Resend's shared sandbox sender -- works without verifying a custom
// domain, but only when the recipient is the same address the Resend
// account itself was signed up with. That's true here by construction.
const FEEDBACK_FROM = "SaFer Streets Feedback <onboarding@resend.dev>";

export async function POST(request: Request) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return NextResponse.json({ error: "RESEND_API_KEY is not configured." }, { status: 500 });

  const { allowed } = await checkRateLimit(clientIp(request), "feedback", 5, 60 * 60);
  if (!allowed) {
    return NextResponse.json({ error: "Too many feedback submissions -- try again in a bit." }, { status: 429 });
  }

  const body = await request.json();
  const { message, name, email } = body;

  if (!message?.trim()) {
    return NextResponse.json({ error: "message is required" }, { status: 400 });
  }
  if (message.length > 5000) {
    return NextResponse.json({ error: "message is too long (5000 character max)" }, { status: 400 });
  }

  const resend = new Resend(apiKey);
  const fromLine = name?.trim() ? `${name.trim()}` : "an anonymous visitor";

  const { error } = await resend.emails.send({
    from: FEEDBACK_FROM,
    to: FEEDBACK_TO,
    replyTo: email?.trim() || undefined,
    subject: `SaFer Streets feedback from ${fromLine}`,
    text: `${message}\n\n---\nFrom: ${fromLine}${email?.trim() ? ` <${email.trim()}>` : ""}`,
  });

  if (error) {
    return NextResponse.json({ error: error.message ?? "Failed to send feedback" }, { status: 502 });
  }

  return NextResponse.json({ ok: true });
}
