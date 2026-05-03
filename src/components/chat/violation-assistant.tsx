"use client";

import { FormEvent, KeyboardEvent, useEffect, useMemo, useRef, useState } from "react";
import { Bot, Loader2, SendHorizontal, ShieldCheck, UserRound } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useLocale } from "@/hooks/use-locale";
import { auth } from "@/lib/firebase/client";

interface ChatSource {
  citation: string;
  title: string;
  sourceType: "summary" | "violation" | "policy";
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: ChatSource[];
}

const CHAT_COPY = {
  ar: {
    title: "مساعد المخالفات",
    description:
      "مساعد RIG مخصص لبيانات المخالفات وسياسات المرور في الإمارات فقط.",
    scopedLabel: "نطاق محدود",
    scopeTagViolations: "المخالفات",
    scopeTagPolicy: "سياسات الإمارات",
    placeholder: "اكتب سؤالك هنا...",
    send: "إرسال",
    thinking: "جارٍ التحليل...",
    authError: "لا توجد جلسة مستخدم نشطة. سجّل الدخول مرة أخرى.",
    genericError: "تعذر إكمال الطلب الآن. حاول مرة أخرى.",
    sources: "المصادر",
    userLabel: "المستخدم",
    assistantLabel: "المساعد",
    domainNote:
      "ملاحظة: للإقرار القانوني النهائي، طابق النتائج دائمًا مع القنوات الرسمية في الإمارات/الإمارة.",
    quickPrompts: [
      "ما أكثر المخالفات شيوعًا في البيانات الحالية؟",
      "ما السياسة المرتبطة باستخدام الهاتف أثناء القيادة؟",
    ],
    welcome:
      "مرحبًا. يمكنني مساعدتك في تحليل المخالفات والتحقق التشغيلي من سياسات المرور في الإمارات.",
  },
  en: {
    title: "Violations Assistant",
    description:
      "A scoped RIG assistant for violations data and UAE traffic policy validation only.",
    scopedLabel: "Scoped",
    scopeTagViolations: "Violations",
    scopeTagPolicy: "UAE Policy",
    placeholder: "Ask your question...",
    send: "Send",
    thinking: "Analyzing...",
    authError: "No active user session. Please sign in again.",
    genericError: "Unable to complete your request right now. Please try again.",
    sources: "Sources",
    userLabel: "User",
    assistantLabel: "Assistant",
    domainNote:
      "Note: For final legal confirmation, always verify outcomes with official UAE/emirate channels.",
    quickPrompts: [
      "What are the most common violations in the current data?",
      "Which policy applies to mobile phone usage while driving?",
    ],
    welcome:
      "Hello. I can help analyze violations and support operational UAE traffic policy validation.",
  },
} as const;

function createMessage(
  role: "user" | "assistant",
  content: string,
  sources?: ChatSource[]
): ChatMessage {
  return {
    id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    role,
    content,
    sources,
  };
}

