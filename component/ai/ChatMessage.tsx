"use client";

import { useState, type ReactNode } from "react";
import Image from "next/image";
import { Check, Copy, Square, Volume2 } from "lucide-react";

import DestinationMapCard from "@/component/ai/DestinationMapCard";
import type { AIDestinationMapRef } from "@/lib/api/ai";

function isSafeLinkUrl(rawUrl: string): { safe: boolean; external: boolean } {
  const trimmed = rawUrl.trim();
  if (!trimmed) return { safe: false, external: false };
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return { safe: true, external: false };
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return { safe: true, external: true };
    }
  } catch {
    // Reject malformed or dangerous schemes.
  }
  return { safe: false, external: false };
}

function renderInlineMarkdown(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const tokenRegex =
    /(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*|\[([^\]]+)\]\(([^)]+)\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    const tokenKey = `${keyPrefix}-t-${idx++}`;

    if (token.startsWith("**") && token.endsWith("**")) {
      nodes.push(
        <strong key={tokenKey} className="font-semibold text-[#111111]">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith("`") && token.endsWith("`")) {
      nodes.push(
        <code
          key={tokenKey}
          className="rounded bg-[#F5F5F5] px-1.5 py-0.5 font-mono text-[12px] text-[#111111] border border-[#E5E5E5]"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith("*") && token.endsWith("*")) {
      nodes.push(
        <em key={tokenKey} className="italic">
          {token.slice(1, -1)}
        </em>
      );
    } else if (match[2] !== undefined && match[3] !== undefined) {
      const label = match[2];
      const href = match[3].trim();
      const check = isSafeLinkUrl(href);
      if (check.safe) {
        nodes.push(
          <a
            key={tokenKey}
            href={href}
            target={check.external ? "_blank" : undefined}
            rel={check.external ? "noopener noreferrer nofollow" : undefined}
            className="font-medium text-black underline decoration-[#737373] underline-offset-2 hover:decoration-black"
          >
            {label}
          </a>
        );
      } else {
        nodes.push(`${label}`);
      }
    }

    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }
  return nodes;
}

function splitMarkdownTableRow(row: string): string[] {
  const trimmed = row.trim();
  const inner =
    trimmed.startsWith("|") && trimmed.endsWith("|")
      ? trimmed.slice(1, -1)
      : trimmed.replace(/^\|/, "").replace(/\|$/, "");
  return inner.split("|").map((cell) => cell.trim());
}

function isTableSeparatorRow(row: string): boolean {
  const trimmed = row.trim();
  if (!trimmed.includes("|") && !trimmed.includes("-")) return false;
  const cells = splitMarkdownTableRow(trimmed);
  return (
    cells.length >= 2 && cells.every((cell) => /^:?-{3,}:?$/.test(cell))
  );
}

/**
 * Pure React Markdown renderer (headings, lists, tables, code, blockquotes, links) without dangerouslySetInnerHTML.
 */
function SafeMarkdown({ content }: { content: string }) {
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  const blocks: ReactNode[] = [];
  let i = 0;
  let blockKey = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Fenced code blocks
    if (trimmed.startsWith("```")) {
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++;
      blocks.push(
        <pre
          key={`b-${blockKey++}`}
          className="my-2.5 overflow-x-auto rounded-xl border border-[#E5E5E5] bg-[#F5F5F5] p-3 font-mono text-[12px] text-[#111111]"
        >
          <code>{codeLines.join("\n")}</code>
        </pre>
      );
      continue;
    }

    // GFM Tables
    if (
      trimmed.includes("|") &&
      i + 1 < lines.length &&
      isTableSeparatorRow(lines[i + 1])
    ) {
      const headers = splitMarkdownTableRow(trimmed);
      i += 2;
      const bodyRows: string[][] = [];
      while (i < lines.length) {
        const nextTrimmed = lines[i].trim();
        if (!nextTrimmed || !nextTrimmed.includes("|")) break;
        bodyRows.push(splitMarkdownTableRow(nextTrimmed));
        i++;
      }

      blocks.push(
        <div
          key={`b-${blockKey++}`}
          className="my-3 overflow-x-auto rounded-xl border border-[#E5E5E5] bg-white"
        >
          <table className="w-full border-collapse text-left text-[13px]">
            <thead className="border-b border-[#E5E5E5] bg-[#F5F5F5] text-[#111111]">
              <tr>
                {headers.map((h, idx) => (
                  <th key={idx} className="px-3 py-2 font-semibold">
                    {renderInlineMarkdown(h, `th-${blockKey}-${idx}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E5E5] text-[#111111]">
              {bodyRows.map((cells, rIdx) => (
                <tr key={rIdx}>
                  {headers.map((_, cIdx) => (
                    <td key={cIdx} className="px-3 py-2 align-top leading-relaxed">
                      {renderInlineMarkdown(
                        cells[cIdx] ?? "",
                        `td-${blockKey}-${rIdx}-${cIdx}`
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,})$/.test(trimmed)) {
      blocks.push(
        <hr key={`b-${blockKey++}`} className="my-3 border-[#E5E5E5]" />
      );
      i++;
      continue;
    }

    // Headings (#, ##, ###, ####)
    const headingMatch = /^(#{1,4})\s+(.+)$/.exec(trimmed);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const text = headingMatch[2];
      const headingClass =
        level <= 2
          ? "mt-3.5 mb-1.5 text-[16px] font-semibold tracking-tight text-[#111111]"
          : "mt-3 mb-1 text-[14px] font-semibold text-[#111111]";
      blocks.push(
        <h3 key={`b-${blockKey++}`} className={headingClass}>
          {renderInlineMarkdown(text, `h-${blockKey}`)}
        </h3>
      );
      i++;
      continue;
    }

    // Blockquote
    if (trimmed.startsWith("> ")) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith("> ")) {
        quoteLines.push(lines[i].trim().slice(2));
        i++;
      }
      blocks.push(
        <blockquote
          key={`b-${blockKey++}`}
          className="my-2.5 border-l-2 border-[#111111] bg-[#F5F5F5] px-3 py-2 text-[14px] leading-relaxed text-[#111111]"
        >
          {renderInlineMarkdown(quoteLines.join(" "), `q-${blockKey}`)}
        </blockquote>
      );
      continue;
    }

    // Unordered list
    if (/^[-*]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*]\s+/, ""));
        i++;
      }
      blocks.push(
        <ul
          key={`b-${blockKey++}`}
          className="my-2 list-disc space-y-1.5 pl-5 text-[14px] leading-[1.65] text-[#111111] sm:text-[15px]"
        >
          {items.map((item, idx) => (
            <li key={idx}>
              {renderInlineMarkdown(item, `ul-${blockKey}-${idx}`)}
            </li>
          ))}
        </ul>
      );
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ""));
        i++;
      }
      blocks.push(
        <ol
          key={`b-${blockKey++}`}
          className="my-2 list-decimal space-y-1.5 pl-5 text-[14px] leading-[1.65] text-[#111111] sm:text-[15px]"
        >
          {items.map((item, idx) => (
            <li key={idx}>
              {renderInlineMarkdown(item, `ol-${blockKey}-${idx}`)}
            </li>
          ))}
        </ol>
      );
      continue;
    }

    // Paragraph (collect consecutive plain text lines)
    const paraLines: string[] = [];
    while (i < lines.length) {
      const current = lines[i].trim();
      if (
        !current ||
        current.startsWith("```") ||
        current.startsWith("> ") ||
        /^#{1,4}\s+/.test(current) ||
        /^[-*]\s+/.test(current) ||
        /^\d+\.\s+/.test(current) ||
        /^(-{3,}|\*{3,})$/.test(current) ||
        (current.includes("|") &&
          i + 1 < lines.length &&
          isTableSeparatorRow(lines[i + 1]))
      ) {
        break;
      }
      paraLines.push(current);
      i++;
    }
    blocks.push(
      <p
        key={`b-${blockKey++}`}
        className="my-2.5 text-[14px] leading-[1.65] text-[#111111] first:mt-0 last:mb-0 sm:text-[15px]"
      >
        {renderInlineMarkdown(paraLines.join(" "), `p-${blockKey}`)}
      </p>
    );
  }

  return <div className="space-y-1">{blocks}</div>;
}

function formatMessageTime(isoString: string | null): string {
  if (!isoString) return "";
  const dt = new Date(isoString);
  if (Number.isNaN(dt.getTime())) return "";
  return dt.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

interface ChatMessageProps {
  userMessage: string;
  assistantResponse: string | null;
  destinations?: AIDestinationMapRef[];
  mode?: "page" | "floating";
  createdAt: string | null;
  isPending?: boolean;
  isTtsSupported?: boolean;
  isSpeaking?: boolean;
  onToggleSpeak?: () => void;
}

export default function ChatMessage({
  userMessage,
  assistantResponse,
  destinations,
  mode = "page",
  createdAt,
  isPending = false,
  isTtsSupported = false,
  isSpeaking = false,
  onToggleSpeak,
}: ChatMessageProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!assistantResponse) return;
    try {
      await navigator.clipboard.writeText(assistantResponse);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard permission errors cleanly.
    }
  };

  const timestamp = formatMessageTime(createdAt);

  return (
    <div className="space-y-4">
      {/* User Prompt — Light-grey rounded bubble aligned right */}
      <div className="flex justify-end">
        <div className="max-w-[85%] rounded-2xl rounded-br-sm bg-[#F5F5F5] px-4 py-2.5 text-[14px] leading-relaxed text-[#111111] sm:max-w-[78%] sm:text-[15px]">
          <p className="whitespace-pre-wrap break-words">{userMessage}</p>
        </div>
      </div>

      {/* Assistant Response — Plain black text on white with small Kera Buddy avatar */}
      <div className="flex items-start gap-2.5">
        <div
          aria-hidden="true"
          className="mt-1 flex w-7 shrink-0 items-center justify-center bg-transparent"
        >
          <Image
            unoptimized
            src="/mascot/kera-buddy-still.webp"
            alt=""
            width={382}
            height={254}
            className="aspect-[382/254] w-7 bg-transparent object-contain"
          />
        </div>

        <div className="min-w-0 flex-1 bg-white">
          {isPending || assistantResponse === null ? (
            <div
              role="status"
              aria-label="Kera Buddy is typing"
              className="inline-flex items-center gap-1.5 py-2.5"
            >
              <span className="sr-only">Kera Buddy is typing...</span>
              <span className="kera-typing-dot-1 h-2 w-2 rounded-full bg-[#111111]" />
              <span className="kera-typing-dot-2 h-2 w-2 rounded-full bg-[#111111]" />
              <span className="kera-typing-dot-3 h-2 w-2 rounded-full bg-[#111111]" />
            </div>
          ) : (
            <>
              <SafeMarkdown content={assistantResponse} />

              {destinations && destinations.length > 0 && (
                <DestinationMapCard destinations={destinations} mode={mode} />
              )}

              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={handleCopy}
                    title="Copy response"
                    aria-label="Copy assistant response"
                    className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[12px] font-medium text-[#737373] transition-colors hover:bg-[#F5F5F5] hover:text-[#111111]"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#111111]" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />
                        <span>Copy</span>
                      </>
                    )}
                  </button>

                  {onToggleSpeak && (
                    <button
                      type="button"
                      disabled={!isTtsSupported}
                      onClick={onToggleSpeak}
                      title={
                        !isTtsSupported
                          ? "Voice playback is unavailable in this browser"
                          : isSpeaking
                            ? "Stop speaking"
                            : "Listen to response"
                      }
                      aria-label={
                        isSpeaking
                          ? "Stop reading response aloud"
                          : "Read response aloud"
                      }
                      className={`inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[12px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                        isSpeaking
                          ? "bg-black text-white"
                          : "text-[#737373] hover:bg-[#F5F5F5] hover:text-[#111111]"
                      }`}
                    >
                      {isSpeaking ? (
                        <>
                          <Square className="h-3 w-3 fill-current" />
                          <span>Stop</span>
                        </>
                      ) : (
                        <>
                          <Volume2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                          <span>Listen</span>
                        </>
                      )}
                    </button>
                  )}
                </div>

                {timestamp && (
                  <span className="text-[11px] text-[#737373]">{timestamp}</span>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
