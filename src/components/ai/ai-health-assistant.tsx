"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpRight,
  Bot,
  LoaderCircle,
  RotateCcw,
  Send,
  ShieldCheck,
  Stethoscope,
  UserRound,
} from "lucide-react";
import { motion } from "framer-motion";

import { Button } from "@/components/ui/button";
import {
  chatWithAiAssistant,
  type AiAssistantMessage,
  type AiAssistantResponse,
} from "@/lib/api-client";

const STARTERS = [
  "I have a persistent headache. What should I do?",
  "Which specialist should I consult for chest discomfort?",
  "I have been experiencing stomach pain.",
  "When should I seek emergency medical care?",
] as const;

type ConversationItem = AiAssistantMessage & {
  response?: AiAssistantResponse;
};

export function AiHealthAssistant() {
  const [input, setInput] = useState("");
  const [conversation, setConversation] = useState<ConversationItem[]>([]);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const conversationRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const conversationElement = conversationRef.current;
    if (conversationElement) {
      conversationElement.scrollTop = conversationElement.scrollHeight;
    }
  }, [conversation, pending]);

  async function submitMessage(message: string) {
    const trimmed = message.trim();
    if (!trimmed || pending) {
      if (!trimmed) {
        setError("Please describe your health concern.");
        inputRef.current?.focus();
      }
      return;
    }

    setError(null);
    setPending(true);
    setInput("");

    const history = conversation.map(({ role, content }) => ({
      role,
      content,
    }));
    setConversation((current) => [
      ...current,
      { role: "user", content: trimmed },
    ]);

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
    } finally {
      setPending(false);
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    void submitMessage(input);
  }

  function resetConversation() {
    setConversation([]);
    setInput("");
    setError(null);
    inputRef.current?.focus();
  }

  return (
    <section className="bg-background flex h-[calc(100dvh-4rem)] flex-col overflow-hidden">
      {/* Top bar */}
      <header className="border-border/60 bg-background/80 shrink-0 border-b px-3 py-2 backdrop-blur sm:px-6 sm:py-2.5">
        <div className="mx-auto flex w-full max-w-3xl items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="bg-primary text-primary-foreground flex size-8 shrink-0 items-center justify-center rounded-xl sm:size-9">
              <Bot aria-hidden="true" className="size-4 sm:size-5" />
            </div>
            <div className="min-w-0 leading-tight">
              <p className="text-foreground truncate text-sm font-semibold">
                CareNest AI
              </p>
              <p className="text-muted-foreground truncate text-[11px] sm:text-xs">
                General guidance · Not a diagnosis
              </p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={resetConversation}
            disabled={conversation.length === 0}
            aria-label="Start a new chat"
            className="text-muted-foreground shrink-0"
          >
            <RotateCcw aria-hidden="true" />
            <span className="hidden sm:inline">New chat</span>
          </Button>
        </div>
      </header>

      {/* Conversation */}
      <div
        ref={conversationRef}
        aria-live="polite"
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain scroll-smooth scrollbar-hide [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]"
      >
        <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-3.5 py-4 sm:px-6 sm:py-6">
          {conversation.length === 0 ? (
            <div className="my-auto flex flex-col items-center justify-center py-6 text-center sm:py-8">
              <div className="bg-secondary text-primary flex size-12 items-center justify-center rounded-2xl sm:size-14">
                <Stethoscope aria-hidden="true" className="size-6 sm:size-7" />
              </div>
              <h1 className="text-foreground mt-4 text-[22px] leading-tight font-semibold tracking-tight sm:mt-5 sm:text-3xl">
                Understand your symptoms.
                <span className="text-primary block">Find the right care.</span>
              </h1>
              <p className="text-muted-foreground mt-2.5 max-w-sm text-[13px] leading-5 sm:mt-3 sm:max-w-md sm:text-sm sm:leading-6">
                Describe a concern or ask a general health question. I&apos;ll
                share preliminary guidance and point you to a relevant CareNest
                department.
              </p>

              <p className="text-muted-foreground mt-6 mb-2 w-full max-w-2xl text-left text-[11px] font-semibold tracking-wider uppercase sm:mt-8 sm:text-xs">
                Try asking
              </p>
              <div className="grid w-full max-w-2xl gap-2 sm:grid-cols-2 sm:gap-2.5">
                {STARTERS.map((starter) => (
                  <button
                    key={starter}
                    type="button"
                    disabled={pending}
                    onClick={() => void submitMessage(starter)}
                    className="border-border bg-card hover:border-primary/40 hover:bg-secondary/50 active:bg-secondary/70 focus-visible:ring-ring/50 group flex min-h-12 items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5 text-left text-[13px] leading-5 shadow-xs transition-all outline-none focus-visible:ring-3 disabled:opacity-60 sm:px-4 sm:py-3 sm:text-sm"
                  >
                    <span>{starter}</span>
                    <ArrowUpRight
                      aria-hidden="true"
                      className="text-muted-foreground group-hover:text-primary size-4 shrink-0 transition-colors"
                    />
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-5 sm:space-y-7">
              {conversation.map((item, index) =>
                item.role === "user" ? (
                  <div key={`${index}-user`} className="flex justify-end">
                    <div className="bg-primary text-primary-foreground max-w-[88%] rounded-2xl rounded-br-md px-3.5 py-2 text-[15px] leading-6 break-words whitespace-pre-wrap shadow-xs sm:max-w-[80%] sm:px-4 sm:py-2.5 sm:text-sm">
                      {item.content}
                    </div>
                  </div>
                ) : (
                  <motion.div
                    key={`${index}-assistant`}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex gap-3"
                  >
                    <div className="bg-secondary text-primary mt-0.5 hidden size-8 shrink-0 items-center justify-center rounded-full sm:flex">
                      <Bot aria-hidden="true" className="size-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-foreground text-[15px] leading-7 break-words whitespace-pre-wrap sm:text-sm">
                        {item.content}
                      </div>

                      {item.response?.emergency ? (
                        <div className="border-destructive/30 bg-destructive/10 text-destructive mt-3.5 flex gap-2.5 rounded-2xl border p-3 text-[13px] sm:mt-4 sm:gap-3 sm:p-3.5 sm:text-sm">
                          <AlertTriangle
                            aria-hidden="true"
                            className="mt-0.5 size-4 shrink-0 sm:size-5"
                          />
                          <p className="leading-5 sm:leading-6">
                            These symptoms may require urgent care. Seek
                            immediate professional or emergency assistance.
                          </p>
                        </div>
                      ) : null}

                      {item.response?.guidance.length ? (
                        <ul className="bg-muted/50 mt-3.5 space-y-2 rounded-2xl px-3.5 py-3 text-[13px] sm:mt-4 sm:text-sm">
                          {item.response.guidance.map(
                            (guidance, guidanceIndex) => (
                              <li
                                key={`${guidanceIndex}-${guidance}`}
                                className="text-muted-foreground flex gap-2.5 leading-5 sm:leading-6"
                              >
                                <span
                                  aria-hidden="true"
                                  className="bg-primary/60 mt-2 size-1.5 shrink-0 rounded-full"
                                />
                                <span>{guidance}</span>
                              </li>
                            ),
                          )}
                        </ul>
                      ) : null}

                      {item.response?.recommendedDepartments.length ? (
                        <div className="mt-3.5 flex flex-wrap gap-1.5 sm:mt-4 sm:gap-2">
                          {item.response.recommendedDepartments.map(
                            (department) => (
                              <span
                                key={department}
                                className="bg-secondary text-primary border-primary/10 rounded-full border px-2.5 py-1 text-[11px] font-semibold sm:px-3 sm:text-xs"
                              >
                                {department}
                              </span>
                            ),
                          )}
                        </div>
                      ) : null}

                      {item.response?.specialists.length ? (
                        <div className="mt-3.5 grid gap-2 sm:mt-4 sm:grid-cols-2 sm:gap-2.5">
                          {item.response.specialists.map((doctor) => (
                            <Link
                              key={doctor.id}
                              href={doctor.profileHref}
                              className="border-border bg-card hover:border-primary/40 active:bg-secondary/50 flex min-w-0 items-center gap-3 rounded-2xl border p-2.5 shadow-xs transition-all sm:p-3 sm:hover:-translate-y-0.5 sm:hover:shadow-sm"
                            >
                              {doctor.image ? (
                                <Image
                                  src={doctor.image}
                                  alt=""
                                  width={48}
                                  height={48}
                                  unoptimized
                                  className="size-11 shrink-0 rounded-xl object-cover"
                                />
                              ) : (
                                <span className="bg-secondary text-primary flex size-11 shrink-0 items-center justify-center rounded-xl">
                                  <UserRound
                                    aria-hidden="true"
                                    className="size-5"
                                  />
                                </span>
                              )}
                              <span className="min-w-0 flex-1">
                                <span className="text-foreground block truncate text-sm font-semibold">
                                  {doctor.name}
                                </span>
                                <span className="text-muted-foreground block truncate text-xs">
                                  {doctor.specialtyTitle}
                                </span>
                                <span className="text-primary mt-0.5 block text-xs font-semibold">
                                  {doctor.consultationFee} BDT
                                </span>
                              </span>
                              <ArrowUpRight
                                aria-hidden="true"
                                className="text-muted-foreground size-4 shrink-0"
                              />
                            </Link>
                          ))}
                        </div>
                      ) : (
                        <p className="text-muted-foreground mt-3.5 text-xs sm:mt-4">
                          No matching verified specialists were found at this
                          time.
                        </p>
                      )}

                      {item.response?.safetyNotice ? (
                        <p className="text-muted-foreground border-border/60 mt-3.5 border-t pt-3 text-[11px] leading-4 sm:mt-4 sm:text-xs sm:leading-5">
                          {item.response.safetyNotice}
                        </p>
                      ) : null}
                    </div>
                  </motion.div>
                ),
              )}

              {pending ? (
                <div className="flex items-center gap-3">
                  <div className="bg-secondary text-primary hidden size-8 shrink-0 items-center justify-center rounded-full sm:flex">
                    <Bot aria-hidden="true" className="size-4" />
                  </div>
                  <div className="text-muted-foreground flex items-center gap-2 text-sm">
                    <LoaderCircle
                      aria-hidden="true"
                      className="size-4 animate-spin"
                    />
                    Preparing guidance…
                  </div>
                </div>
              ) : null}
            </div>
          )}
        </div>
      </div>

      {/* Composer */}
      <div className="bg-background shrink-0 px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:px-6 sm:pb-3">
        <div className="mx-auto w-full max-w-3xl">
          {error ? (
            <div
              role="alert"
              className="bg-destructive/10 text-destructive mb-2 rounded-xl px-3 py-2 text-xs sm:text-sm"
            >
              {error}
            </div>
          ) : null}

          <form
            onSubmit={handleSubmit}
            className="border-border bg-card focus-within:border-primary/40 focus-within:ring-ring/30 rounded-[1.75rem] border p-1.5 shadow-sm transition-all focus-within:ring-4 sm:p-2"
          >
            <div className="flex items-end gap-1.5 sm:gap-2">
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
                className="text-foreground placeholder:text-muted-foreground field-sizing-content max-h-32 min-h-10 min-w-0 flex-1 resize-none bg-transparent px-3 py-2 text-base leading-6 outline-none sm:max-h-40 sm:min-h-11 sm:py-2.5 sm:text-sm"
              />
              <Button
                type="submit"
                size="icon-lg"
                disabled={pending || input.trim().length === 0}
                aria-label="Send message"
                className="shrink-0 rounded-full"
              >
                {pending ? (
                  <LoaderCircle aria-hidden="true" className="animate-spin" />
                ) : (
                  <Send aria-hidden="true" />
                )}
              </Button>
            </div>
          </form>

          <p className="text-muted-foreground mt-1.5 flex items-center justify-center gap-1.5 text-center text-[10px] leading-4 sm:mt-2 sm:text-[11px]">
            <ShieldCheck
              aria-hidden="true"
              className="size-3 shrink-0 sm:size-3.5"
            />
            General information only. Not a substitute for medical advice.
          </p>
        </div>
      </div>
    </section>
  );
}
