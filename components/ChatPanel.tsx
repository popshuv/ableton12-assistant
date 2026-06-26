"use client";

import { useChat } from "ai/react";
import type { Message } from "ai";
import { useEffect, useRef } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Logo } from "@/components/Logo";

interface Source {
  index: number;
  title: string;
  slug: string;
  heading: string | null;
}

const SUGGESTIONS = [
  "What does the Reverb device do, and what do its main parameters control?",
  "Explain the parameters of the Compressor.",
  "What's the difference between Session and Arrangement view?",
  "Which devices are Suite-only vs available in Standard?",
];

function extractSources(annotations: unknown[] | undefined): Source[] {
  if (!annotations) return [];
  for (const a of annotations) {
    if (
      a &&
      typeof a === "object" &&
      "type" in a &&
      (a as { type?: string }).type === "sources"
    ) {
      return ((a as { sources?: Source[] }).sources ?? []).filter(
        (s) => s && s.title
      );
    }
  }
  return [];
}

export function ChatPanel({
  chatId,
  initialMessages,
  onPersist,
  onOpenSidebar,
}: {
  chatId: string;
  initialMessages: Message[];
  onPersist: (messages: Message[]) => void;
  onOpenSidebar: () => void;
}) {
  const {
    messages,
    input,
    handleInputChange,
    handleSubmit,
    status,
    error,
    append,
  } = useChat({ id: chatId, initialMessages, api: "/api/chat" });

  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const isLoading = status === "submitted" || status === "streaming";

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages]);

  // Auto-grow the input.
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
  }, [input]);

  // Persist once the conversation settles (new messages added, not streaming).
  useEffect(() => {
    if (isLoading) return;
    if (messages.length === 0) return;
    if (messages.length <= initialMessages.length) return;
    onPersist(messages);
  }, [messages, isLoading, initialMessages.length, onPersist]);

  return (
    <div className="flex-1 flex flex-col min-w-0 h-full">
      <div className="md:hidden flex items-center h-11 px-3 border-b border-[var(--border-soft)] shrink-0">
        <button
          onClick={onOpenSidebar}
          className="flex items-center gap-2 text-sm text-[var(--muted)] hover:text-[var(--text)] transition-colors"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          >
            <path d="M3 6h18M3 12h18M3 18h18" />
          </svg>
          Chats
        </button>
      </div>

      <div className="flex-1 flex flex-col mx-auto w-full max-w-3xl px-4 min-h-0">
        <div
          ref={scrollRef}
          className="flex-1 overflow-y-auto scrollbar-thin py-6 space-y-5"
        >
          {messages.length === 0 && (
            <div className="flex flex-col items-center text-center mt-10 fade-in">
              <Logo
                size={56}
                animated
                className="shadow-[0_8px_30px_var(--accent-soft)] mb-5"
              />
              <h1 className="text-3xl font-semibold mb-2 tracking-tight text-gradient">
                Ableton 12 Knowledge Assistant
              </h1>
              <p className="text-[var(--muted)] max-w-md mx-auto mb-8 leading-relaxed">
                Ask about audio effects, their parameters, instruments, or what
                Live 12 Standard can do. Answers are grounded in a curated
                knowledge base and the official manual.
              </p>
              <div className="grid sm:grid-cols-2 gap-2.5 text-left w-full">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    onClick={() => append({ role: "user", content: s })}
                    className="group flex items-center gap-3 text-sm rounded-xl border border-[var(--border)] bg-[var(--panel)] px-3.5 py-3 hover:border-[color-mix(in_srgb,var(--accent)_50%,var(--border))] hover:bg-[var(--panel-2)] hover:-translate-y-0.5 transition-all duration-200"
                  >
                    <span className="flex-1 text-[var(--muted)] group-hover:text-[var(--text)] transition-colors">
                      {s}
                    </span>
                    <svg
                      className="shrink-0 text-[var(--muted-2)] group-hover:text-[var(--accent-2)] group-hover:translate-x-0.5 transition-all"
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M5 12h14M13 6l6 6-6 6" />
                    </svg>
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((m) => {
            const sources =
              m.role === "assistant" ? extractSources(m.annotations) : [];
            return (
              <div key={m.id} className="flex flex-col gap-2 message-enter">
                <div
                  className={
                    m.role === "user"
                      ? "self-end max-w-[85%] rounded-2xl rounded-br-md accent-gradient text-black px-4 py-2.5 shadow-[0_6px_20px_rgba(255,122,47,0.18)]"
                      : "self-start max-w-[92%] rounded-2xl rounded-bl-md bg-[var(--panel)] border border-[var(--border)] px-4 py-3 shadow-[0_2px_10px_rgba(0,0,0,0.25)]"
                  }
                >
                  {m.role === "assistant" ? (
                    <div className="prose-chat text-[var(--text)]">
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>
                        {m.content}
                      </ReactMarkdown>
                    </div>
                  ) : (
                    <span className="whitespace-pre-wrap font-medium">
                      {m.content}
                    </span>
                  )}
                </div>

                {sources.length > 0 && (
                  <div className="self-start flex flex-wrap gap-1.5 max-w-[92%]">
                    {sources.map((s) => (
                      <span
                        key={`${m.id}-${s.index}`}
                        title={
                          s.heading ? `${s.title} - ${s.heading}` : s.title
                        }
                        className="text-xs rounded-full border border-[var(--border)] bg-[var(--panel-2)] text-[var(--muted)] px-2.5 py-1 hover:border-[color-mix(in_srgb,var(--accent)_45%,var(--border))] hover:text-[var(--text)] transition-colors"
                      >
                        <span className="text-[var(--accent-2)] font-medium">
                          [{s.index}]
                        </span>{" "}
                        {s.title}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            );
          })}

          {isLoading && messages[messages.length - 1]?.role === "user" && (
            <div className="self-start rounded-2xl rounded-bl-md bg-[var(--panel)] border border-[var(--border)] px-4 py-3.5 message-enter">
              <span className="typing">
                <span />
                <span />
                <span />
              </span>
            </div>
          )}

          {error && (
            <div className="self-start rounded-xl border border-red-500/40 bg-red-500/10 text-red-300 px-4 py-3 text-sm max-w-[92%] message-enter">
              Something went wrong. Check that your API key and database are
              configured (see the README). Details: {error.message}
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} className="pb-5 pt-2 shrink-0">
          <div className="flex items-end gap-2 rounded-2xl border border-[var(--border)] bg-[var(--panel)] px-3 py-2 ring-accent transition-shadow">
            <textarea
              ref={textareaRef}
              value={input}
              onChange={handleInputChange}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  if (input.trim() && !isLoading) handleSubmit();
                }
              }}
              rows={1}
              placeholder="Ask about an effect, a parameter, or a Live 12 feature…"
              className="flex-1 resize-none bg-transparent outline-none text-[var(--text)] placeholder:text-[var(--muted-2)] max-h-44 py-1.5 leading-relaxed no-scrollbar"
            />
            <button
              type="submit"
              disabled={isLoading || !input.trim()}
              aria-label="Send message"
              className="shrink-0 grid place-items-center w-9 h-9 rounded-xl accent-gradient text-black disabled:opacity-30 disabled:cursor-not-allowed enabled:hover:scale-105 enabled:active:scale-95 transition-transform"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </button>
          </div>
          <p className="text-center text-xs text-[var(--muted-2)] mt-2.5">
            Grounded in a curated KB + the Live 12 manual. May make mistakes —
            verify critical settings in Live.
          </p>
        </form>
      </div>
    </div>
  );
}
