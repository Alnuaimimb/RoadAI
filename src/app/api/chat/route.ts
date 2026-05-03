import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit } from "@/lib/rate-limiter";
import { getAdminAuth } from "@/lib/firebase/admin";
import { buildRigContext, getRigOutOfScopeMessage } from "@/lib/chat/rig";
import { generateRigAnswer } from "@/lib/chat/openai-client";
import { generateFallbackRigAnswer } from "@/lib/chat/fallback-answer";

export const runtime = "nodejs";

const chatRequestSchema = z.object({
  locale: z.enum(["ar", "en"]).default("en"),
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().trim().min(1).max(2500),
      })
    )
    .min(1)
    .max(20),
});

function hasCitation(text: string): boolean {
  return /\[[SAVP]\d+\]/.test(text);
}

function appendCitationFallback(
  answer: string,
  locale: "ar" | "en",
  sources: Array<{ citation: string }>
): string {
  if (hasCitation(answer) || sources.length === 0) {
    return answer;
  }

  const refPrefix = locale === "ar" ? "المراجع" : "References";
  const refs = sources
    .slice(0, 5)
    .map((source) => `[${source.citation}]`)
    .join(" ");

  return `${answer}\n\n${refPrefix}: ${refs}`;
}

function getDataUnavailableMessage(locale: "ar" | "en"): string {
  if (locale === "ar") {
    return "لم أتمكن من تحميل بيانات كافية من النظام الآن. حاول مرة أخرى، أو اسأل سؤالًا محددًا مع نطاق زمني أو نوع مخالفة.";
  }

  return "I could not load enough system data right now. Please try again, or ask a narrower question with a time range or violation type.";
}

export async function POST(request: NextRequest) {
  try {
    const authHeader = request.headers.get("authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const idToken = authHeader.replace("Bearer ", "").trim();
    const decodedToken = await getAdminAuth().verifyIdToken(idToken);

    const rateKey = `chat:${decodedToken.uid}`;
    const rateResult = checkRateLimit(rateKey);
    if (!rateResult.allowed) {
      return NextResponse.json(
        { error: "Rate limit exceeded" },
        { status: 429 }
      );
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON payload" },
        { status: 400 }
      );
    }
    const parsed = chatRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid request payload",
          details: parsed.error.issues,
        },
        { status: 400 }
      );
    }

    const { locale, messages } = parsed.data;
    const lastUserMessage = [...messages].reverse().find((message) => message.role === "user");

    if (!lastUserMessage) {
      return NextResponse.json(
        { error: "Missing user message" },
        { status: 400 }
      );
    }

    const recentUserContext = messages
      .filter((message) => message.role === "user")
      .slice(-3)
      .map((message) => message.content)
      .join("\n");

    const retrievalQuery = recentUserContext || lastUserMessage.content;
    const rigContext = await buildRigContext(retrievalQuery, locale);

    if (!rigContext.inDomain) {
      return NextResponse.json({
        answer: getRigOutOfScopeMessage(locale),
        sources: [],
        intent: rigContext.intent,
      });
    }

    if (!rigContext.contextText.trim()) {
      return NextResponse.json({
        answer: getDataUnavailableMessage(locale),
        sources: [],
        intent: rigContext.intent,
      });
    }

    let answer = "";
    try {
      answer = await generateRigAnswer({
        locale,
        intent: rigContext.intent,
        context: rigContext.contextText,
        conversation: messages,
      });
    } catch (modelError) {
      console.error("Primary model generation failed:", modelError);
      answer = generateFallbackRigAnswer({
        locale,
        intent: rigContext.intent,
        question: lastUserMessage.content,
        chunks: rigContext.chunks,
      });
    }

    return NextResponse.json({
      answer: appendCitationFallback(answer, locale, rigContext.sources),
      sources: rigContext.sources,
      intent: rigContext.intent,
    });
  } catch (error) {
    console.error("Chat route error:", error);

    return NextResponse.json(
      {
        error: "Chat service unavailable",
      },
      { status: 500 }
    );
  }
}
