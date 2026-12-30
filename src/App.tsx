import { useCallback, useEffect, useState } from "react";
import {
  BookOpen,
  CheckSquare,
  FileCode2,
  Menu,
  MessageSquare,
  Plug,
  Wrench,
  X,
} from "lucide-react";
import type {
  AppView,
  BuildStep,
  ChatImageAttachment,
  ChatMessage,
  ChatThread,
  ProjectContext,
  TrackId,
  Ue4BridgeStatus,
  Ue4ConnectionConfig,
  Ue4ExecResult,
} from "./types";
import { PROJECT_TRACKS } from "./data/ue427Data";
import { AssistantView } from "./components/AssistantView";
import { BuilderView } from "./components/BuilderView";
import { TemplatesView } from "./components/TemplatesView";
import { TroubleshooterView } from "./components/TroubleshooterView";
import { BridgeView } from "./components/BridgeView";
import { ReferenceView } from "./components/ReferenceView";

const STORAGE_KEYS = {
  context: "ue427_context_v1",
  threads: "ue427_threads_v1",
  checked: "ue427_checked_v1",
  notes: "ue427_notes_v1",
  customSteps: "ue427_custom_steps_v1",
  track: "ue427_track_v1",
  bridge: "ue427_bridge_v1",
};

const DEFAULT_CONTEXT: ProjectContext = {
  projectName: "MyProject",
  projectType: PROJECT_TRACKS[0].name,
  platform: "Windows 64-bit",
  workflow: "Hybrid (Blueprint + C++)",
};

