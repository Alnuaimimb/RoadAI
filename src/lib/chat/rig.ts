import type { AppLocale } from "@/lib/constants";
import { getViolationStatusLabel, getViolationTypeLabel } from "@/lib/constants";
import { getAdminDb } from "@/lib/firebase/admin";
import { Timestamp } from "firebase-admin/firestore";
import {
  buildPolicyChunks,
  type KnowledgeChunk,
  type KnowledgeSourceType,
  type RankedKnowledgeChunk,
} from "@/lib/chat/policy-knowledge";

export type RigIntent = "violations" | "policy" | "mixed";

export interface ChatSource {
  citation: string;
  title: string;
  sourceType: KnowledgeSourceType;
}

export interface RigContext {
  inDomain: boolean;
  intent: RigIntent;
  contextText: string;
  chunks: RankedKnowledgeChunk[];
  sources: ChatSource[];
}

interface RawViolationRecord {
  plateNumber?: unknown;
  violationType?: unknown;
  status?: unknown;
  confidence?: unknown;
  cameraId?: unknown;
  cameraName?: unknown;
  timestamp?: unknown;
  notes?: unknown;
  verifiedBy?: unknown;
  verifiedAt?: unknown;
}

interface ViolationSnapshot {
  id: string;
  plateNumber: string;
  violationType: string;
  status: string;
  confidence: number;
  cameraId: string;
  cameraName: string;
  timestamp: Date | null;
  notes: string;
  verifiedBy: string;
  verifiedAt: Date | null;
}

const TOKEN_PATTERN = /[A-Za-z0-9\u0600-\u06FF]+/g;
const STOP_WORDS = new Set([
  "the",
  "and",
  "for",
  "with",
  "from",
  "that",
  "this",
  "are",
  "was",
  "were",
  "what",
  "when",
  "where",
  "why",
  "how",
  "can",
  "you",
  "your",
  "الى",
  "على",
  "في",
  "من",
  "عن",
  "هل",
  "ما",
  "ماذا",
  "كيف",
  "هذا",
  "هذه",
  "هناك",
  "مع",
  "بعد",
  "قبل",
  "غير",
  "الى",
]);

const VIOLATION_TERMS = [
  "violation",
  "violations",
  "plate",
  "camera",
  "pending",
  "verified",
  "rejected",
  "tint",
  "illegal",
  "damaged",
  "body",
  "broken",
  "window",
  "مخالفة",
  "مخالفات",
  "لوحة",
  "كاميرا",
  "قيد",
  "مراجعة",
  "تم",
  "التحقق",
  "مرفوض",
  "تظليل",
  "هيكل",
  "متضرر",
  "زجاج",
  "مكسور",
];

const POLICY_TERMS = [
  "policy",
  "policies",
  "law",
  "regulation",
  "fine",
  "fines",
  "penalty",
  "legal",
  "uae",
  "dubai",
  "abu",
  "dhabi",
  "ministry",
  "قانون",
  "سياسة",
  "سياسات",
  "لوائح",
  "لائحة",
  "غرامة",
  "غرامات",
  "عقوبة",
  "قانوني",
  "الإمارات",
  "الامارات",
  "دبي",
  "أبو",
  "ابوظبي",
  "ظبي",
  "وزارة",
  "مرور",
];

const VIOLATION_LIMIT = 220;

function normalize(value: string): string {
  return value.toLowerCase().replace(/[_-]+/g, " ").trim();
}

function tokenize(value: string): string[] {
  const rawTokens = normalize(value).match(TOKEN_PATTERN) ?? [];
  return rawTokens.filter((token) => token.length > 1 && !STOP_WORDS.has(token));
}

function countTermHits(value: string, terms: string[]): number {
  const text = normalize(value);
  return terms.reduce((count, term) => (text.includes(term) ? count + 1 : count), 0);
}