export function ViolationAssistant() {
  const { locale } = useLocale();
  const copy = CHAT_COPY[locale];
  const [messages, setMessages] = useState<ChatMessage[]>([
    createMessage("assistant", copy.welcome),
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setMessages([createMessage("assistant", copy.welcome)]);
    setError(null);
    setInput("");
  }, [copy.welcome]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading]);

  const canSend = useMemo(() => {
    return input.trim().length > 0 && !loading;
  }, [input, loading]);

  const sendMessage = async (rawQuestion?: string) => {
    const question = (rawQuestion ?? input).trim();
    if (!question || loading) {
      return;
    }

    const userMessage = createMessage("user", question);
    const conversationForRequest = [...messages, userMessage].map((message) => ({
      role: message.role,
      content: message.content,
    }));

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setError(null);
    setLoading(true);

    try {
      const firebaseUser = auth.currentUser;
      if (!firebaseUser) {
        throw new Error(copy.authError);
      }

      const token = await firebaseUser.getIdToken();

      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          locale,
          messages: conversationForRequest,
        }),
      });

      if (!response.ok) {
        const errorPayload = (await response.json().catch(() => null)) as
          | { error?: string }
          | null;

        throw new Error(errorPayload?.error || copy.genericError);
      }

      const payload = (await response.json()) as {
        answer: string;
        sources?: ChatSource[];
      };

      setMessages((prev) => [
        ...prev,
        createMessage("assistant", payload.answer, payload.sources ?? []),
      ]);
    } catch (caughtError) {
      const message =
        caughtError instanceof Error && caughtError.message
          ? caughtError.message
          : copy.genericError;
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    await sendMessage();
  };

  const onComposerKeyDown = async (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      if (canSend) {
        await sendMessage();
      }
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={copy.title}
        description={copy.description}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline" className="rounded-full px-3 py-1 text-xs">
              <ShieldCheck className="me-1 h-3.5 w-3.5" />
              {copy.scopedLabel}
            </Badge>
            <Badge variant="secondary" className="rounded-full px-3 py-1 text-xs">
              {copy.scopeTagViolations}
            </Badge>
            <Badge variant="secondary" className="rounded-full px-3 py-1 text-xs">
              {copy.scopeTagPolicy}
            </Badge>
          </div>
        }
      />

      <div className="flex flex-wrap gap-2">
        {copy.quickPrompts.map((prompt) => (
          <Button
            key={prompt}
            type="button"
            variant="outline"
            size="sm"
            disabled={loading}
            onClick={() => sendMessage(prompt)}
            className="rounded-full"
          >
            {prompt}
          </Button>
        ))}
      </div>

      <Card className="border-border/70 shadow-none">
        <CardHeader className="border-b border-border/70 pb-4">
          <CardTitle className="flex items-center gap-2 text-base">
            <Bot className="h-4 w-4 text-primary" />
            {copy.title}
          </CardTitle>
        </CardHeader>

        <CardContent className="space-y-4 p-4">
          <div
            ref={scrollRef}
            className="h-[52vh] min-h-[360px] space-y-3 overflow-y-auto rounded-lg border border-border/70 bg-background/30 p-3"
          >
            {messages.map((message) => {
              const isUser = message.role === "user";

              return (
                <div
                  key={message.id}
                  className={cn("flex", isUser ? "justify-end" : "justify-start")}
                >
                  <div
                    className={cn(
                      "max-w-[85%] rounded-2xl px-3 py-2 text-sm",
                      isUser
                        ? "bg-primary text-primary-foreground"
                        : "border border-border/70 bg-muted/40 text-foreground"
                    )}
                  >
                    <p className="mb-1 flex items-center gap-1 text-xs font-semibold opacity-70">
                      {isUser ? (
                        <>
                          <UserRound className="h-3.5 w-3.5" />
                          {copy.userLabel}
                        </>
                      ) : (
                        <>
                          <Bot className="h-3.5 w-3.5" />
                          {copy.assistantLabel}
                        </>
                      )}
                    </p>
                    <p className="whitespace-pre-wrap leading-relaxed">{message.content}</p>

                    {!isUser && message.sources && message.sources.length > 0 && (
                      <div className="mt-3 space-y-1">
                        <p className="text-[11px] font-semibold uppercase tracking-wide opacity-70">
                          {copy.sources}
                        </p>
                        <div className="flex flex-wrap gap-1">
                          {message.sources.map((source) => (
                            <Badge
                              key={`${message.id}-${source.citation}-${source.title}`}
                              variant="outline"
                              className="rounded-full px-2 py-0.5 text-[11px]"
                            >
                              [{source.citation}] {source.title}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {loading && (
              <div className="flex justify-start">
                <div className="inline-flex items-center gap-2 rounded-xl border border-border/70 bg-muted/40 px-3 py-2 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {copy.thinking}
                </div>
              </div>
            )}
          </div>

          {error && (
            <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          )}

          <form onSubmit={onSubmit} className="space-y-3">
            <Textarea
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={onComposerKeyDown}
              placeholder={copy.placeholder}
              rows={3}
              maxLength={2500}
              className="resize-none"
              disabled={loading}
            />
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs text-muted-foreground">{copy.domainNote}</p>
              <Button type="submit" disabled={!canSend} className="min-w-24">
                <SendHorizontal className="me-2 h-4 w-4" />
                {copy.send}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
