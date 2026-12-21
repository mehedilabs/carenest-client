"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowUpRight,
  LoaderCircle,
  Minus,
  Send,
  ShieldCheck,
  X,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import {
  chatWithAiAssistant,
  type AiAssistantMessage,
  type AiAssistantResponse,
} from "@/lib/api-client";
import { normalizeUserRole } from "@/lib/role-routes";
import { cn } from "@/lib/utils";

const QUICK_PROMPTS = [
  "I have a persistent headache.",
  "Which specialist should I consult?",
  "When should I seek emergency care?",
] as const;

type ConversationItem = AiAssistantMessage & {
  response?: AiAssistantResponse;
};

type RetryData = {
  message: string;
  history: AiAssistantMessage[];
};

function CareNestRobot({ compact = false }: { compact?: boolean }) {
  const reduceMotion = useReducedMotion();

  return (
    <svg
      viewBox="0 0 96 96"
      aria-hidden="true"
      className={cn(
        "drop-shadow-[0_8px_18px_rgba(20,184,166,.28)]",
        compact ? "size-8" : "size-[52px] sm:size-[72px]",
      )}
    >
      <defs>
        <linearGradient
          id="carenest-robot-shell"
          x1="20"
          y1="18"
          x2="76"
          y2="82"
        >
          <stop stopColor="#ffffff" />
          <stop offset="1" stopColor="#dff8f3" />
        </linearGradient>
        <linearGradient
          id="carenest-robot-face"
          x1="28"
          y1="34"
          x2="68"
          y2="62"
        >
          <stop stopColor="#d7faf3" />
          <stop offset="1" stopColor="#99eadc" />
        </linearGradient>
      </defs>

      <circle cx="48" cy="48" r="43" fill="#ccf5ee" opacity=".72" />
      <circle cx="48" cy="48" r="36" fill="#ffffff" opacity=".62" />

      <path
        d="M48 19V12"
        fill="none"
        stroke="#0f766e"
        strokeLinecap="round"
        strokeWidth="4"
      />
      <motion.circle
        cx="48"
        cy="10"
        r="5"
        fill="#5eead4"
        stroke="#0f766e"
        strokeWidth="2"
        animate={reduceMotion ? undefined : { scale: [1, 1.18, 1] }}
        transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
        style={{ transformOrigin: "48px 10px" }}
      />

      <rect x="14" y="38" width="10" height="22" rx="5" fill="#0f766e" />
      <rect x="72" y="38" width="10" height="22" rx="5" fill="#0f766e" />

      <rect
        x="20"
        y="22"
        width="56"
        height="54"
        rx="22"
        fill="url(#carenest-robot-shell)"
        stroke="#0f766e"
        strokeWidth="3"
      />
      <rect
        x="27"
        y="31"
        width="42"
        height="34"
        rx="15"
        fill="url(#carenest-robot-face)"
      />

      <motion.g
        animate={reduceMotion ? undefined : { scaleY: [1, 1, 1, 0.12, 1] }}
        transition={{
          duration: 0.22,
          repeat: Infinity,
          repeatDelay: 3.8,
          times: [0, 0.38, 0.42, 0.48, 0.55],
        }}
        style={{ transformOrigin: "48px 47px" }}
      >
        <circle cx="39" cy="46" r="3.2" fill="#115e59" />
        <circle cx="57" cy="46" r="3.2" fill="#115e59" />
      </motion.g>

      <path
        d="M42 57c3.2 2.7 8.8 2.7 12 0"
        fill="none"
        stroke="#115e59"
        strokeLinecap="round"
        strokeWidth="2.4"
      />

      <path
        d="M31 76c2.8 7 8.7 11 17 11s14.2-4 17-11"
        fill="none"
        stroke="#0f766e"
        strokeLinecap="round"
        strokeWidth="3"
      />
      <path
        d="M48 83v-8"
        fill="none"
        stroke="#0f766e"
        strokeLinecap="round"
        strokeWidth="3"
      />
      <circle
        cx="48"
        cy="75"
        r="4"
        fill="#5eead4"
        stroke="#0f766e"
        strokeWidth="2"
      />
    </svg>
  );
}

