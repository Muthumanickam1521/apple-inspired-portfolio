"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { Portfolio } from "@/lib/portfolio";

const MOBILE_QUERY = "(max-width: 768px), (hover: none) and (pointer: coarse)";

function getIsMobile(): boolean {
  return typeof window !== "undefined" && typeof window.matchMedia === "function"
    ? window.matchMedia(MOBILE_QUERY).matches
    : false;
}

function subscribeMobile(onStoreChange: () => void): () => void {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return () => {};
  const media = window.matchMedia(MOBILE_QUERY);
  if (typeof media.addEventListener !== "function") return () => {};
  media.addEventListener("change", onStoreChange);
  return () => media.removeEventListener("change", onStoreChange);
}

type Message = { id: number; role: "user" | "assistant"; text: string };

const starterPrompts = ["Top projects", "Tech stack", "Experience & contact"];

function answerQuery(raw: string, content: Portfolio): string {
  const q = raw.toLowerCase();

  if (/(project|work|automl|rag|graph|case)/.test(q)) {
    return content.projects
      .map((p) => `${p.title} (${p.year}): ${p.description} [${p.tags.join(", ")}]`)
      .join("\n\n");
  }

  if (/(skill|stack|tech|python|pytorch|llm|mlops|tool)/.test(q)) {
    return content.skills.map((s) => `${s.group}: ${s.items.join(", ")}`).join("\n\n");
  }

  if (/(experience|syngene|intern|career|history|background)/.test(q)) {
    return content.experience
      .map((e) => `${e.role} at ${e.company} (${e.period}) — ${e.description}`)
      .join("\n\n");
  }

  if (/(education|degree|vit|srm|college|university|cgpa)/.test(q)) {
    return content.education.map((e) => `${e.degree} — ${e.institution} (${e.period})`).join("\n");
  }

  if (/(contact|email|resume|hire|role|location|available|availability)/.test(q)) {
    return `${content.profile.availability} (${content.profile.location}). Reach out at ${content.profile.email} or view the resume at ${content.profile.resume}.`;
  }

  return `${content.profile.name} — ${content.profile.role}. ${content.profile.intro} Ask about projects, tech stack, experience, education, or contact (${content.profile.email}).`;
}

export function RagChat({ content }: { content: Portfolio }) {
  const isMobile = useSyncExternalStore(subscribeMobile, getIsMobile, () => false);
  const [open, setOpen] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 0,
      role: "assistant",
      text: `Ask about ${content.profile.firstName}'s projects, stack, or experience.`,
    },
  ]);
  const nextId = useRef(1);
  const inputRef = useRef<HTMLInputElement>(null);
  const fabRef = useRef<HTMLButtonElement>(null);
  const messagesRef = useRef<HTMLDivElement>(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (isMobile) {
      wasOpenRef.current = false;
      return;
    }

    if (open) {
      wasOpenRef.current = true;
      inputRef.current?.focus();
      const onKeyDown = (event: KeyboardEvent) => {
        if (event.key === "Escape") setOpen(false);
      };
      window.addEventListener("keydown", onKeyDown);
      return () => window.removeEventListener("keydown", onKeyDown);
    }

    if (wasOpenRef.current) {
      wasOpenRef.current = false;
      fabRef.current?.focus();
    }
  }, [open, isMobile]);

  useEffect(() => {
    if (!open || !messagesRef.current) return;
    messagesRef.current.scrollTop = messagesRef.current.scrollHeight;
  }, [messages, open]);

  function send(text: string) {
    const trimmed = text.trim();
    if (!trimmed) return;
    const userMsg: Message = { id: nextId.current++, role: "user", text: trimmed };
    const botMsg: Message = { id: nextId.current++, role: "assistant", text: answerQuery(trimmed, content) };
    setMessages((prev) => [...prev, userMsg, botMsg]);
    setInput("");
  }

  if (isMobile) return null;

  return (
    <>
      <div
        className={`rag-backdrop${open || hovered ? " is-visible" : ""}${open ? " is-open" : ""}`}
        aria-hidden="true"
        onClick={open ? () => setOpen(false) : undefined}
      />

      {open && (
        <section id="rag-chat-panel" className="rag-panel" role="dialog" aria-modal="true" aria-label="Portfolio assistant">
          <div className="rag-head">
            <div>
              <strong>Ask about {content.profile.firstName}</strong>
              <span>Portfolio RAG · Under building</span>
            </div>
            <button type="button" className="rag-close" onClick={() => setOpen(false)} aria-label="Close assistant">
              ×
            </button>
          </div>

          <div
            ref={messagesRef}
            className="rag-messages"
            role="log"
            aria-live="polite"
            aria-relevant="additions"
            aria-label="Conversation"
          >
            {messages.map((m) => (
              <p key={m.id} className={`rag-msg ${m.role}`}>
                {m.text}
              </p>
            ))}
          </div>

          <div className="rag-chips">
            {starterPrompts.map((prompt) => (
              <button key={prompt} type="button" onClick={() => send(prompt)}>
                {prompt}
              </button>
            ))}
          </div>

          <form
            className="rag-form"
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about projects, skills..."
              aria-label="Ask a question"
            />
            <button type="submit">Send</button>
          </form>
        </section>
      )}

      {hovered && !open && (
        <div className="rag-hint" role="tooltip">
          RAG bot is under building
        </div>
      )}

      <button
        ref={fabRef}
        type="button"
        className="rag-fab"
        aria-label={open ? "Close portfolio assistant" : "Open portfolio assistant"}
        aria-expanded={open}
        aria-controls={open ? "rag-chat-panel" : undefined}
        onClick={() => setOpen((v) => !v)}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onFocus={() => setHovered(true)}
        onBlur={() => setHovered(false)}
      >
        {open ? (
          <span aria-hidden="true" style={{ fontSize: 18, lineHeight: 1 }}>×</span>
        ) : (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" />
          </svg>
        )}
      </button>
    </>
  );
}