function createEmptyThread(): ChatThread {
  return {
    id: `thread-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: "New session",
    updatedAt: Date.now(),
    messages: [],
  };
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

const NAV_ITEMS: Array<{
  id: AppView;
  label: string;
  title: string;
  icon: typeof MessageSquare;
}> = [
  { id: "assistant", label: "Assistant", title: "UE 4.27.2 Build Assistant", icon: MessageSquare },
  { id: "builder", label: "Project Builder", title: "Manual Project Checklist", icon: CheckSquare },
  { id: "templates", label: "Templates", title: "Code, Config & CLI Templates", icon: FileCode2 },
  { id: "troubleshooter", label: "Troubleshooter", title: "Errors & Log Analyzer", icon: Wrench },
  { id: "bridge", label: "Connect UE4", title: "Local UE 4.27.2 Editor Bridge", icon: Plug },
  { id: "reference", label: "Reference", title: "Shortcuts & Console Commands", icon: BookOpen },
];

export default function App() {
  const [view, setView] = useState<AppView>("assistant");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [context, setContext] = useState<ProjectContext>(() =>
    readJson<ProjectContext>(STORAGE_KEYS.context, DEFAULT_CONTEXT)
  );
  const [selectedTrackId, setSelectedTrackId] = useState<TrackId>(() =>
    readJson<TrackId>(STORAGE_KEYS.track, "third-person")
  );
  const [checkedSteps, setCheckedSteps] = useState<Record<string, boolean>>(() =>
    readJson<Record<string, boolean>>(STORAGE_KEYS.checked, {})
  );
  const [stepNotes, setStepNotes] = useState<Record<string, string>>(() =>
    readJson<Record<string, string>>(STORAGE_KEYS.notes, {})
  );
  const [customSteps, setCustomSteps] = useState<Record<string, BuildStep[]>>(() =>
    readJson<Record<string, BuildStep[]>>(STORAGE_KEYS.customSteps, {})
  );
  const [threads, setThreads] = useState<ChatThread[]>(() => {
    const saved = readJson<ChatThread[]>(STORAGE_KEYS.threads, []);
    if (saved.length > 0) {
      // Strip transient image preview dataURLs only if missing
      return saved;
    }
    return [createEmptyThread()];
  });
  const [activeThreadId, setActiveThreadId] = useState<string>(() => threads[0].id);
  const [isStreaming, setIsStreaming] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [bridgeConfig, setBridgeConfig] = useState<Ue4ConnectionConfig>(() =>
    readJson<Ue4ConnectionConfig>(STORAGE_KEYS.bridge, {
      bridgePort: 30015,
      rcPort: 30010,
      ueInstallPath: "C:\\Program Files\\Epic Games\\UE_4.27",
      projectPath: `D:\\UE4Projects\\${DEFAULT_CONTEXT.projectName}\\${DEFAULT_CONTEXT.projectName}.uproject`,
    })
  );
  const [bridgeStatus, setBridgeStatus] = useState<Ue4BridgeStatus | null>(null);
  const [bridgeChecking, setBridgeChecking] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.bridge, JSON.stringify(bridgeConfig));
    } catch {
      // Storage unavailable
    }
  }, [bridgeConfig]);

  const checkBridgeStatus = useCallback(async () => {
    setBridgeChecking(true);
    try {
      const response = await fetch("/api/ue4/status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bridgePort: bridgeConfig.bridgePort,
          rcPort: bridgeConfig.rcPort,
        }),
      });
      if (response.ok) {
        const data = (await response.json()) as Ue4BridgeStatus;
        setBridgeStatus(data);
      }
    } catch {
      // Ignored; offline state remains visible
    } finally {
      setBridgeChecking(false);
    }
  }, [bridgeConfig.bridgePort, bridgeConfig.rcPort]);

  const runPythonInUe4 = useCallback(
    async (code: string): Promise<Ue4ExecResult> => {
      try {
        const response = await fetch("/api/ue4/python", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            bridgePort: bridgeConfig.bridgePort,
            code,
          }),
        });
        const data = (await response.json()) as Ue4ExecResult;
        if (!response.ok || !data.ok) {
          return { ok: false, error: data.error || `Request failed (${response.status})` };
        }
        return data;
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : "Could not reach local UE4 bridge.",
        };
      }
    },
    [bridgeConfig.bridgePort]
  );

  const runConsoleInUe4 = useCallback(
    async (command: string): Promise<Ue4ExecResult> => {
      try {
        const response = await fetch("/api/ue4/console", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            bridgePort: bridgeConfig.bridgePort,
            rcPort: bridgeConfig.rcPort,
            command,
          }),
        });
        const data = (await response.json()) as Ue4ExecResult;
        if (!response.ok || !data.ok) {
          return { ok: false, error: data.error || `Request failed (${response.status})` };
        }
        return data;
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : "Could not reach local UE4 bridge.",
        };
      }
    },
    [bridgeConfig.bridgePort, bridgeConfig.rcPort]
  );

  const handleRunCodeBlockInUe4 = useCallback(
    async (code: string, language: string): Promise<Ue4ExecResult> => {
      if (language === "console") {
        return runConsoleInUe4(code.trim().split("\n")[0]);
      }
      return runPythonInUe4(code);
    },
    [runConsoleInUe4, runPythonInUe4]
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.context, JSON.stringify(context));
    } catch {
      // Storage unavailable
    }
  }, [context]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.track, JSON.stringify(selectedTrackId));
    } catch {
      // Storage unavailable
    }
  }, [selectedTrackId]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.checked, JSON.stringify(checkedSteps));
    } catch {
      // Storage unavailable
    }
  }, [checkedSteps]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.notes, JSON.stringify(stepNotes));
    } catch {
      // Storage unavailable
    }
  }, [stepNotes]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.customSteps, JSON.stringify(customSteps));
    } catch {
      // Storage unavailable
    }
  }, [customSteps]);

  useEffect(() => {
    try {
      // Persist text history without huge base64 image blobs
      const lightThreads = threads.map((t) => ({
        ...t,
        messages: t.messages.map((m) => ({
          id: m.id,
          role: m.role,
          content: m.content,
          timestamp: m.timestamp,
          error: m.error,
        })),
      }));
      window.localStorage.setItem(STORAGE_KEYS.threads, JSON.stringify(lightThreads.slice(0, 20)));
    } catch {
      // Storage quota exceeded
    }
  }, [threads]);

  const sendMessage = useCallback(
    async (text: string, image?: ChatImageAttachment) => {
      if (isStreaming) return;
      const trimmed = text.trim();
      if (!trimmed && !image) return;

      setErrorMessage(null);
      const userMsg: ChatMessage = {
        id: `msg-u-${Date.now()}`,
        role: "user",
        content: trimmed || "Analyze this Unreal Engine 4.27.2 screenshot.",
        timestamp: Date.now(),
        image,
      };
      const assistantId = `msg-a-${Date.now() + 1}`;
      const placeholderMsg: ChatMessage = {
        id: assistantId,
        role: "assistant",
        content: "",
        timestamp: Date.now(),
      };

      const targetThreadId = activeThreadId;
      let requestMessages: Array<{
        role: "user" | "assistant";
        content: string;
        image?: { mimeType: string; data: string };
      }> = [];

      setThreads((prev) =>
        prev.map((thread) => {
          if (thread.id !== targetThreadId) return thread;
          const nextTitle =
            thread.messages.length === 0
              ? (trimmed || "Screenshot analysis").slice(0, 42)
              : thread.title;
          const prior = thread.messages.filter((m) => m.content.trim() || m.image);
          requestMessages = [...prior, userMsg].slice(-20).map((m) => ({
            role: m.role,
            content: m.content,
            ...(m.image ? { image: { mimeType: m.image.mimeType, data: m.image.data } } : {}),
          }));
          return {
            ...thread,
            title: nextTitle,
            updatedAt: Date.now(),
            messages: [...thread.messages, userMsg, placeholderMsg],
          };
        })
      );

      setIsStreaming(true);

      try {
        const response = await fetch("/api/assistant", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            messages: requestMessages,
            context,
          }),
        });

        if (!response.ok) {
          const payload = (await response.json().catch(() => ({}))) as { error?: string };
          throw new Error(payload.error || `Request failed (${response.status})`);
        }

        const reader = response.body?.getReader();
        if (!reader) {
          throw new Error("Streaming response body was unavailable.");
        }

        const decoder = new TextDecoder();
        let buffer = "";
        let accumulated = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          const parts = buffer.split("\n\n");
          buffer = parts.pop() ?? "";

          for (const chunk of parts) {
            const line = chunk.trim();
            if (!line.startsWith("data:")) continue;
            const jsonStr = line.slice(5).trim();
            if (!jsonStr) continue;
            const evt = JSON.parse(jsonStr) as {
              type: "delta" | "done" | "error";
              text?: string;
              message?: string;
            };
            if (evt.type === "delta" && evt.text) {
              accumulated += evt.text;
              const snapshot = accumulated;
              setThreads((prev) =>
                prev.map((t) =>
                  t.id === targetThreadId
                    ? {
                        ...t,
                        messages: t.messages.map((m) =>
                          m.id === assistantId ? { ...m, content: snapshot } : m
                        ),
                      }
                    : t
                )
              );
            } else if (evt.type === "error") {
              throw new Error(evt.message || "Upstream assistant error.");
            }
          }
        }
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Could not reach the assistant service.";
        setErrorMessage(message);
        setThreads((prev) =>
          prev.map((t) =>
            t.id === targetThreadId
              ? {
                  ...t,
                  messages: t.messages.map((m) =>
                    m.id === assistantId
                      ? {
                          ...m,
                          content: m.content || message,
                          error: true,
                        }
                      : m
                  ),
                }
              : t
          )
        );
      } finally {
        setIsStreaming(false);
      }
    },
    [activeThreadId, context, isStreaming]
  );

  const handleAskFromOtherView = (prompt: string) => {
    setView("assistant");
    setMobileMenuOpen(false);
    void sendMessage(prompt);
  };

  const handleNewThread = () => {
    const fresh = createEmptyThread();
    setThreads((prev) => [fresh, ...prev]);
    setActiveThreadId(fresh.id);
    setErrorMessage(null);
  };

  const handleDeleteThread = (id: string) => {
    setThreads((prev) => {
      const remaining = prev.filter((t) => t.id !== id);
      if (remaining.length === 0) {
        const fresh = createEmptyThread();
        setActiveThreadId(fresh.id);
        return [fresh];
      }
      if (activeThreadId === id) {
        setActiveThreadId(remaining[0].id);
      }
      return remaining;
    });
  };

  const handleToggleStep = (stepId: string) => {
    setCheckedSteps((prev) => ({ ...prev, [stepId]: !prev[stepId] }));
  };

  const handleUpdateNote = (stepId: string, note: string) => {
    setStepNotes((prev) => ({ ...prev, [stepId]: note }));
  };

  const handleAddCustomStep = (trackId: TrackId, step: BuildStep) => {
    setCustomSteps((prev) => ({
      ...prev,
      [trackId]: [...(prev[trackId] ?? []), step],
    }));
  };

  const handleRemoveCustomStep = (trackId: TrackId, stepId: string) => {
    setCustomSteps((prev) => ({
      ...prev,
      [trackId]: (prev[trackId] ?? []).filter((s) => s.id !== stepId),
    }));
    setCheckedSteps((prev) => {
      const next = { ...prev };
      delete next[stepId];
      return next;
    });
  };

  const handleResetTrack = (trackId: TrackId) => {
    const track = PROJECT_TRACKS.find((t) => t.id === trackId);
    if (!track) return;
    const ids = new Set([
      ...track.phases.flatMap((p) => p.steps.map((s) => s.id)),
      ...(customSteps[trackId] ?? []).map((s) => s.id),
    ]);
    setCheckedSteps((prev) => {
      const next = { ...prev };
      ids.forEach((id) => delete next[id]);
      return next;
    });
  };

  const activeNav = NAV_ITEMS.find((item) => item.id === view) ?? NAV_ITEMS[0];

  const activeTrack =
    PROJECT_TRACKS.find((t) => t.id === selectedTrackId) ?? PROJECT_TRACKS[0];
  const trackTotalSteps =
    activeTrack.phases.reduce((sum, p) => sum + p.steps.length, 0) +
    (customSteps[activeTrack.id]?.length ?? 0);
  const trackDoneSteps = [
    ...activeTrack.phases.flatMap((p) => p.steps),
    ...(customSteps[activeTrack.id] ?? []),
  ].filter((s) => checkedSteps[s.id]).length;

  return (
    <div className="flex h-full overflow-hidden bg-canvas text-ink">
      {/* Mobile drawer overlay */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/60 md:hidden"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-60 flex-col border-r border-line bg-surface transition-transform duration-200 md:static md:translate-x-0 ${
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-14 items-center justify-between border-b border-line px-5">
          <span className="font-display text-base font-bold tracking-tight text-white whitespace-nowrap shrink-0">
            UE4.27 Bench
          </span>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="rounded p-1 text-ink-muted hover:text-ink md:hidden"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 p-3" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setView(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                  active
                    ? "bg-elevated text-white"
                    : "text-ink-muted hover:bg-elevated/60 hover:text-ink"
                }`}
              >
                <Icon className={`h-4 w-4 shrink-0 ${active ? "text-accent-soft" : "text-ink-faint"}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-line p-4 space-y-2">
          <p className="text-xs font-medium text-ink">Active checklist</p>
          <p className="truncate text-xs text-ink-muted">{activeTrack.name}</p>
          <div className="flex items-center justify-between text-xs text-ink-faint tabular-nums">
            <span>Progress</span>
            <span>
              {trackDoneSteps} / {trackTotalSteps}
            </span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-subtle">
            <div
              className="h-full origin-left rounded-full bg-accent transition-transform duration-200"
              style={{
                transform: `scaleX(${trackTotalSteps ? trackDoneSteps / trackTotalSteps : 0})`,
              }}
            />
          </div>
        </div>
      </aside>

      {/* Main workspace */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center justify-between gap-4 border-b border-line bg-surface px-4 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-md p-1.5 text-ink-muted hover:bg-elevated hover:text-ink md:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex min-w-0 items-center gap-2 text-sm">
              <span className="hidden text-ink-faint sm:inline whitespace-nowrap">
                {context.projectName || "MyProject"}
              </span>
              <span className="hidden text-ink-faint sm:inline" aria-hidden="true">
                /
              </span>
              <h1 className="truncate font-display text-sm font-semibold text-ink sm:text-base">
                {activeNav.title}
              </h1>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              if (view === "assistant") {
                handleNewThread();
              } else {
                setView("assistant");
              }
            }}
            className="rounded-md bg-accent px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-accent-hover whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-soft"
          >
            {view === "assistant" ? "New Session" : "Open Assistant"}
          </button>
        </header>

        <main className="min-h-0 flex-1 overflow-hidden">
          {view === "assistant" && (
            <AssistantView
              context={context}
              onUpdateContext={setContext}
              threads={threads}
              activeThreadId={activeThreadId}
              onSelectThread={setActiveThreadId}
              onDeleteThread={handleDeleteThread}
              onSendMessage={sendMessage}
              isStreaming={isStreaming}
              errorMessage={errorMessage}
              onDismissError={() => setErrorMessage(null)}
              onRunInUe4={handleRunCodeBlockInUe4}
            />
          )}

          {view === "builder" && (
            <BuilderView
              selectedTrackId={selectedTrackId}
              onSelectTrack={(id) => {
                setSelectedTrackId(id);
                const found = PROJECT_TRACKS.find((t) => t.id === id);
                if (found) {
                  setContext((prev) => ({
                    ...prev,
                    projectType: found.name,
                    platform: found.recommendedPlatform,
                    workflow: found.recommendedWorkflow,
                  }));
                }
              }}
              checkedSteps={checkedSteps}
              onToggleStep={handleToggleStep}
              stepNotes={stepNotes}
              onUpdateNote={handleUpdateNote}
              customSteps={customSteps}
              onAddCustomStep={handleAddCustomStep}
              onRemoveCustomStep={handleRemoveCustomStep}
              onResetTrack={handleResetTrack}
              onAskAssistant={handleAskFromOtherView}
            />
          )}

          {view === "templates" && (
            <TemplatesView defaultProjectName={context.projectName} />
          )}

          {view === "troubleshooter" && (
            <TroubleshooterView onAskAssistant={handleAskFromOtherView} />
          )}

          {view === "bridge" && (
            <BridgeView
              config={bridgeConfig}
              onUpdateConfig={setBridgeConfig}
              status={bridgeStatus}
              checking={bridgeChecking}
              onCheckStatus={checkBridgeStatus}
              onRunPython={runPythonInUe4}
              onRunConsole={runConsoleInUe4}
            />
          )}

          {view === "reference" && <ReferenceView />}
        </main>
      </div>
    </div>
  );
}
