import { useEffect, useMemo, useRef, useState } from "react";
import { Bot, Send, AlertTriangle, Database, ChevronDown, RotateCcw, Sparkles } from "lucide-react";
import type { ChatMessage, Employee, Review } from "@/types";
import { buildHRContext } from "@/lib/analytics";
import { askHRAssistant } from "@/lib/ai";
import { isGroqConfigured } from "@/config";
import { uid } from "@/lib/format";
import { Spinner } from "@/components/ui";
import { cn } from "@/utils/cn";

const SUGGESTED_QUESTIONS = [
  "Who hasn't been reviewed this month?",
  "Who improved the most compared with last month?",
  "Which employees might need extra support right now?",
];

/** Tiny safe renderer: preserves line breaks, bullets and **bold** segments. */
function RichMessage({ text }: { text: string }) {
  return (
    <div className="space-y-1.5">
      {text.split("\n").map((line, li) => {
        const bullet = /^\s*[•\-]\s+/.test(line);
        const content = line.replace(/^\s*[•\-]\s+/, "");
        const parts = content.split(/(\*\*[^*]+\*\*)/g).map((seg, i) =>
          seg.startsWith("**") && seg.endsWith("**") ? (
            <strong key={i} className="font-extrabold text-slate-900">
              {seg.slice(2, -2)}
            </strong>
          ) : (
            <span key={i}>{seg}</span>
          ),
        );
        if (bullet) {
          return (
            <div key={li} className="flex items-start gap-2">
              <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-400" />
              <span className="min-w-0">{parts}</span>
            </div>
          );
        }
        return (
          <p key={li} className={li === 0 ? "" : "pt-0.5"}>
            {parts}
          </p>
        );
      })}
    </div>
  );
}

interface HRAssistantProps {
  employees: Employee[];
  reviews: Review[];
  managerName?: string;
}

