import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowUpRight,
  ImagePlus,
  Send,
  Trash2,
  X,
} from "lucide-react";
import type {
  ChatImageAttachment,
  ChatMessage,
  ChatThread,
  PlatformTarget,
  ProjectContext,
  Ue4ExecResult,
  WorkflowMode,
} from "../types";
import { PROJECT_TRACKS, STARTER_PROMPTS } from "../data/ue427Data";
import { MarkdownRenderer } from "./MarkdownRenderer";

interface AssistantViewProps {
  context: ProjectContext;
  onUpdateContext: (next: ProjectContext) => void;
  threads: ChatThread[];
  activeThreadId: string;
  onSelectThread: (id: string) => void;
  onDeleteThread: (id: string) => void;
  onSendMessage: (text: string, image?: ChatImageAttachment) => Promise<void>;
  isStreaming: boolean;
  errorMessage: string | null;
  onDismissError: () => void;
  onRunInUe4?: (code: string, language: string) => Promise<Ue4ExecResult>;
}

const PLATFORMS: PlatformTarget[] = [
  "Windows 64-bit",
  "Android (ASTC / ETC2)",
  "Linux 64-bit",
  "Oculus Quest (Android VR)",
];

const WORKFLOWS: WorkflowMode[] = [
  "Hybrid (Blueprint + C++)",
  "Blueprint Only",
  "C++ Only",
];

const HERO_IMAGE = "/src/assets/images/ue4_viewport_hero_1798632672573.jpg";

