"use client";

import {
  type CSSProperties,
  type FormEvent,
  type KeyboardEvent,
  type PointerEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { usePathname } from "next/navigation";
import {
  Bot,
  ChevronDown,
  GripVertical,
  Loader2,
  MessageCircle,
  SendHorizontal,
  ShieldCheck,
  UserRound,
  X,
} from "lucide-react";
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
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: ChatSource[];
}

interface WidgetPosition {
  x: number;
  y: number;
}

interface WidgetDragState {
  pointerId: number;
  startX: number;
  startY: number;
  origin: WidgetPosition;
  moved: boolean;
}

const WIDGET_POSITION_STORAGE_KEY = "roadwatch:floating-assistant-position";
const WIDGET_HIDDEN_STORAGE_KEY = "roadwatch:floating-assistant-hidden";
const WIDGET_EDGE_GAP = 24;
const WIDGET_MOBILE_EDGE_GAP = 16;
const WIDGET_MIN_VISIBLE_GAP = 12;
const WIDGET_PANEL_GAP = 12;
const DRAG_CLICK_THRESHOLD = 5;

const WIDGET_COPY = {
  ar: {
    launcher: "فتح المساعد",
    title: "مساعد المخالفات",
    subtitle: "RIG: مخالفات + سياسات الإمارات",
    placeholder: "اسأل عن المخالفات...",
    send: "إرسال",
    thinking: "جارٍ التحليل...",
    sources: "المصادر",
    authError: "لا توجد جلسة نشطة. أعد تسجيل الدخول.",
    genericError: "تعذر تنفيذ الطلب الآن.",
    welcome: "أنا هنا للمخالفات وسياسات المرور فقط.",
    close: "إغلاق",
    hide: "إخفاء",
    restore: "استعادة المساعد",
    userLabel: "المستخدم",
    assistantLabel: "المساعد",
  },
  en: {
    launcher: "Open Assistant",
    title: "Violation Assistant",
    subtitle: "RIG: Violations + UAE Policy",
    placeholder: "Ask about violations...",
    send: "Send",
    thinking: "Analyzing...",
    sources: "Sources",
    authError: "No active session. Please sign in again.",
    genericError: "Unable to process your request right now.",
    welcome: "I can help with violations and UAE traffic policy only.",
    close: "Close",
    hide: "Hide",
    restore: "Restore Assistant",
    userLabel: "User",
    assistantLabel: "Assistant",
  },
} as const;

function getWidgetGap(): number {
  if (typeof window === "undefined") {
    return WIDGET_EDGE_GAP;
  }

  return window.innerWidth < 640 ? WIDGET_MOBILE_EDGE_GAP : WIDGET_EDGE_GAP;
}

function getWidgetSize(element: HTMLDivElement | null): {
  width: number;
  height: number;
} {
  const rect = element?.getBoundingClientRect();

  return {
    width: rect?.width || 220,
    height: rect?.height || 56,
  };
}

function getPanelSize(element: HTMLDivElement | null): {
  width: number;
  height: number;
} {
  const rect = element?.getBoundingClientRect();
  const viewportWidth = typeof window === "undefined" ? 380 : window.innerWidth;

  return {
    width: rect?.width || Math.min(viewportWidth * 0.92, 380),
    height: rect?.height || 520,
  };
}

function clampWidgetPosition(
  position: WidgetPosition,
  widgetElement: HTMLDivElement | null,
  panelElement: HTMLDivElement | null = null,
  isOpen = false,
  isArabic = false,
): WidgetPosition {
  if (typeof window === "undefined") {
    return position;
  }

  const { width, height } = getWidgetSize(widgetElement);
  const panelSize = isOpen ? getPanelSize(panelElement) : null;
  let minX = WIDGET_MIN_VISIBLE_GAP;
  let maxX = Math.max(
    WIDGET_MIN_VISIBLE_GAP,
    window.innerWidth - width - WIDGET_MIN_VISIBLE_GAP,
  );
  let minY = WIDGET_MIN_VISIBLE_GAP;
  let maxY = Math.max(
    WIDGET_MIN_VISIBLE_GAP,
    window.innerHeight - height - WIDGET_MIN_VISIBLE_GAP,
  );

  if (panelSize) {
    if (isArabic) {
      maxX = Math.min(
        maxX,
        window.innerWidth - panelSize.width - WIDGET_MIN_VISIBLE_GAP,
      );
    } else {
      minX = Math.max(minX, WIDGET_MIN_VISIBLE_GAP + panelSize.width - width);
    }

    minY = Math.max(
      minY,
      WIDGET_MIN_VISIBLE_GAP + panelSize.height + WIDGET_PANEL_GAP,
    );

    if (minX > maxX) {
      minX = WIDGET_MIN_VISIBLE_GAP;
      maxX = Math.max(
        WIDGET_MIN_VISIBLE_GAP,
        window.innerWidth - width - WIDGET_MIN_VISIBLE_GAP,
      );
    }

    if (minY > maxY) {
      minY = WIDGET_MIN_VISIBLE_GAP;
      maxY = Math.max(
        WIDGET_MIN_VISIBLE_GAP,
        window.innerHeight - height - WIDGET_MIN_VISIBLE_GAP,
      );
    }
  }

  return {
    x: Math.min(Math.max(minX, position.x), maxX),
    y: Math.min(Math.max(minY, position.y), maxY),
  };
}

