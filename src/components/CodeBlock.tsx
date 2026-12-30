import { useState } from "react";
import { Check, Copy, Download, Play } from "lucide-react";
import type { Ue4ExecResult } from "../types";

interface CodeBlockProps {
  code: string;
  language?: string;
  label?: string;
  downloadName?: string;
  onRunInUe4?: (code: string, language: string) => Promise<Ue4ExecResult>;
}

export function CodeBlock({
  code,
  language,
  label,
  downloadName,
  onRunInUe4,
}: CodeBlockProps) {
  const [copied, setCopied] = useState(false);
  const [running, setRunning] = useState(false);
  const [runResult, setRunResult] = useState<Ue4ExecResult | null>(null);

  const normalizedLang = (language || "").toLowerCase();
  const canRunInUe4 =
    Boolean(onRunInUe4) && (normalizedLang === "python" || normalizedLang === "py" || normalizedLang === "console");

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  const handleDownload = () => {
    if (!downloadName) return;
    const blob = new Blob([code], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = downloadName.split("/").pop() || "snippet.txt";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleRun = async () => {
    if (!onRunInUe4 || running) return;
    setRunning(true);
    setRunResult(null);
    const result = await onRunInUe4(code, normalizedLang);
    setRunResult(result);
    setRunning(false);
  };

  return (
    <div className="my-3 overflow-hidden rounded-lg border border-line bg-[#111317]">
      <div className="flex items-center justify-between gap-4 border-b border-line bg-surface px-3.5 py-2">
        <span className="truncate font-mono text-xs text-ink-muted">
          {label || language || "code"}
        </span>
        <div className="flex items-center gap-1.5 shrink-0">
          {canRunInUe4 && (
            <button
              type="button"
              onClick={() => void handleRun()}
              disabled={running}
              className="inline-flex items-center gap-1.5 rounded-md bg-accent/15 px-2.5 py-1 text-xs font-medium text-accent-soft transition-colors hover:bg-accent hover:text-white disabled:opacity-50 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              title="Send this script to your locally connected UE 4.27.2 bridge"
            >
              <Play className="h-3 w-3" />
              <span>{running ? "Running..." : "Run in UE4"}</span>
            </button>
          )}
          {downloadName && (
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-ink-muted transition-colors hover:bg-subtle hover:text-ink whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              title="Download file"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Save</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-ink-muted transition-colors hover:bg-subtle hover:text-ink whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                <span className="text-emerald-400">Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>
      </div>
      <pre className="overflow-x-auto p-4 font-mono text-[13px] leading-relaxed text-[#E3E7EE]">
        <code>{code}</code>
      </pre>
      {runResult && (
        <div
          className={`border-t border-line px-4 py-2.5 font-mono text-xs whitespace-pre-wrap ${
            runResult.ok
              ? "bg-emerald-500/10 text-emerald-200"
              : "bg-red-500/10 text-red-200"
          }`}
        >
          {runResult.ok
            ? runResult.output || "Executed in UE 4.27.2."
            : runResult.error || "Could not execute in UE 4.27.2."}
        </div>
      )}
    </div>
  );
}
