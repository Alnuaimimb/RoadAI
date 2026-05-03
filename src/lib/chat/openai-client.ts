import type { AppLocale } from "@/lib/constants";
import type { RigIntent } from "@/lib/chat/rig";

export interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}

interface GenerateAnswerInput {
  locale: AppLocale;
  intent: RigIntent;
  context: string;
  conversation: ChatTurn[];
}

interface OpenAIChatCompletionResponse {
  choices?: Array<{
    message?: {
      content?:
        | string
        | Array<{
            type?: string;
            text?: string;
          }>;
    };
  }>;
}

function buildSystemInstruction(locale: AppLocale, intent: RigIntent): string {
  const languageInstruction =
    locale === "ar"
      ? "Respond in Arabic unless the user explicitly asks for English."
      : "Respond in English unless the user explicitly asks for Arabic.";

  const focusInstruction =
    intent === "violations"
      ? "Prioritize violation records, statuses, camera events, and evidence workflow."
      : intent === "policy"
      ? "Prioritize UAE traffic policy interpretation and validation workflow."
      : "Balance violations and policy context based on the user question.";

  return [
    "You are the RoadWatch RIG Assistant (Retrieval + Intent Guard).",
    "Allowed domain: road violations and UAE traffic policy validation only.",
    "Never answer unrelated questions.",
    "Use only the provided context and conversation history.",
    "If data is missing, say that explicitly and ask a focused follow-up question.",
    "When citing facts, include citations in square brackets like [S1], [A3], [V5], [P2].",
    "For policy answers, remind the user to verify final legal decisions with official UAE/emirate channels.",
    languageInstruction,
    focusInstruction,
  ].join(" ");
}

function extractAssistantText(payload: OpenAIChatCompletionResponse): string {
  const messageContent = payload.choices?.[0]?.message?.content;

  if (typeof messageContent === "string") {
    return messageContent.trim();
  }

  if (Array.isArray(messageContent)) {
    return messageContent
      .map((part) => (part.type === "text" && part.text ? part.text : ""))
      .join("\n")
      .trim();
  }

  return "";
}

export async function generateRigAnswer({
  locale,
  intent,
  context,
  conversation,
}: GenerateAnswerInput): Promise<string> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error("OPENAI_API_KEY is not configured.");
  }

  const model = process.env.OPENAI_MODEL || "gpt-4.1-mini";
  const endpoint = process.env.OPENAI_API_URL || "https://api.openai.com/v1/chat/completions";

  const safeContext = context.slice(0, 15000);
  const recentConversation = conversation.slice(-10);

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.2,
      messages: [
        {
          role: "system",
          content: buildSystemInstruction(locale, intent),
        },
        {
          role: "system",
          content: `Knowledge context:\n${safeContext}`,
        },
        ...recentConversation,
      ],
    }),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`OpenAI request failed (${response.status}): ${errorBody}`);
  }

  const payload = (await response.json()) as OpenAIChatCompletionResponse;
  const answer = extractAssistantText(payload);

  if (!answer) {
    throw new Error("OpenAI returned an empty response.");
  }

  return answer;
}