function toDate(value: unknown): Date | null {
  if (!value) return null;
  if (value instanceof Date) return value;
  if (value instanceof Timestamp) return value.toDate();
  if (typeof value === "string" || typeof value === "number") {
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  if (
    typeof value === "object" &&
    value !== null &&
    "toDate" in value &&
    typeof (value as { toDate?: unknown }).toDate === "function"
  ) {
    const parsed = (value as { toDate: () => Date }).toDate();
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  return null;
}

function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function asNumber(value: unknown, fallback = 0): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function formatDate(date: Date | null): string {
  if (!date) return "N/A";
  return date.toISOString();
}

function topEntries(record: Record<string, number>, limit: number): Array<[string, number]> {
  return Object.entries(record)
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit);
}

async function fetchViolations(): Promise<ViolationSnapshot[]> {
  const snapshot = await getAdminDb()
    .collection("violations")
    .orderBy("timestamp", "desc")
    .limit(VIOLATION_LIMIT)
    .get();

  return snapshot.docs.map((doc) => {
    const data = (doc.data() ?? {}) as RawViolationRecord;

    return {
      id: doc.id,
      plateNumber: asString(data.plateNumber, "UNKNOWN"),
      violationType: asString(data.violationType, "unknown"),
      status: asString(data.status, "pending"),
      confidence: asNumber(data.confidence, 0),
      cameraId: asString(data.cameraId, "unknown"),
      cameraName: asString(data.cameraName, "Unknown camera"),
      timestamp: toDate(data.timestamp),
      notes: asString(data.notes),
      verifiedBy: asString(data.verifiedBy),
      verifiedAt: toDate(data.verifiedAt),
    };
  });
}

function buildViolationChunks(
  violations: ViolationSnapshot[],
  locale: AppLocale
): KnowledgeChunk[] {
  return violations.map((violation, index) => {
    const citation = `V${index + 1}`;
    const typeLabel = getViolationTypeLabel(violation.violationType, locale);
    const statusLabel = getViolationStatusLabel(violation.status, locale);
    const noteSnippet = violation.notes ? ` Notes: ${violation.notes}` : "";

    return {
      id: violation.id,
      citation,
      sourceType: "violation",
      title:
        locale === "ar"
          ? `مخالفة ${violation.plateNumber}`
          : `Violation ${violation.plateNumber}`,
      content:
        locale === "ar"
          ? [
              `النوع: ${typeLabel} (${violation.violationType})`,
              `الحالة: ${statusLabel} (${violation.status})`,
              `الكاميرا: ${violation.cameraName} (${violation.cameraId})`,
              `الثقة: ${Math.round(violation.confidence * 100)}%`,
              `الوقت: ${formatDate(violation.timestamp)}`,
              violation.verifiedBy
                ? `تمت المراجعة بواسطة: ${violation.verifiedBy} في ${formatDate(
                    violation.verifiedAt
                  )}`
                : "",
              violation.notes ? `ملاحظات: ${violation.notes}` : "",
            ]
              .filter(Boolean)
              .join("\n")
          : [
              `Type: ${typeLabel} (${violation.violationType})`,
              `Status: ${statusLabel} (${violation.status})`,
              `Camera: ${violation.cameraName} (${violation.cameraId})`,
              `Confidence: ${Math.round(violation.confidence * 100)}%`,
              `Timestamp: ${formatDate(violation.timestamp)}`,
              violation.verifiedBy
                ? `Reviewed by: ${violation.verifiedBy} at ${formatDate(
                    violation.verifiedAt
                  )}`
                : "",
              noteSnippet,
            ]
              .filter(Boolean)
              .join("\n"),
    };
  });
}

function buildSummaryChunk(
  violations: ViolationSnapshot[],
  locale: AppLocale
): KnowledgeChunk {
  const statusCounts: Record<string, number> = {};
  const typeCounts: Record<string, number> = {};
  const cameraCounts: Record<string, number> = {};
  const hourlyCounts = Array.from({ length: 24 }, () => 0);

  let earliest: Date | null = null;
  let latest: Date | null = null;

  violations.forEach((violation) => {
    statusCounts[violation.status] = (statusCounts[violation.status] || 0) + 1;
    typeCounts[violation.violationType] =
      (typeCounts[violation.violationType] || 0) + 1;
    cameraCounts[violation.cameraName] = (cameraCounts[violation.cameraName] || 0) + 1;

    if (violation.timestamp) {
      const hour = violation.timestamp.getHours();
      hourlyCounts[hour] += 1;

      if (!earliest || violation.timestamp < earliest) earliest = violation.timestamp;
      if (!latest || violation.timestamp > latest) latest = violation.timestamp;
    }
  });

  const peakHour = hourlyCounts.reduce(
    (bestHour, count, hour, arr) => (count > arr[bestHour] ? hour : bestHour),
    0
  );

  const topTypes = topEntries(typeCounts, 3);
  const topCameras = topEntries(cameraCounts, 3);

  const totalViolations = violations.length;
  const pendingCount = statusCounts.pending || 0;
  const verifiedCount = statusCounts.verified || 0;
  const rejectedCount = statusCounts.rejected || 0;

  const topTypeText = topTypes
    .map(([type, count]) => `${getViolationTypeLabel(type, locale)} (${count})`)
    .join(locale === "ar" ? "، " : ", ");

  const topCameraText = topCameras
    .map(([camera, count]) => `${camera} (${count})`)
    .join(locale === "ar" ? "، " : ", ");

  return {
    id: "summary",
    citation: "S1",
    sourceType: "summary",
    title: locale === "ar" ? "ملخص النظام" : "System Summary",
    content:
      locale === "ar"
        ? [
            `إجمالي المخالفات في البيانات المتاحة: ${totalViolations}`,
            `قيد المراجعة: ${pendingCount} | تم التحقق: ${verifiedCount} | مرفوض: ${rejectedCount}`,
            topTypeText ? `أكثر الأنواع: ${topTypeText}` : "",
            topCameraText ? `أكثر الكاميرات نشاطًا: ${topCameraText}` : "",
            `ساعة الذروة: ${peakHour.toString().padStart(2, "0")}:00`,
            earliest ? `بداية نطاق البيانات: ${formatDate(earliest)}` : "",
            latest ? `نهاية نطاق البيانات: ${formatDate(latest)}` : "",
          ]
            .filter(Boolean)
            .join("\n")
        : [
            `Total violations in available data: ${totalViolations}`,
            `Pending: ${pendingCount} | Verified: ${verifiedCount} | Rejected: ${rejectedCount}`,
            topTypeText ? `Top violation types: ${topTypeText}` : "",
            topCameraText ? `Most active cameras: ${topCameraText}` : "",
            `Peak hour: ${peakHour.toString().padStart(2, "0")}:00`,
            earliest ? `Data range start: ${formatDate(earliest)}` : "",
            latest ? `Data range end: ${formatDate(latest)}` : "",
          ]
            .filter(Boolean)
            .join("\n"),
  };
}

function detectIntent(question: string): RigIntent {
  const violationHits = countTermHits(question, VIOLATION_TERMS);
  const policyHits = countTermHits(question, POLICY_TERMS);

  const maxHits = Math.max(violationHits, policyHits);
  if (maxHits === 0) return "mixed";

  const winners = [
    violationHits === maxHits ? "violations" : null,
    policyHits === maxHits ? "policy" : null,
  ].filter(Boolean) as RigIntent[];

  return winners.length === 1 ? winners[0] : "mixed";
}

export function isInRigDomain(question: string): boolean {
  if (!question.trim()) return false;
  const violationHits = countTermHits(question, VIOLATION_TERMS);
  const policyHits = countTermHits(question, POLICY_TERMS);
  return violationHits + policyHits > 0;
}

function scoreChunk(question: string, intent: RigIntent, chunk: KnowledgeChunk): number {
  const questionTokens = tokenize(question);
  if (questionTokens.length === 0) return chunk.sourceType === "summary" ? 1 : 0;

  const searchableText = `${chunk.title}\n${chunk.content}`;
  const chunkTokens = new Set(tokenize(searchableText));

  let overlap = 0;
  questionTokens.forEach((token) => {
    if (chunkTokens.has(token)) {
      overlap += 1;
    }
  });

  const normalizedQuestion = normalize(question);
  const normalizedChunk = normalize(searchableText);
  const phraseBoost =
    normalizedQuestion.length > 6 && normalizedChunk.includes(normalizedQuestion) ? 4 : 0;

  let intentBoost = 0;
  if (intent === "violations" && (chunk.sourceType === "violation" || chunk.sourceType === "summary")) {
    intentBoost += 3;
  }
  if (intent === "policy" && chunk.sourceType === "policy") {
    intentBoost += 4;
  }
  if (intent === "mixed") {
    intentBoost += chunk.sourceType === "summary" ? 2 : 1;
  }

  return overlap * 2 + phraseBoost + intentBoost;
}

function selectChunks(
  ranked: RankedKnowledgeChunk[],
  intent: RigIntent
): RankedKnowledgeChunk[] {
  const selected: RankedKnowledgeChunk[] = [];
  const seen = new Set<string>();

  const pushIfMissing = (chunk: RankedKnowledgeChunk | undefined) => {
    if (!chunk || seen.has(chunk.citation)) return;
    selected.push(chunk);
    seen.add(chunk.citation);
  };

  pushIfMissing(ranked.find((chunk) => chunk.sourceType === "summary"));

  ranked.forEach((chunk) => {
    if (selected.length >= 10) return;
    if (chunk.score <= 0) return;
    pushIfMissing(chunk);
  });

  if (intent === "policy" || intent === "mixed") {
    const policyChunks = ranked.filter((chunk) => chunk.sourceType === "policy");
    policyChunks.slice(0, 3).forEach((chunk) => {
      if (selected.length < 10) {
        pushIfMissing(chunk);
      }
    });
  }

  return selected.slice(0, 10);
}

export async function buildRigContext(
  question: string,
  locale: AppLocale
): Promise<RigContext> {
  const intent = detectIntent(question);
  const inDomain = isInRigDomain(question);

  if (!inDomain) {
    return {
      inDomain,
      intent,
      contextText: "",
      chunks: [],
      sources: [],
    };
  }

  let violations: ViolationSnapshot[] = [];

  try {
    violations = await fetchViolations();
  } catch (error) {
    console.error("RIG retrieval error:", error);
  }

  const policyChunks = buildPolicyChunks(locale);
  const summaryChunk = buildSummaryChunk(violations, locale);
  const violationChunks = buildViolationChunks(violations, locale);

  const allChunks = [
    summaryChunk,
    ...policyChunks,
    ...violationChunks,
  ];

  const ranked = allChunks
    .map((chunk) => ({
      ...chunk,
      score: scoreChunk(question, intent, chunk),
    }))
    .sort((a, b) => b.score - a.score);

  const selected = selectChunks(ranked, intent);

  const contextText = selected
    .map((chunk) => `[${chunk.citation}] ${chunk.title}\n${chunk.content}`)
    .join("\n\n");

  const sources = selected.map((chunk) => ({
    citation: chunk.citation,
    title: chunk.title,
    sourceType: chunk.sourceType,
  }));

  return {
    inDomain,
    intent,
    contextText,
    chunks: selected,
    sources,
  };
}

export function getRigOutOfScopeMessage(locale: AppLocale): string {
  if (locale === "ar") {
    return [
      "أستطيع المساعدة فقط في مخالفات الطرق وسياسات المرور في الإمارات.",
      "يرجى إعادة صياغة سؤالك ضمن أحد هذه المجالات.",
      "أمثلة: ما أكثر المخالفات شيوعًا؟ ما القاعدة المرتبطة بتجاوز الإشارة الحمراء؟",
    ].join("\n");
  }

  return [
    "I can only help with road violations and UAE traffic policy validation.",
    "Please rephrase your question within those domains.",
    "Examples: What are the most common violations? Which policy applies to red-light violations?",
  ].join("\n");
}