function getDefaultWidgetPosition(
  element: HTMLDivElement | null,
  isArabic: boolean,
): WidgetPosition {
  if (typeof window === "undefined") {
    return { x: WIDGET_EDGE_GAP, y: WIDGET_EDGE_GAP };
  }

  const gap = getWidgetGap();
  const { width, height } = getWidgetSize(element);

  return clampWidgetPosition(
    {
      x: isArabic ? gap : window.innerWidth - width - gap,
      y: window.innerHeight - height - gap,
    },
    element,
    null,
    false,
    isArabic,
  );
}

function readStoredWidgetPosition(): WidgetPosition | null {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    const rawPosition = window.localStorage.getItem(
      WIDGET_POSITION_STORAGE_KEY,
    );
    if (!rawPosition) {
      return null;
    }

    const parsed = JSON.parse(rawPosition) as Partial<WidgetPosition>;
    if (typeof parsed.x === "number" && typeof parsed.y === "number") {
      return { x: parsed.x, y: parsed.y };
    }
  } catch {
    try {
      window.localStorage.removeItem(WIDGET_POSITION_STORAGE_KEY);
    } catch {
      return null;
    }
  }

  return null;
}

function saveWidgetPosition(position: WidgetPosition) {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.localStorage.setItem(
      WIDGET_POSITION_STORAGE_KEY,
      JSON.stringify(position),
    );
  } catch {
    return;
  }
}

