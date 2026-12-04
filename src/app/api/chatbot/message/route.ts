// File: app/api/chatbot/message/route.ts
import { NextRequest, NextResponse } from "next/server";
import { getApiUrl } from "@/lib/api-url";
import { getJobs } from "@/lib/jobs-data";

type BotReply = { text: string; suggestions: string[] };

// Max jobs listed in the chat bubble; the rest are behind "View all openings".
const MAX_JOBS = 10;

// Fallback detection in case Laravel doesn't recognize the question.
const CAREERS_RE =
  /\b(career|careers|job|jobs|hiring|vacanc(y|ies)|opening|openings|position|positions|apply|resume|trabaho)\b/i;

// Laravel's careers reply starts with this heading.
const isLaravelCareersReply = (text: string) => /careers at quanta/i.test(text);

// Keep job titles from breaking the [label](url) markdown.
const clean = (s: string) => s.replace(/[[\]()*]/g, "").trim();

async function buildCareersText(): Promise<string> {
  // Same source and filter as the /careers page.
  const jobs = await getJobs();

  if (jobs.length === 0) {
    return [
      "💼 **Careers at Quanta Paper Corporation**",
      "",
      "We have no open positions right now.",
      "",
      "📧 Send your resume to **human.resources@quantapaper.com** and we'll keep it on file.",
    ].join("\n");
  }

  const shown = jobs.slice(0, MAX_JOBS);
  const list = shown
    .map(
      (j) =>
        `• [${clean(j.title)}](/careers/${encodeURIComponent(j.slug)})${
          j.location ? ` — ${clean(j.location)}` : ""
        }`,
    )
    .join("\n");

  const more =
    jobs.length > MAX_JOBS ? `\n…and ${jobs.length - MAX_JOBS} more.` : "";

  return [
    "💼 **Careers at Quanta Paper Corporation**",
    "",
    "Current openings:",
    list + more,
    "",
    "[View all openings](/careers)",
    "",
    "📧 Send your resume to **human.resources@quantapaper.com**",
  ].join("\n");
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const message = String(body?.message ?? "");

    // Ask Laravel first so its intent matching and suggestions still apply.
    let reply: BotReply | null = null;
    let laravelStatus = 200;
    let laravelJson: unknown = null;

    try {
      const res = await fetch(`${getApiUrl()}/api/chatbot/message`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({ message }),
        cache: "no-store",
      });
      laravelStatus = res.status;
      laravelJson = await res.json().catch(() => null);

      const data = (laravelJson as { success?: boolean; data?: BotReply })
        ?.data;
      if (res.ok && data && typeof data.text === "string") {
        reply = {
          text: data.text,
          suggestions: Array.isArray(data.suggestions) ? data.suggestions : [],
        };
      }
    } catch (err) {
      console.error("Laravel chatbot unreachable:", err);
    }

    // Careers question: replace the static list with live job listings.
    const isCareers =
      (reply && isLaravelCareersReply(reply.text)) || CAREERS_RE.test(message);

    if (isCareers) {
      return NextResponse.json({
        success: true,
        data: {
          text: await buildCareersText(),
          suggestions: reply?.suggestions ?? [],
        },
      });
    }

    // Anything else: pass Laravel's response through unchanged.
    if (laravelJson) {
      return NextResponse.json(laravelJson, { status: laravelStatus });
    }

    return NextResponse.json(
      { success: false, message: "Server error" },
      { status: 502 },
    );
  } catch (error) {
    console.error("POST /api/chatbot/message error:", error);
    return NextResponse.json(
      { success: false, message: "Server error" },
      { status: 500 },
    );
  }
}
