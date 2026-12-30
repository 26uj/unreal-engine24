import { useMemo, useState } from "react";
import { MessageSquare, Search } from "lucide-react";
import type { ErrorCategory } from "../types";
import { ERROR_CATALOG } from "../data/ue427Data";

interface TroubleshooterViewProps {
  onAskAssistant: (prompt: string) => void;
}

const CATEGORIES: ErrorCategory[] = [
  "All",
  "Compiler / VS2019",
  "Cook / Package",
  "Blueprint",
  "Lighting",
  "Android / SDK",
  "Editor / Project",
];

export function TroubleshooterView({ onAskAssistant }: TroubleshooterViewProps) {
  const [logInput, setLogInput] = useState("");
  const [category, setCategory] = useState<ErrorCategory>("All");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ERROR_CATALOG.filter((entry) => {
      if (category !== "All" && entry.category !== category) return false;
      if (!q) return true;
      return (
        entry.title.toLowerCase().includes(q) ||
        entry.symptom.toLowerCase().includes(q) ||
        entry.rootCause.toLowerCase().includes(q) ||
        entry.fixes.some((f) => f.toLowerCase().includes(q))
      );
    });
  }, [category, query]);

  const handleAnalyzeLog = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = logInput.trim();
    if (!cleaned) return;
    onAskAssistant(
      `Please diagnose this Unreal Engine 4.27.2 Output Log / compiler error and give me ordered manual fix steps:\n\n\`\`\`text\n${cleaned.slice(
        0,
        12000
      )}\n\`\`\``
    );
    setLogInput("");
  };

  return (
    <div className="h-full overflow-y-auto px-4 py-6 lg:px-8">
      <div className="mx-auto max-w-5xl space-y-6 pb-10">
        {/* Live log analyzer */}
        <form
          onSubmit={handleAnalyzeLog}
          className="rounded-xl border border-line bg-surface p-5 space-y-3"
        >
          <div>
            <h2 className="text-base font-semibold text-ink">
              Diagnose a Build or Output Log
            </h2>
            <p className="mt-1 text-xs text-ink-muted">
              Paste the red lines from Visual Studio 2019, UnrealBuildTool, or UE 4.27.2 Output Log (include 20–40 lines before &ldquo;Unknown Cook Failure&rdquo;).
            </p>
          </div>
          <textarea
            rows={4}
            value={logInput}
            onChange={(e) => setLogInput(e.target.value)}
            placeholder="LogCook: Error: ... or error LNK2019: unresolved external symbol ..."
            className="w-full rounded-lg border border-line bg-canvas p-3 font-mono text-xs leading-relaxed text-ink placeholder:text-ink-faint focus:border-accent focus:outline-none"
          />
          <div className="flex items-center justify-end">
            <button
              type="submit"
              disabled={!logInput.trim()}
              className="inline-flex items-center gap-2 rounded-md bg-accent px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap"
            >
              <MessageSquare className="h-3.5 w-3.5" />
              <span>Analyze log with assistant</span>
            </button>
          </div>
        </form>

        {/* Filter & Search */}
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-1 rounded-lg border border-line bg-surface p-1">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  category === cat
                    ? "bg-accent text-white"
                    : "text-ink-muted hover:bg-elevated hover:text-ink"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
          <div className="relative w-full lg:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-faint" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search common errors..."
              className="w-full rounded-md border border-line bg-surface py-2 pl-9 pr-3 text-xs text-ink placeholder:text-ink-faint focus:border-accent focus:outline-none"
            />
          </div>
        </div>

        {/* Known error guide */}
        {filtered.length === 0 ? (
          <div className="rounded-xl border border-line bg-surface px-6 py-12 text-center">
            <p className="text-sm text-ink-muted">No matching error entries found.</p>
            <button
              type="button"
              onClick={() => {
                setCategory("All");
                setQuery("");
              }}
              className="mt-3 rounded-md border border-line bg-elevated px-4 py-1.5 text-xs font-medium text-ink hover:bg-subtle"
            >
              Clear filter
            </button>
          </div>
        ) : (
          <div className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
            {filtered.map((entry) => (
              <article key={entry.id} className="p-5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-ink-faint">{entry.category}</p>
                    <h3 className="mt-1 font-mono text-sm font-semibold text-ink">
                      {entry.title}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => onAskAssistant(entry.askPrompt)}
                    className="inline-flex items-center gap-1.5 rounded-md border border-line bg-elevated px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:bg-subtle whitespace-nowrap shrink-0"
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    <span>Ask assistant</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-3 text-sm md:grid-cols-2">
                  <div>
                    <p className="text-xs font-medium text-ink-muted">Symptom</p>
                    <p className="mt-1 text-sm leading-relaxed text-[#D8DCE3]">{entry.symptom}</p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-ink-muted">Root cause</p>
                    <p className="mt-1 text-sm leading-relaxed text-[#D8DCE3]">{entry.rootCause}</p>
                  </div>
                </div>

                <div>
                  <p className="text-xs font-medium text-ink-muted">Manual fix steps</p>
                  <ol className="mt-1.5 list-decimal space-y-1 pl-5 text-sm leading-relaxed text-[#D8DCE3]">
                    {entry.fixes.map((fix, idx) => (
                      <li key={idx}>{fix}</li>
                    ))}
                  </ol>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