export function CareNestAiCompanion() {
  const pathname = usePathname();
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const { data: session, isPending } = authClient.useSession();
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [input, setInput] = useState("");
  const [conversation, setConversation] = useState<ConversationItem[]>([]);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retryData, setRetryData] = useState<RetryData | null>(null);
  const submittingRef = useRef(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const conversationRef = useRef<HTMLDivElement>(null);
  const mascotRef = useRef<HTMLButtonElement>(null);

  const user = session?.user;
  const role = normalizeUserRole(user?.role);
  const isSuspended = Boolean(user?.suspended);
  const canUseAssistant = Boolean(user) && role === "USER" && !isSuspended;
  const isGuest = !isPending && !user;
  const isEligible = isGuest || canUseAssistant;

  useEffect(() => {
    const conversationElement = conversationRef.current;
    if (conversationElement) {
      conversationElement.scrollTop = conversationElement.scrollHeight;
    }
  }, [conversation, pending]);

  useEffect(() => {
    if (isOpen && !isMinimized) {
      inputRef.current?.focus();
    }
  }, [isMinimized, isOpen]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
        setIsMinimized(false);
        mascotRef.current?.focus();
      }
    };

    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [isOpen]);

  if (
    isPending ||
    !isEligible ||
    pathname === "/ai-health-assistant" ||
    pathname === "/dashboard" ||
    pathname.startsWith("/dashboard/")
  ) {
    return null;
  }

  function showGuestLoginToast() {
    toast.info("Patient Login Required", {
      description:
        "Please log in as a patient to use the CareNest AI Companion.",
      action: {
        label: "Login",
        onClick: () => router.push("/login"),
      },
    });
  }

  function handleMascotClick() {
    if (isGuest) {
      showGuestLoginToast();
      return;
    }

    setIsOpen((open) => {
      if (open) {
        setIsMinimized(false);
      }
      return !open;
    });
  }

  function closePanel() {
    setIsOpen(false);
    setIsMinimized(false);
    mascotRef.current?.focus();
  }

  async function submitMessage(
    message: string,
    historyOverride?: AiAssistantMessage[],
    appendUser = true,
  ) {
    const trimmed = message.trim();
    if (!trimmed || submittingRef.current) {
      return;
    }

    const history =
      historyOverride ??
      conversation.map(({ role: messageRole, content }) => ({
        role: messageRole,
        content,
      }));

    submittingRef.current = true;
    setPending(true);
    setError(null);
    setRetryData(null);
    setInput("");

    if (appendUser) {
      setConversation((current) => [
        ...current,
        { role: "user", content: trimmed },
      ]);
    }

    try {
      const response = await chatWithAiAssistant({
        message: trimmed,
        history,
      });
      setConversation((current) => [
        ...current,
        {
          role: "assistant",
          content: response.message,
          response,
        },
      ]);
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "The assistant could not respond. Please try again.",
      );
      setRetryData({ message: trimmed, history });
    } finally {
      submittingRef.current = false;
      setPending(false);
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    void submitMessage(input);
  }

  function handleRetry() {
    if (!retryData) {
      return;
    }
    void submitMessage(retryData.message, retryData.history, false);
  }

  return (
    <div className="fixed right-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 flex flex-col items-end gap-2 sm:right-4 sm:bottom-4">
      <AnimatePresence>
        {isOpen ? (
          <motion.section
            id="carenest-ai-companion-panel"
            role="dialog"
            aria-label="CareNest AI Companion"
            aria-modal="false"
            initial={reduceMotion ? false : { opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              reduceMotion ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.96 }
            }
            transition={{ duration: reduceMotion ? 0 : 0.2 }}
            className={cn(
              "border-border bg-card overflow-hidden rounded-[1.35rem] border shadow-[0_20px_60px_rgba(15,118,110,.22)]",
              "w-[calc(100vw-1.5rem)] sm:w-[360px]",
              isMinimized ? "h-auto" : "h-[min(470px,calc(100dvh-7rem))]",
            )}
          >
            <header className="border-border bg-background flex h-12 shrink-0 items-center justify-between border-b px-3">
              <div className="flex min-w-0 items-center gap-2">
                <div className="bg-secondary flex size-8 shrink-0 items-center justify-center rounded-xl">
                  <CareNestRobot compact />
                </div>
                <div className="min-w-0">
                  <p className="text-primary truncate text-xs font-semibold">
                    CareNest AI Companion
                  </p>
                  <p className="text-muted-foreground truncate text-[10px]">
                    Patient health guidance
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-0.5">
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => setIsMinimized((value) => !value)}
                  aria-label={isMinimized ? "Restore chat" : "Minimize chat"}
                >
                  <Minus aria-hidden="true" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => router.push("/ai-health-assistant")}
                  aria-label="Expand AI Health Assistant"
                >
                  <ArrowUpRight aria-hidden="true" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={closePanel}
                  aria-label="Close AI Companion"
                >
                  <X aria-hidden="true" />
                </Button>
              </div>
            </header>

            {!isMinimized ? (
              <div className="flex h-[calc(100%-3rem)] flex-col">
                <div
                  ref={conversationRef}
                  aria-live="polite"
                  className="min-h-0 flex-1 overflow-y-auto px-3 py-3"
                >
                  {conversation.length === 0 ? (
                    <div>
                      <div className="bg-secondary/70 text-primary rounded-2xl rounded-bl-md px-3 py-2.5 text-xs leading-5">
                        Hi! I&apos;m your CareNest AI Companion. How can I help
                        you today?
                      </div>
                      <p className="text-muted-foreground mt-3 text-[10px] font-semibold tracking-wide uppercase">
                        Quick questions
                      </p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {QUICK_PROMPTS.map((prompt) => (
                          <button
                            key={prompt}
                            type="button"
                            disabled={pending}
                            onClick={() => void submitMessage(prompt)}
                            className="border-border bg-background hover:border-primary/40 hover:bg-secondary/50 focus-visible:ring-ring/50 rounded-full border px-2.5 py-1.5 text-left text-[11px] leading-4 transition-colors outline-none focus-visible:ring-3 disabled:opacity-60"
                          >
                            {prompt}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {conversation.map((item, index) => (
                        <div
                          key={`${item.role}-${index}`}
                          className={cn(
                            "flex",
                            item.role === "user"
                              ? "justify-end"
                              : "justify-start",
                          )}
                        >
                          <div
                            className={cn(
                              "max-w-[88%] break-words px-3 py-2 text-xs leading-5",
                              item.role === "user"
                                ? "bg-primary text-primary-foreground rounded-2xl rounded-br-md"
                                : "bg-muted text-foreground rounded-2xl rounded-bl-md",
                            )}
                          >
                            {item.content}
                            {item.response?.emergency ? (
                              <p className="mt-2 rounded-lg border border-destructive/30 bg-destructive/10 px-2 py-1.5 text-[10px] font-semibold text-destructive">
                                Seek immediate professional or emergency care.
                              </p>
                            ) : null}
                            {item.response?.guidance.length ? (
                              <ul className="mt-2 space-y-1 text-[10px] leading-4">
                                {item.response.guidance
                                  .slice(0, 3)
                                  .map((guidance, guidanceIndex) => (
                                    <li
                                      key={`${guidanceIndex}-${guidance}`}
                                      className="text-muted-foreground"
                                    >
                                      • {guidance}
                                    </li>
                                  ))}
                              </ul>
                            ) : null}
                            {item.response?.recommendedDepartments.length ? (
                              <div className="mt-2 flex flex-wrap gap-1">
                                {item.response.recommendedDepartments.map(
                                  (department) => (
                                    <span
                                      key={department}
                                      className="bg-secondary text-primary rounded-full px-2 py-0.5 text-[10px] font-semibold"
                                    >
                                      {department}
                                    </span>
                                  ),
                                )}
                              </div>
                            ) : null}
                            {item.response?.specialists.length ? (
                              <div className="mt-2 space-y-1">
                                {item.response.specialists
                                  .slice(0, 2)
                                  .map((doctor) => (
                                    <Link
                                      key={doctor.id}
                                      href={doctor.profileHref}
                                      className="border-border bg-card hover:border-primary/40 flex items-center justify-between gap-2 rounded-lg border px-2 py-1.5 text-[10px]"
                                    >
                                      <span className="min-w-0 truncate font-semibold">
                                        {doctor.name}
                                      </span>
                                      <ArrowUpRight
                                        aria-hidden="true"
                                        className="size-3 shrink-0"
                                      />
                                    </Link>
                                  ))}
                              </div>
                            ) : null}
                            {item.response?.safetyNotice ? (
                              <p className="text-muted-foreground mt-2 border-t border-border/60 pt-2 text-[9px] leading-4">
                                {item.response.safetyNotice}
                              </p>
                            ) : null}
                          </div>
                        </div>
                      ))}
                      {pending ? (
                        <div className="text-muted-foreground flex items-center gap-2 text-xs">
                          <LoaderCircle
                            aria-hidden="true"
                            className="size-4 animate-spin motion-reduce:animate-none"
                          />
                          Preparing guidance…
                        </div>
                      ) : null}
                    </div>
                  )}
                </div>

                {error ? (
                  <div
                    role="alert"
                    className="bg-destructive/10 text-destructive mx-3 mb-2 rounded-lg px-2.5 py-2 text-[11px]"
                  >
                    <p>{error}</p>
                    {retryData ? (
                      <button
                        type="button"
                        onClick={handleRetry}
                        disabled={pending}
                        className="mt-1 font-semibold underline underline-offset-2"
                      >
                        Retry
                      </button>
                    ) : null}
                  </div>
                ) : null}

                <form
                  onSubmit={handleSubmit}
                  className="border-border bg-background shrink-0 border-t p-2.5"
                >
                  <div className="flex items-end gap-1.5">
                    <textarea
                      ref={inputRef}
                      value={input}
                      onChange={(event) => setInput(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" && !event.shiftKey) {
                          event.preventDefault();
                          void submitMessage(input);
                        }
                      }}
                      rows={1}
                      maxLength={2000}
                      placeholder="Describe your concern..."
                      className="border-border bg-card text-foreground placeholder:text-muted-foreground focus-visible:ring-ring/50 min-h-10 min-w-0 flex-1 resize-none rounded-xl border px-3 py-2 text-sm outline-none focus-visible:ring-3"
                    />
                    <Button
                      type="submit"
                      size="icon-lg"
                      disabled={pending || input.trim().length === 0}
                      aria-label="Send message"
                      className="rounded-xl"
                    >
                      {pending ? (
                        <LoaderCircle
                          aria-hidden="true"
                          className="animate-spin motion-reduce:animate-none"
                        />
                      ) : (
                        <Send aria-hidden="true" />
                      )}
                    </Button>
                  </div>
                  <p className="text-muted-foreground mt-1.5 flex items-center justify-center gap-1 text-[9px]">
                    <ShieldCheck aria-hidden="true" className="size-3" />
                    General guidance only, not medical diagnosis.
                  </p>
                </form>
              </div>
            ) : null}
          </motion.section>
        ) : null}
      </AnimatePresence>

      <motion.div
        animate={
          reduceMotion
            ? undefined
            : {
                y: [0, -5, 0],
              }
        }
        transition={{
          duration: 3,
          repeat: Infinity,
          ease: "easeInOut",
        }}
      >
        <button
          ref={mascotRef}
          type="button"
          onClick={handleMascotClick}
          aria-label={
            isGuest
              ? "Open CareNest AI Companion login notice"
              : isOpen
                ? "Close CareNest AI Companion"
                : "Open CareNest AI Companion"
          }
          aria-expanded={isOpen}
          aria-controls="carenest-ai-companion-panel"
          className="focus-visible:ring-ring/50 relative flex size-14 items-center justify-center rounded-full outline-none focus-visible:ring-4 sm:size-[76px]"
        >
          <span className="absolute inset-1 rounded-full bg-white/80 shadow-[0_12px_30px_rgba(15,118,110,.28)]" />
          <span className="relative">
            <CareNestRobot />
          </span>
          <span className="absolute right-0.5 bottom-0.5 size-2.5 rounded-full border-2 border-white bg-emerald-400 shadow-sm sm:right-1 sm:bottom-1 sm:size-3" />
          <span className="sr-only">
            {isGuest ? "CareNest AI Companion" : "Open CareNest AI Companion"}
          </span>
        </button>
      </motion.div>
    </div>
  );
}
