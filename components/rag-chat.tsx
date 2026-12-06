"use client";

import { useEffect, useRef, useState } from "react";
import type { Portfolio } from "@/lib/portfolio";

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
    return `${content.profile.availability} (${content.profile.location}). Reach out at ${content.profile.email}.`;
  }

  return `${content.profile.name} — ${content.profile.role}. ${content.profile.intro} Ask about projects, tech stack, experience, education, or contact (${content.profile.email}).`;
}

export function RagChat({ content }: { content: Portfolio }) {
  const [open, setOpen] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 0,
      role: "assistant",
      text: `Currently under building — full RAG assistant coming soon. In the meantime, ask me anything about ${content.profile.name}'s projects, ML stack, or experience.`,
    },
  ]);
  const nextId = useRef(1);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  function send(text: string) {
    const trimmed = text.trim();
    if (!trimmed) return;
    const userMsg: Message = { id: nextId.current++, role: "user", text: trimmed };
    const botMsg: Message = { id: nextId.current++, role: "assistant", text: answerQuery(trimmed, content) };
    setMessages((prev) => [...prev, userMsg, botMsg]);
    setInput("");
  }

  return (
    <>
      <div
        className={`rag-backdrop${open || hovered ? " is-visible" : ""}${open ? " is-open" : ""}`}
        aria-hidden="true"
        onClick={open ? () => setOpen(false) : undefined}
      />

      {open && (
        <section id="rag-chat-panel" className="rag-panel" role="dialog" aria-label="Portfolio assistant">
          <div className="rag-head">
            <div>
              <strong>Ask about {content.profile.firstName}</strong>
              <span>Portfolio RAG · Under building</span>
            </div>
            <button type="button" className="rag-close" onClick={() => setOpen(false)} aria-label="Close assistant">
              ×
            </button>
          </div>

          <div className="rag-messages">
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

      <button
        type="button"
        className="rag-fab"
        aria-label={open ? "Close portfolio assistant" : "Open portfolio assistant"}
        aria-expanded={open}
        aria-controls="rag-chat-panel"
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
            <path d="M5 17.5L4 21l3.5-1H17a4 4 0 0 0 4-4V8a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v6.5a3 3 0 0 0 2 3z" />
            <path d="M9.5 13.5L12 9.5l2.5 4" />
            <circle cx="12" cy="9.5" r="1" fill="currentColor" stroke="none" />
            <circle cx="9.5" cy="13.5" r="1" fill="currentColor" stroke="none" />
            <circle cx="14.5" cy="13.5" r="1" fill="currentColor" stroke="none" />
          </svg>
        )}
      </button>
    </>
  );
}
