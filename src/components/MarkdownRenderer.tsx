import type { ReactNode } from "react";
import type { Ue4ExecResult } from "../types";
import { CodeBlock } from "./CodeBlock";

interface MarkdownRendererProps {
  content: string;
  onRunInUe4?: (code: string, language: string) => Promise<Ue4ExecResult>;
}

function renderInline(text: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const pattern = /(`[^`]+`|\*\*[^*]+\*\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith("`") && token.endsWith("`")) {
      nodes.push(
        <code
          key={match.index}
          className="rounded bg-subtle px-1.5 py-0.5 font-mono text-[0.875em] text-[#D7E6F5]"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith("**") && token.endsWith("**")) {
      nodes.push(
        <strong key={match.index} className="font-semibold text-ink">
          {token.slice(2, -2)}
        </strong>
      );
    }
    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

interface Segment {
  type: "text" | "code";
  content: string;
  language?: string;
}

function splitCodeFences(raw: string): Segment[] {
  const segments: Segment[] = [];
  const fenceRegex = /```([A-Za-z0-9_+-]*)\n([\s\S]*?)```/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = fenceRegex.exec(raw)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ type: "text", content: raw.slice(lastIndex, match.index) });
    }
    segments.push({
      type: "code",
      language: match[1] || "text",
      content: match[2].replace(/\n$/, ""),
    });
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < raw.length) {
    const tail = raw.slice(lastIndex);
    // Handle still-streaming unclosed code fence gracefully
    const openFence = tail.match(/```([A-Za-z0-9_+-]*)\n([\s\S]*)$/);
    if (openFence && openFence.index !== undefined) {
      if (openFence.index > 0) {
        segments.push({ type: "text", content: tail.slice(0, openFence.index) });
      }
      segments.push({
        type: "code",
        language: openFence[1] || "text",
        content: openFence[2],
      });
    } else {
      segments.push({ type: "text", content: tail });
    }
  }

  return segments;
}

function renderTextBlock(block: string, keyPrefix: string): ReactNode[] {
  const lines = block.split("\n");
  const elements: ReactNode[] = [];
  let listItems: { ordered: boolean; text: string }[] = [];

  const flushList = (idx: number) => {
    if (listItems.length === 0) return;
    const isOrdered = listItems[0].ordered;
    const ListTag = isOrdered ? "ol" : "ul";
    elements.push(
      <ListTag
        key={`${keyPrefix}-list-${idx}`}
        className={`my-2.5 space-y-1.5 pl-5 text-[15px] leading-relaxed text-[#D8DCE3] ${
          isOrdered ? "list-decimal" : "list-disc"
        }`}
      >
        {listItems.map((item, i) => (
          <li key={i} className="pl-1">
            {renderInline(item.text)}
          </li>
        ))}
      </ListTag>
    );
    listItems = [];
  };

  lines.forEach((line, idx) => {
    const trimmed = line.trim();
    if (!trimmed) {
      flushList(idx);
      return;
    }

    const headingMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      flushList(idx);
      const level = headingMatch[1].length;
      const text = headingMatch[2];
      if (level <= 2) {
        elements.push(
          <h3
            key={`${keyPrefix}-h-${idx}`}
            className="mt-5 mb-2 text-lg font-semibold tracking-tight text-ink"
          >
            {renderInline(text)}
          </h3>
        );
      } else {
        elements.push(
          <h4
            key={`${keyPrefix}-h-${idx}`}
            className="mt-4 mb-1.5 text-[15px] font-semibold text-ink"
          >
            {renderInline(text)}
          </h4>
        );
      }
      return;
    }

    if (/^---+$/.test(trimmed)) {
      flushList(idx);
      elements.push(<hr key={`${keyPrefix}-hr-${idx}`} className="my-4 border-line" />);
      return;
    }

    const orderedMatch = trimmed.match(/^\d+\.\s+(.+)$/);
    if (orderedMatch) {
      if (listItems.length > 0 && !listItems[0].ordered) flushList(idx);
      listItems.push({ ordered: true, text: orderedMatch[1] });
      return;
    }

    const unorderedMatch = trimmed.match(/^[-*]\s+(.+)$/);
    if (unorderedMatch) {
      if (listItems.length > 0 && listItems[0].ordered) flushList(idx);
      listItems.push({ ordered: false, text: unorderedMatch[1] });
      return;
    }

    flushList(idx);
    elements.push(
      <p key={`${keyPrefix}-p-${idx}`} className="my-2 text-[15px] leading-[1.65] text-[#D8DCE3]">
        {renderInline(trimmed)}
      </p>
    );
  });

  flushList(lines.length);
  return elements;
}

export function MarkdownRenderer({ content, onRunInUe4 }: MarkdownRendererProps) {
  const segments = splitCodeFences(content);

  return (
    <div className="min-w-0 break-words">
      {segments.map((seg, i) =>
        seg.type === "code" ? (
          <CodeBlock
            key={i}
            code={seg.content}
            language={seg.language}
            onRunInUe4={onRunInUe4}
          />
        ) : (
          <div key={i}>{renderTextBlock(seg.content, `seg-${i}`)}</div>
        )
      )}
    </div>
  );
}
