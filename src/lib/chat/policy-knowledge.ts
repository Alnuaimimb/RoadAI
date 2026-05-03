import type { AppLocale } from "@/lib/constants";

export type KnowledgeSourceType = "summary" | "violation" | "policy";

export interface KnowledgeChunk {
  id: string;
  citation: string;
  sourceType: KnowledgeSourceType;
  title: string;
  content: string;
}

export interface RankedKnowledgeChunk extends KnowledgeChunk {
  score: number;
}

interface PolicyRecord {
  id: string;
  titleEn: string;
  titleAr: string;
  summaryEn: string;
  summaryAr: string;
  referenceEn: string;
  referenceAr: string;
}

const UAE_POLICY_RECORDS: PolicyRecord[] = [
  {
    id: "P1",
    titleEn: "Speed Limits and Camera Enforcement",
    titleAr: "حدود السرعة وتطبيق الكاميرات",
    summaryEn:
      "Drivers must follow posted speed limits for each road segment. Limits and buffer policies can vary by emirate and road authority, so enforcement should always rely on the signed limit and current local rules.",
    summaryAr:
      "يجب على السائق الالتزام بحدود السرعة المعلنة على كل طريق. قد تختلف سياسات الحد والهوامش بين الإمارات والجهات المنظمة، لذلك يعتمد التطبيق دائمًا على اللوحات الرسمية والتعليمات المحلية الحالية.",
    referenceEn: "UAE federal traffic framework and emirate road authority guidance",
    referenceAr: "الإطار الاتحادي للمرور في الإمارات وإرشادات جهات الطرق المحلية",
  },
  {
    id: "P2",
    titleEn: "Red Light Compliance",
    titleAr: "الالتزام بالإشارة الحمراء",
    summaryEn:
      "Crossing a red signal is treated as a severe traffic violation. Local police workflows often include strict penalties and incident review, especially when risk to pedestrians or intersections is high.",
    summaryAr:
      "تجاوز الإشارة الحمراء يعد مخالفة مرورية جسيمة. غالبًا ما تشمل إجراءات الشرطة المحلية عقوبات مشددة ومراجعة للحادث، خصوصًا عند ارتفاع الخطر على المشاة أو التقاطعات.",
    referenceEn: "Emirate police traffic penalty schedules",
    referenceAr: "جداول مخالفات المرور لدى قيادات الشرطة المحلية",
  },
  {
    id: "P3",
    titleEn: "Seatbelt and Occupant Safety",
    titleAr: "حزام الأمان وسلامة الركاب",
    summaryEn:
      "Seatbelt use is mandatory for vehicle occupants according to UAE traffic safety rules. Child restraint requirements apply by age/height and must be checked against current official guidance.",
    summaryAr:
      "ارتداء حزام الأمان إلزامي لركاب المركبة وفق قواعد السلامة المرورية في الإمارات. كما تنطبق متطلبات مقاعد الأطفال حسب العمر أو الطول ويجب التحقق منها وفق الإرشادات الرسمية الحالية.",
    referenceEn: "UAE road safety regulations and ministry guidance",
    referenceAr: "لوائح السلامة المرورية في الإمارات وتعليمات الجهات الرسمية",
  },
  {
    id: "P4",
    titleEn: "Mobile Phone and Distracted Driving",
    titleAr: "استخدام الهاتف والتشتيت أثناء القيادة",
    summaryEn:
      "Using a handheld mobile device while driving is prohibited. Enforcement systems should treat clear phone-use events as safety-critical and route them for prompt review.",
    summaryAr:
      "استخدام الهاتف المحمول باليد أثناء القيادة محظور. يجب على أنظمة المراقبة اعتبار أحداث استخدام الهاتف الواضحة كحالات عالية الخطورة وتحويلها للمراجعة السريعة.",
    referenceEn: "UAE distracted driving provisions",
    referenceAr: "أحكام القيادة المشتتة في أنظمة المرور الإماراتية",
  },
  {
    id: "P5",
    titleEn: "Wrong-way, Illegal Turn, and Lane Discipline",
    titleAr: "السير عكس الاتجاه والانعطاف غير القانوني والالتزام بالمسار",
    summaryEn:
      "Wrong-way movement and unsafe/illegal turning are major hazards. Operators should validate lane direction, signage context, and camera angle before final verification.",
    summaryAr:
      "السير عكس الاتجاه والانعطاف غير الآمن أو غير القانوني من أخطر المخالفات. يجب على المشغل التحقق من اتجاه المسار ولوحات الطريق وزاوية الكاميرا قبل اعتماد المخالفة.",
    referenceEn: "UAE traffic behavior rules and road signage regulations",
    referenceAr: "قواعد السلوك المروري في الإمارات ولوائح الإشارات المرورية",
  },
  {
    id: "P6",
    titleEn: "Illegal Parking and Obstruction",
    titleAr: "الوقوف غير القانوني وإعاقة الحركة",
    summaryEn:
      "Illegal parking is evaluated by zone rules, signage, and obstruction impact. Validation should include location evidence and whether emergency, pedestrian, or traffic flow is blocked.",
    summaryAr:
      "تُقيَّم مخالفة الوقوف غير القانوني حسب قواعد المنطقة واللوحات ومدى إعاقة الحركة. يجب أن تتضمن المراجعة دليل الموقع وما إذا كان هناك تعطيل للطوارئ أو المشاة أو السير.",
    referenceEn: "Municipal parking and traffic enforcement guidance",
    referenceAr: "إرشادات البلديات والجهات المرورية الخاصة بالوقوف والتنفيذ",
  },
  {
    id: "P7",
    titleEn: "Evidence and Audit Trail",
    titleAr: "الأدلة وسجل المراجعة",
    summaryEn:
      "Violation decisions should be traceable through evidence, confidence, operator notes, and audit actions. Appeals and quality control rely on complete timestamps and reviewer attribution.",
    summaryAr:
      "يجب أن تكون قرارات المخالفات قابلة للتتبع عبر الأدلة ونسبة الثقة وملاحظات المشغل وسجل الإجراءات. تعتمد الاعتراضات وضبط الجودة على التوقيتات الكاملة وتوثيق المراجع.",
    referenceEn: "Operational best practices for automated traffic enforcement",
    referenceAr: "أفضل الممارسات التشغيلية لأنظمة ضبط المخالفات الآلية",
  },
  {
    id: "P8",
    titleEn: "Policy Validation Workflow",
    titleAr: "آلية التحقق من السياسات",
    summaryEn:
      "For final legal confirmation, cross-check current emirate-specific rules with official portals before issuing external decisions. This assistant provides operational guidance, not formal legal advice.",
    summaryAr:
      "للتأكيد القانوني النهائي، يجب مطابقة القواعد الحالية الخاصة بكل إمارة عبر القنوات الرسمية قبل إصدار قرارات خارجية. هذا المساعد يقدم إرشادًا تشغيليًا وليس فتوى قانونية رسمية.",
    referenceEn: "MOI UAE and emirate police official channels",
    referenceAr: "قنوات وزارة الداخلية الإماراتية والشرطة المحلية الرسمية",
  },
];

export function buildPolicyChunks(locale: AppLocale): KnowledgeChunk[] {
  return UAE_POLICY_RECORDS.map((record) => ({
    id: record.id,
    citation: record.id,
    sourceType: "policy",
    title: locale === "ar" ? record.titleAr : record.titleEn,
    content:
      locale === "ar"
        ? `${record.summaryAr}\nالمرجع: ${record.referenceAr}`
        : `${record.summaryEn}\nReference: ${record.referenceEn}`,
  }));
}