export function AssistantView({
  context,
  onUpdateContext,
  threads,
  activeThreadId,
  onSelectThread,
  onDeleteThread,
  onSendMessage,
  isStreaming,
  errorMessage,
  onDismissError,
  onRunInUe4,
}: AssistantViewProps) {
  const [draft, setDraft] = useState("");
  const [attachment, setAttachment] = useState<ChatImageAttachment | null>(null);
  const [attachError, setAttachError] = useState<string | null>(null);
  const [heroFailed, setHeroFailed] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const activeThread = threads.find((t) => t.id === activeThreadId) ?? threads[0];
  const messages: ChatMessage[] = activeThread?.messages ?? [];

  useEffect(() => {
    if (scrollRef.current && messages.length > 0) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages.length, isStreaming, activeThreadId]);

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = draft.trim();
    if ((!trimmed && !attachment) || isStreaming) return;
    const imageToSend = attachment ?? undefined;
    setDraft("");
    setAttachment(null);
    setAttachError(null);
    await onSendMessage(trimmed, imageToSend);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void handleSubmit();
    }
  };

  const processImageFile = (file: File) => {
    const valid = ["image/png", "image/jpeg", "image/webp"];
    if (!valid.includes(file.type)) {
      setAttachError("Please attach a PNG, JPEG, or WebP screenshot.");
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setAttachError("Image must be 4 MB or smaller.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const commaIdx = result.indexOf(",");
      if (commaIdx === -1) return;
      setAttachment({
        mimeType: file.type,
        data: result.slice(commaIdx + 1),
        previewUrl: result,
        name: file.name,
      });
      setAttachError(null);
    };
    reader.readAsDataURL(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processImageFile(file);
    e.target.value = "";
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (item.type.startsWith("image/")) {
        const file = item.getAsFile();
        if (file) {
          processImageFile(file);
          break;
        }
      }
    }
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* Context toolbar */}
      <div className="shrink-0 border-b border-line bg-surface px-4 py-3 lg:px-8">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-xs text-ink-muted">
              <span className="whitespace-nowrap">Project</span>
              <input
                type="text"
                value={context.projectName}
                onChange={(e) =>
                  onUpdateContext({ ...context, projectName: e.target.value.slice(0, 48) })
                }
                placeholder="MyProject"
                className="w-32 rounded-md border border-line bg-canvas px-2.5 py-1.5 font-mono text-xs text-ink focus:border-accent focus:outline-none"
              />
            </label>

            <label className="flex items-center gap-2 text-xs text-ink-muted">
              <span className="whitespace-nowrap">Track</span>
              <select
                value={context.projectType}
                onChange={(e) => onUpdateContext({ ...context, projectType: e.target.value })}
                className="rounded-md border border-line bg-canvas px-2.5 py-1.5 text-xs text-ink focus:border-accent focus:outline-none"
              >
                {PROJECT_TRACKS.map((track) => (
                  <option key={track.id} value={track.name}>
                    {track.name}
                  </option>
                ))}
                <option value="General UE 4.27.2 Project">General UE 4.27.2 Project</option>
              </select>
            </label>

            <label className="flex items-center gap-2 text-xs text-ink-muted">
              <span className="whitespace-nowrap">Platform</span>
              <select
                value={context.platform}
                onChange={(e) =>
                  onUpdateContext({ ...context, platform: e.target.value as PlatformTarget })
                }
                className="rounded-md border border-line bg-canvas px-2.5 py-1.5 text-xs text-ink focus:border-accent focus:outline-none"
              >
                {PLATFORMS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex items-center gap-2 text-xs text-ink-muted">
              <span className="whitespace-nowrap">Workflow</span>
              <select
                value={context.workflow}
                onChange={(e) =>
                  onUpdateContext({ ...context, workflow: e.target.value as WorkflowMode })
                }
                className="rounded-md border border-line bg-canvas px-2.5 py-1.5 text-xs text-ink focus:border-accent focus:outline-none"
              >
                {WORKFLOWS.map((w) => (
                  <option key={w} value={w}>
                    {w}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {threads.length > 1 && (
              <select
                aria-label="Conversation history"
                value={activeThreadId}
                onChange={(e) => onSelectThread(e.target.value)}
                className="max-w-[180px] truncate rounded-md border border-line bg-canvas px-2.5 py-1.5 text-xs text-ink focus:border-accent focus:outline-none"
              >
                {threads.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>
            )}
            {threads.length > 1 && activeThread && (
              <button
                type="button"
                onClick={() => onDeleteThread(activeThread.id)}
                title="Delete current conversation"
                className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-line bg-elevated text-ink-muted transition-colors hover:bg-subtle hover:text-red-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Scrollable conversation area */}
      <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto px-4 py-6 lg:px-8">
        <div className="mx-auto max-w-4xl">
          {messages.length === 0 ? (
            <div className="space-y-8 py-2">
              {/* Hero visual band */}
              <div className="relative overflow-hidden rounded-xl border border-line bg-surface">
                <div className="relative aspect-[21/9] min-h-[190px] w-full">
                  {!heroFailed ? (
                    <img
                      src={HERO_IMAGE}
                      alt="Minimalist architectural 3D graybox blockout on a dark perspective grid"
                      referrerPolicy="no-referrer"
                      onError={() => setHeroFailed(true)}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="h-full w-full bg-[radial-gradient(circle_at_30%_25%,rgba(14,134,212,0.18),transparent_55%),linear-gradient(135deg,#181b20_0%,#121417_100%)]" />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#121417]/95 via-[#121417]/55 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8">
                    <p className="text-xs text-ink-muted">
                      Unreal Engine 4.27.2 · Visual Studio 2019 · Blueprint &amp; C++
                    </p>
                    <h2
                      className="mt-2 max-w-2xl text-2xl font-semibold tracking-tight text-white sm:text-3xl"
                      style={{ textWrap: "balance" }}
                    >
                      Manual build guidance tailored to Unreal Engine 4.27.2
                    </h2>
                    <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#CBD5E1]">
                      Ask for exact editor menu paths, Blueprint node wiring, C++ headers, Lightmass settings, or paste a build log or screenshot to diagnose errors.
                    </p>
                  </div>
                </div>
              </div>

              {/* Starter prompts list (hairline rows, zero pill soup) */}
              <div>
                <h3 className="mb-3 text-sm font-medium text-ink-muted">
                  Common starting tasks
                </h3>
                <div className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
                  {STARTER_PROMPTS.map((item) => (
                    <button
                      key={item.title}
                      type="button"
                      onClick={() => void onSendMessage(item.prompt)}
                      className="group flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-ink group-hover:text-white">
                          {item.title}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-ink-muted">
                          {item.prompt}
                        </p>
                      </div>
                      <ArrowUpRight className="h-4 w-4 shrink-0 text-ink-faint transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent-soft" />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-6 pb-4">
              {messages.map((msg) => {
                const isUser = msg.role === "user";
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}
                  >
                    <div className="mb-1.5 flex items-center gap-2 text-xs text-ink-faint">
                      <span>{isUser ? "You" : "UE 4.27.2 Assistant"}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {new Date(msg.timestamp).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>

                    {isUser ? (
                      <div className="max-w-2xl rounded-xl border border-line-strong bg-elevated px-4 py-3 text-[15px] leading-relaxed text-ink">
                        {msg.image && (
                          <img
                            src={msg.image.previewUrl}
                            alt={msg.image.name}
                            className="mb-2.5 max-h-60 rounded-lg border border-line object-contain"
                          />
                        )}
                        <p className="whitespace-pre-wrap">{msg.content}</p>
                      </div>
                    ) : (
                      <div className="w-full rounded-xl border border-line bg-surface px-5 py-4">
                        {msg.content ? (
                          <MarkdownRenderer content={msg.content} onRunInUe4={onRunInUe4} />
                        ) : (
                          <p className="text-sm text-ink-muted">
                            Writing Unreal Engine 4.27.2 instructions...
                          </p>
                        )}
                        {msg.error && (
                          <p className="mt-2 flex items-center gap-2 text-xs text-red-400">
                            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                            <span>Response interrupted.</span>
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Composer */}
      <div className="shrink-0 border-t border-line bg-surface px-4 py-3.5 lg:px-8">
        <div className="mx-auto max-w-4xl">
          {(errorMessage || attachError) && (
            <div className="mb-2.5 flex items-center justify-between gap-3 rounded-lg border border-red-500/40 bg-red-500/10 px-3.5 py-2 text-xs text-red-300">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{errorMessage || attachError}</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  onDismissError();
                  setAttachError(null);
                }}
                className="text-red-300 hover:text-white"
                aria-label="Dismiss error"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {attachment && (
            <div className="mb-2.5 flex items-center gap-3 rounded-lg border border-line bg-elevated p-2">
              <img
                src={attachment.previewUrl}
                alt={attachment.name}
                className="h-12 w-16 rounded object-cover"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-medium text-ink">{attachment.name}</p>
                <p className="text-xs text-ink-muted">Attached screenshot for analysis</p>
              </div>
              <button
                type="button"
                onClick={() => setAttachment(null)}
                className="rounded p-1 text-ink-muted hover:bg-subtle hover:text-ink"
                aria-label="Remove screenshot"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex items-end gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="Attach editor or Blueprint screenshot (PNG, JPG, WebP)"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-line bg-canvas text-ink-muted transition-colors hover:bg-elevated hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <ImagePlus className="h-4 w-4" />
            </button>

            <textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={handleKeyDown}
              onPaste={handlePaste}
              rows={1}
              placeholder="Ask how to build a feature, paste a UE 4.27.2 error log, or paste a screenshot..."
              className="min-h-[44px] max-h-40 flex-1 resize-y rounded-lg border border-line bg-canvas px-3.5 py-2.5 text-sm leading-relaxed text-ink placeholder:text-ink-faint focus:border-accent focus:outline-none"
            />

            <button
              type="submit"
              disabled={isStreaming || (!draft.trim() && !attachment)}
              className="inline-flex h-11 shrink-0 items-center gap-2 rounded-lg bg-accent px-4 text-sm font-medium text-white transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-soft"
            >
              <Send className="h-4 w-4" />
              <span className="hidden sm:inline">{isStreaming ? "Sending" : "Send"}</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
