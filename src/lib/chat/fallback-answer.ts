import type { AppLocale } from "@/lib/constants";
import type { RankedKnowledgeChunk } from "@/lib/chat/policy-knowledge";
import type { RigIntent } from "@/lib/chat/rig";

interface FallbackAnswerInput {
  locale: AppLocale;
  intent: RigIntent;
  question: string;
  chunks: RankedKnowledgeChunk[];
}

function summarizeChunk(chunk: RankedKnowledgeChunk, locale: AppLocale): string {
  const lines = chunk.content
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 2);

  const summary = lines.join(locale === "ar" ? " | " : " | ");
  return `- [${chunk.citation}] ${chunk.title}: ${summary}`;
}

function getIntentLabel(intent: RigIntent, locale: AppLocale): string {
  if (locale === "ar") {
    if (intent === "violations") return "المخالفات";
    if (intent === "policy") return "سياسات المرور";
    return "المخالفات وسياسات المرور";
  }

  if (intent === "violations") return "violations";
  if (intent === "policy") return "traffic policy";
  return "violations and traffic policy";
}

export function generateFallbackRigAnswer({
  locale,
  intent,
  question,
  chunks,
}: FallbackAnswerInput): string {
  const topChunks = chunks.slice(0, 4);

  if (locale === "ar") {
    if (topChunks.length === 0) {
      return [
        "لا توجد سياقات كافية للإجابة الآن.",
        "حاول تحديد الفترة الزمنية أو نوع المخالفة أو الكاميرا المطلوبة.",
      ].join("\n");
    }

    const summaries = topChunks.map((chunk) => summarizeChunk(chunk, locale)).join("\n");

    return [
      `تم إنشاء رد احتياطي من بيانات الاسترجاع فقط لسؤالك حول ${getIntentLabel(intent, locale)}:`,
      question,
      "",
      summaries,
      "",
      "للحصول على رد توليدي كامل، فعّل OPENAI_API_KEY في بيئة الخادم.",
      "للتأكيد القانوني النهائي، راجع القنوات الرسمية في الإمارات/الإمارة.",
    ].join("\n");
  }

  if (topChunks.length === 0) {
    return [
      "There is not enough retrieved context to answer right now.",
      "Try narrowing your question by time range, violation type, or camera.",
    ].join("\n");
  }

  const summaries = topChunks.map((chunk) => summarizeChunk(chunk, locale)).join("\n");

  return [
    `Generated a retrieval-only fallback answer for your ${getIntentLabel(intent, locale)} question:`,
    question,
    "",
    summaries,
    "",
    "For full generative answers, configure OPENAI_API_KEY on the server.",
    "For final legal confirmation, verify with official UAE/emirate channels.",
  ].join("\n");
}