function createMessage(
  role: "user" | "assistant",
  content: string,
  sources?: ChatSource[],
): ChatMessage {
  return {
    id: `float_msg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    role,
    content,
    sources,
  };
}

export function FloatingViolationChat() {
  const pathname = usePathname();
  const safePathname = pathname ?? "";
  const { locale } = useLocale();
  const copy = WIDGET_COPY[locale];
  const isArabic = locale === "ar";

  const [open, setOpen] = useState(false);
  const [widgetHidden, setWidgetHidden] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([
    createMessage("assistant", copy.welcome),
  ]);
  const [position, setPosition] = useState<WidgetPosition | null>(null);

  const widgetRef = useRef<HTMLDivElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<WidgetDragState | null>(null);
  const ignoreNextClickRef = useRef(false);

  const shouldHideWidget =
    safePathname.startsWith("/assistant") || safePathname.startsWith("/login");

  useEffect(() => {
    const isHidden = window.localStorage.getItem(WIDGET_HIDDEN_STORAGE_KEY) === "true";
    setWidgetHidden(isHidden);
  }, []);

  useEffect(() => {
    const storedPosition = readStoredWidgetPosition();
    const nextPosition = storedPosition
      ? clampWidgetPosition(
          storedPosition,
          widgetRef.current,
          panelRef.current,
          open,
          isArabic,
        )
      : getDefaultWidgetPosition(widgetRef.current, isArabic);

    setPosition(nextPosition);
  }, [isArabic, open]);

  useEffect(() => {
    setMessages([createMessage("assistant", copy.welcome)]);
    setError(null);
    setInput("");
  }, [copy.welcome]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading, open]);

  useEffect(() => {
    const keepWidgetInViewport = () => {
      setPosition((currentPosition) => {
        if (!currentPosition) {
          return currentPosition;
        }

        const nextPosition = clampWidgetPosition(
          currentPosition,
          widgetRef.current,
          panelRef.current,
          open,
          isArabic,
        );
        return nextPosition;
      });
    };

    keepWidgetInViewport();
    window.addEventListener("resize", keepWidgetInViewport);

    return () => window.removeEventListener("resize", keepWidgetInViewport);
  }, [open, copy.launcher, isArabic]);

  const canSend = useMemo(() => {
    return input.trim().length > 0 && !loading;
  }, [input, loading]);

  if (shouldHideWidget) {
    return null;
  }

  const sendMessage = async () => {
    const question = input.trim();
    if (!question || loading) {
      return;
    }

    const userMessage = createMessage("user", question);
    const conversationForRequest = [...messages, userMessage].map(
      (message) => ({
        role: message.role,
        content: message.content,
      }),
    );

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setLoading(true);
    setError(null);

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
        const errorPayload = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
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

  const onComposerKeyDown = async (
    event: KeyboardEvent<HTMLTextAreaElement>,
  ) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      if (canSend) {
        await sendMessage();
      }
    }
  };

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    await sendMessage();
  };

  const getCurrentWidgetPosition = () =>
    position ?? getDefaultWidgetPosition(widgetRef.current, isArabic);

  const moveWidgetTo = (nextPosition: WidgetPosition) => {
    const clampedPosition = clampWidgetPosition(
      nextPosition,
      widgetRef.current,
      panelRef.current,
      open,
      isArabic,
    );
    setPosition(clampedPosition);
    return clampedPosition;
  };

  const onLauncherPointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) {
      return;
    }

    const origin = getCurrentWidgetPosition();
    setPosition(origin);
    dragStateRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      origin,
      moved: false,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onLauncherPointerMove = (event: PointerEvent<HTMLButtonElement>) => {
    const dragState = dragStateRef.current;
    if (!dragState || dragState.pointerId !== event.pointerId) {
      return;
    }

    const deltaX = event.clientX - dragState.startX;
    const deltaY = event.clientY - dragState.startY;
    if (
      Math.abs(deltaX) > DRAG_CLICK_THRESHOLD ||
      Math.abs(deltaY) > DRAG_CLICK_THRESHOLD
    ) {
      dragState.moved = true;
    }

    moveWidgetTo({
      x: dragState.origin.x + deltaX,
      y: dragState.origin.y + deltaY,
    });
  };

  const onLauncherPointerUp = (event: PointerEvent<HTMLButtonElement>) => {
    const dragState = dragStateRef.current;
    if (!dragState || dragState.pointerId !== event.pointerId) {
      return;
    }

    const nextPosition = moveWidgetTo({
      x: dragState.origin.x + event.clientX - dragState.startX,
      y: dragState.origin.y + event.clientY - dragState.startY,
    });

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }

    ignoreNextClickRef.current = dragState.moved;
    dragStateRef.current = null;
    saveWidgetPosition(nextPosition);
  };

  const onLauncherPointerCancel = (event: PointerEvent<HTMLButtonElement>) => {
    const dragState = dragStateRef.current;
    if (!dragState || dragState.pointerId !== event.pointerId) {
      return;
    }

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }

    dragStateRef.current = null;
  };

  const onLauncherKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const moveDistance = event.shiftKey ? 40 : 16;
    const keyMovement: Partial<Record<string, WidgetPosition>> = {
      ArrowUp: { x: 0, y: -moveDistance },
      ArrowDown: { x: 0, y: moveDistance },
      ArrowLeft: { x: -moveDistance, y: 0 },
      ArrowRight: { x: moveDistance, y: 0 },
    };
    const movement = keyMovement[event.key];

    if (!movement) {
      return;
    }

    event.preventDefault();
    const currentPosition = getCurrentWidgetPosition();
    const nextPosition = moveWidgetTo({
      x: currentPosition.x + movement.x,
      y: currentPosition.y + movement.y,
    });
    saveWidgetPosition(nextPosition);
  };

  const onLauncherClick = () => {
    if (ignoreNextClickRef.current) {
      ignoreNextClickRef.current = false;
      return;
    }

    setOpen((prev) => !prev);
  };

  const widgetStyle: CSSProperties | undefined = position
    ? {
        left: position.x,
        top: position.y,
      }
    : undefined;

  return (
    <div
      ref={widgetRef}
      style={widgetStyle}
      className={cn(
        "pointer-events-none fixed z-40",
        position
          ? ""
          : isArabic
            ? "bottom-4 left-4 sm:bottom-6 sm:left-6"
            : "bottom-4 right-4 sm:bottom-6 sm:right-6",
      )}
    >
      {open && (
        <Card
          ref={panelRef}
          className={cn(
            "pointer-events-auto absolute bottom-[calc(100%+0.75rem)] w-[min(92vw,380px)] border-border/80 shadow-xl",
            isArabic ? "left-0" : "right-0",
          )}
        >
          <CardHeader className="border-b border-border/70 px-4 py-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <CardTitle className="text-sm">{copy.title}</CardTitle>
                <p className="mt-1 text-xs text-muted-foreground">
                  {copy.subtitle}
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setOpen(false)}
                aria-label={copy.close}
              >
                <ChevronDown className="h-4 w-4" />
              </Button>
            </div>
            <Badge
              variant="outline"
              className="mt-2 w-fit rounded-full text-[10px]"
            >
              <ShieldCheck className="me-1 h-3 w-3" />
              RIG
            </Badge>
          </CardHeader>

          <CardContent className="space-y-3 p-3">
            <div
              ref={scrollRef}
              className="max-h-[320px] min-h-[220px] space-y-2 overflow-y-auto rounded-lg border border-border/70 bg-background/30 p-2"
            >
              {messages.map((message) => {
                const isUser = message.role === "user";

                return (
                  <div
                    key={message.id}
                    className={cn(
                      "flex",
                      isUser ? "justify-end" : "justify-start",
                    )}
                  >
                    <div
                      className={cn(
                        "max-w-[90%] rounded-xl px-2.5 py-2 text-xs",
                        isUser
                          ? "bg-primary text-primary-foreground"
                          : "border border-border/70 bg-muted/40",
                      )}
                    >
                      <p className="mb-1 flex items-center gap-1 text-[10px] font-semibold opacity-70">
                        {isUser ? (
                          <>
                            <UserRound className="h-3 w-3" />
                            {copy.userLabel}
                          </>
                        ) : (
                          <>
                            <Bot className="h-3 w-3" />
                            {copy.assistantLabel}
                          </>
                        )}
                      </p>
                      <p className="whitespace-pre-wrap leading-relaxed">
                        {message.content}
                      </p>

                      {!isUser &&
                        message.sources &&
                        message.sources.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1">
                            {message.sources.slice(0, 3).map((source) => (
                              <Badge
                                key={`${message.id}-${source.citation}-${source.title}`}
                                variant="outline"
                                className="rounded-full px-1.5 py-0 text-[10px]"
                              >
                                [{source.citation}]
                              </Badge>
                            ))}
                          </div>
                        )}
                    </div>
                  </div>
                );
              })}

              {loading && (
                <div className="inline-flex items-center gap-1 rounded-lg border border-border/70 bg-muted/40 px-2 py-1.5 text-xs text-muted-foreground">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  {copy.thinking}
                </div>
              )}
            </div>

            {error && (
              <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-2 py-1.5 text-xs text-destructive">
                {error}
              </p>
            )}

            <form onSubmit={onSubmit} className="space-y-2">
              <Textarea
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={onComposerKeyDown}
                placeholder={copy.placeholder}
                rows={2}
                maxLength={2500}
                disabled={loading}
                className="resize-none text-sm"
              />
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] text-muted-foreground">
                  {copy.sources}
                </span>
                <Button type="submit" size="sm" disabled={!canSend}>
                  <SendHorizontal className="me-1 h-3.5 w-3.5" />
                  {copy.send}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {widgetHidden ? (
        // Minimised dot — drag or click to restore
        <button
          type="button"
          className="pointer-events-auto flex h-10 w-10 touch-none cursor-grab select-none items-center justify-center rounded-full bg-primary shadow-lg active:cursor-grabbing"
          title={copy.restore}
          onClick={() => {
            setWidgetHidden(false);
            window.localStorage.removeItem(WIDGET_HIDDEN_STORAGE_KEY);
          }}
          onKeyDown={onLauncherKeyDown}
          onPointerDown={onLauncherPointerDown}
          onPointerMove={onLauncherPointerMove}
          onPointerUp={onLauncherPointerUp}
          onPointerCancel={onLauncherPointerCancel}
          aria-label={copy.restore}
        >
          <MessageCircle className="h-5 w-5 text-primary-foreground" />
        </button>
      ) : (
        <div className="pointer-events-auto flex items-center gap-1">
          <Button
            type="button"
            className="h-12 touch-none cursor-grab select-none rounded-full px-4 shadow-lg active:cursor-grabbing"
            onClick={onLauncherClick}
            onKeyDown={onLauncherKeyDown}
            onPointerDown={onLauncherPointerDown}
            onPointerMove={onLauncherPointerMove}
            onPointerUp={onLauncherPointerUp}
            onPointerCancel={onLauncherPointerCancel}
            aria-label={copy.launcher}
          >
            <GripVertical className="me-1 h-4 w-4 opacity-50" />
            <MessageCircle className="me-2 h-5 w-5" />
            {copy.launcher}
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="icon"
            className="h-8 w-8 rounded-full shadow-lg"
            title={copy.hide}
            aria-label={copy.hide}
            onClick={() => {
              setWidgetHidden(true);
              setOpen(false);
              window.localStorage.setItem(WIDGET_HIDDEN_STORAGE_KEY, "true");
            }}
          >
            <X className="h-3.5 w-3.5" />
          </Button>
        </div>
      )}
    </div>
  );
}