export function HRAssistant({ employees, reviews, managerName = "Manager" }: HRAssistantProps) {
  const context = useMemo(() => buildHRContext(employees, reviews), [employees, reviews]);
  const firstName = managerName.split(" ")[0];

  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: uid("msg"),
      role: "assistant",
      content: `Hi ${firstName}! I'm **Crystal**, your HR analytics assistant. Every answer is grounded in facts computed from your team's review data — completion status, averages and month-over-month deltas.\n\nTry one of the suggested questions below, or ask about a specific department like “How is Engineering doing?”`,
    },
  ]);
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const [showContext, setShowContext] = useState(false);
  const lastQuestion = useRef<string>("");
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, thinking]);

  const send = async (rawQuestion: string) => {
    const question = rawQuestion.trim();
    if (!question || thinking) return;
    lastQuestion.current = question;
    setMessages((m) => [...m, { id: uid("msg"), role: "user", content: question }]);
    setInput("");
    setThinking(true);
    try {
      const answer = await askHRAssistant(question, context);
      setMessages((m) => [
        ...m,
        { id: uid("msg"), role: "assistant", content: answer.content, demo: answer.demo },
      ]);
    } catch (err) {
      setMessages((m) => [
        ...m,
        {
          id: uid("msg"),
          role: "assistant",
          error: true,
          content:
            err instanceof Error
              ? err.message
              : "The HR assistant hit an unexpected problem. Please try again.",
        },
      ]);
    } finally {
      setThinking(false);
    }
  };

  const retryLast = () => {
    const q = lastQuestion.current;
    setMessages((m) => m.filter((msg) => !(msg.role === "assistant" && msg.error)));
    if (q) void send(q);
  };

  return (
    <section
      className="cp-card flex h-[calc(100dvh-150px)] min-h-[560px] flex-col overflow-hidden"
      aria-label="HR Assistant chat"
    >
      {/* Header */}
      <header className="flex items-center gap-3 border-b border-slate-100 bg-white px-5 py-4 sm:px-6">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 via-indigo-500 to-cyan-500 text-white shadow-lg shadow-indigo-600/25">
          <Bot className="h-5.5 w-5.5" />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-[17px] font-extrabold tracking-tight text-slate-900">HR Assistant</h2>
          <p className="flex items-center gap-1.5 text-[11.5px] font-semibold text-slate-500">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            Answers only from computed team data · {isGroqConfigured ? "Groq Llama 3.3 70B" : "built-in demo answer engine"}
          </p>
        </div>
        <span className="cp-chip hidden bg-indigo-50 text-indigo-700 ring-indigo-200/70 sm:inline-flex">
          <Sparkles className="h-3.5 w-3.5" /> Grounded AI
        </span>
      </header>

      {/* Messages */}
      <div className="flex-1 space-y-5 overflow-y-auto bg-gradient-to-b from-slate-50/80 via-white to-white px-4 py-6 sm:px-6">
        {messages.map((msg) =>
          msg.role === "user" ? (
            <div key={msg.id} className="flex justify-end animate-fade-up">
              <div className="max-w-[86%] whitespace-pre-wrap rounded-2xl rounded-br-md bg-gradient-to-br from-indigo-600 to-indigo-500 px-4 py-2.5 text-[13.5px] font-semibold leading-relaxed text-white shadow-md shadow-indigo-600/20 sm:max-w-[75%]">
                {msg.content}
              </div>
            </div>
          ) : (
            <div key={msg.id} className="flex items-start gap-3 animate-fade-up">
              <div
                className={cn(
                  "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white shadow-sm",
                  msg.error ? "bg-gradient-to-br from-rose-500 to-rose-600" : "bg-gradient-to-br from-indigo-500 to-cyan-500",
                )}
              >
                {msg.error ? <AlertTriangle className="h-4.5 w-4.5" /> : <Bot className="h-4.5 w-4.5" />}
              </div>
              <div
                className={cn(
                  "max-w-[88%] rounded-2xl rounded-tl-md px-4 py-3 text-[13.5px] leading-relaxed sm:max-w-[80%]",
                  msg.error
                    ? "border border-rose-200 bg-rose-50 font-semibold text-rose-700"
                    : "cp-card-flat text-slate-700",
                )}
              >
                <RichMessage text={msg.content} />
                {msg.error && (
                  <button
                    type="button"
                    onClick={retryLast}
                    className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 text-[12px] font-bold text-white transition hover:bg-rose-700 active:scale-95"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Retry question
                  </button>
                )}
                {msg.demo && !msg.error && (
                  <p className="mt-2.5 border-t border-violet-100 pt-2 text-[10px] font-extrabold uppercase tracking-[0.12em] text-violet-500">
                    {isGroqConfigured
                      ? "Rate-limit fallback · answered from loaded team data"
                      : "Demo answer · add GROQ_API_KEY for live AI reasoning"}
                  </p>
                )}
              </div>
            </div>
          ),
        )}

        {thinking && (
          <div className="flex items-start gap-3 animate-fade-in">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-500 text-white">
              <Bot className="h-4.5 w-4.5" />
            </div>
            <div className="cp-card-flat flex items-center gap-3 rounded-2xl rounded-tl-md px-4 py-3.5">
              <span className="flex items-center gap-1">
                <span className="cp-typing-dot" />
                <span className="cp-typing-dot" />
                <span className="cp-typing-dot" />
              </span>
              <span className="text-[12px] font-semibold text-slate-400">Computing facts &amp; asking Crystal…</span>
              <Spinner className="h-3.5 w-3.5 text-indigo-400" />
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Suggested questions */}
      <div className="border-t border-slate-100 bg-white px-4 pb-2 pt-3 sm:px-6">
        <p className="mb-2 text-[10.5px] font-extrabold uppercase tracking-[0.16em] text-slate-400">
          Suggested questions
        </p>
        <div className="flex flex-wrap gap-2">
          {SUGGESTED_QUESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              disabled={thinking}
              onClick={() => void send(q)}
              className="rounded-full border border-indigo-200/70 bg-indigo-50/60 px-3.5 py-2 text-[12px] font-bold text-indigo-700 transition-all duration-150 hover:border-indigo-400 hover:bg-indigo-100 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {q}
            </button>
          ))}
        </div>
      </div>

      {/* Composer */}
      <form
        className="flex items-center gap-2 border-t border-slate-100 bg-white p-3 sm:px-6 sm:py-4"
        onSubmit={(e) => {
          e.preventDefault();
          void send(input);
        }}
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about pending reviews, improvements, low scores…"
          aria-label="Ask the HR assistant"
          className="cp-input flex-1 !py-3"
          maxLength={500}
        />
        <button
          type="submit"
          disabled={thinking || input.trim().length === 0}
          aria-label="Send question"
          className="cp-btn-primary h-[46px] w-[46px] shrink-0 !rounded-xl !p-0"
        >
          <Send className="h-[18px] w-[18px]" />
        </button>
      </form>

      {/* Transparency: the exact context JSON */}
      <div className="border-t border-slate-100 bg-slate-50/80">
        <button
          type="button"
          onClick={() => setShowContext((v) => !v)}
          aria-expanded={showContext}
          className="flex w-full items-center gap-2 px-4 py-2.5 text-[11.5px] font-bold text-slate-500 transition-colors hover:text-indigo-600 sm:px-6"
        >
          <Database className="h-3.5 w-3.5" />
          View the facts computed in JavaScript and sent to the AI as context JSON
          <ChevronDown className={cn("ml-auto h-4 w-4 transition-transform duration-200", showContext && "rotate-180")} />
        </button>
        {showContext && (
          <pre className="mx-4 mb-3 max-h-60 overflow-auto rounded-xl bg-slate-900 p-3.5 font-mono text-[10.5px] leading-relaxed text-cyan-100 animate-fade-in sm:mx-6">
            {JSON.stringify(context, null, 2)}
          </pre>
        )}
      </div>
    </section>
  );
}
