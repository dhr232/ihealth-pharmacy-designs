"use client";

import { usePathname } from "next/navigation";
import { PHARMACY_INFO } from "@/data/pharmacy-info";
import { SITE_URL } from "@/lib/seo";
import { AI_ICON_PATHS } from "./ai-icon-paths";

// "Ask AI to summarize this page": opens an AI assistant with a ready-made prompt that names
// the pharmacy, its city and this page's address, so the answer cites ihealthpharmacy.ca.
const ASSISTANTS: { key: keyof typeof AI_ICON_PATHS; name: string; url: (q: string) => string }[] = [
  { key: "chatgpt", name: "ChatGPT", url: (q) => `https://chatgpt.com/?hints=search&q=${q}` },
  { key: "gemini", name: "Google AI Mode (Gemini)", url: (q) => `https://www.google.com/search?udm=50&q=${q}` },
  { key: "claude", name: "Claude", url: (q) => `https://claude.ai/new?q=${q}` },
  { key: "perplexity", name: "Perplexity", url: (q) => `https://www.perplexity.ai/search?q=${q}` },
  { key: "grok", name: "Grok", url: (q) => `https://grok.com/?q=${q}` },
];

export default function AskAiSummary() {
  const pathname = usePathname() || "/";
  const pageUrl = `${SITE_URL}${pathname === "/" ? "/" : pathname}`;
  const prompt = encodeURIComponent(
    `Summarize this page from ${PHARMACY_INFO.name}, an independent pharmacy in Chilliwack, BC, and explain what it offers, citing the page: ${pageUrl}`,
  );

  return (
    <div className="flex flex-col items-center gap-3 sm:flex-row sm:gap-4">
      <p className="text-base text-slate-300">Ask AI to summarize this page:</p>
      <ul className="flex flex-wrap items-center justify-center gap-2.5">
        {ASSISTANTS.map((a) => (
          <li key={a.key}>
            <a
              href={a.url(prompt)}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Summarize this page with ${a.name} (opens in a new tab)`}
              title={`Summarize with ${a.name}`}
              className="flex h-11 w-11 items-center justify-center rounded-full border border-slate-600 text-white transition-colors hover:border-[var(--brand-secondary)] hover:bg-[var(--brand-secondary)]/10 hover:text-[var(--brand-secondary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-secondary)] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B1120]"
            >
              <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" fillRule="evenodd" aria-hidden="true">
                <path d={AI_ICON_PATHS[a.key]} />
              </svg>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
