import { useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Play,
  RefreshCw,
  Search,
  Terminal,
  XCircle,
} from "lucide-react";
import type {
  Ue4ActorInfo,
  Ue4BridgeStatus,
  Ue4ConnectionConfig,
  Ue4ExecResult,
} from "../types";
import {
  BRIDGE_PRESETS,
  generateBridgePythonScript,
  generateLauncherBat,
  generateRemoteControlIni,
} from "../data/ue427Bridge";
import { CodeBlock } from "./CodeBlock";

interface BridgeViewProps {
  config: Ue4ConnectionConfig;
  onUpdateConfig: (next: Ue4ConnectionConfig) => void;
  status: Ue4BridgeStatus | null;
  checking: boolean;
  onCheckStatus: () => Promise<void>;
  onRunPython: (code: string) => Promise<Ue4ExecResult>;
  onRunConsole: (command: string) => Promise<Ue4ExecResult>;
}

type BridgeTab = "setup" | "control" | "actors";

export function BridgeView({
  config,
  onUpdateConfig,
  status,
  checking,
  onCheckStatus,
  onRunPython,
  onRunConsole,
}: BridgeViewProps) {
  const [tab, setTab] = useState<BridgeTab>("setup");
  const [consoleCmd, setConsoleCmd] = useState("stat fps");
  const [pythonCode, setPythonCode] = useState(BRIDGE_PRESETS[0].code);
  const [execLoading, setExecLoading] = useState(false);
  const [lastResult, setLastResult] = useState<Ue4ExecResult | null>(null);

  const [actors, setActors] = useState<Ue4ActorInfo[]>([]);
  const [actorTotal, setActorTotal] = useState(0);
  const [actorsLoading, setActorsLoading] = useState(false);
  const [actorsError, setActorsError] = useState<string | null>(null);
  const [actorQuery, setActorQuery] = useState("");

  const isCloudHost = useMemo(() => {
    if (typeof window === "undefined") return false;
    const h = window.location.hostname;
    return h !== "localhost" && h !== "127.0.0.1" && h !== "::1";
  }, []);

  const bridgePy = useMemo(
    () => generateBridgePythonScript(config.bridgePort),
    [config.bridgePort]
  );
  const rcIni = useMemo(() => generateRemoteControlIni(config.rcPort), [config.rcPort]);
  const launcherBat = useMemo(() => generateLauncherBat(config), [config]);

  const anyConnected = Boolean(status?.bridge.connected || status?.remoteControl.connected);

  const handleExecConsole = async (e?: React.FormEvent, overrideCmd?: string) => {
    if (e) e.preventDefault();
    const cmd = (overrideCmd ?? consoleCmd).trim();
    if (!cmd || execLoading) return;
    setExecLoading(true);
    setLastResult(null);
    const res = await onRunConsole(cmd);
    setLastResult(res);
    setExecLoading(false);
  };

  const handleExecPython = async (overrideCode?: string) => {
    const code = (overrideCode ?? pythonCode).trim();
    if (!code || execLoading) return;
    setExecLoading(true);
    setLastResult(null);
    const res = await onRunPython(code);
    setLastResult(res);
    setExecLoading(false);
  };

  const handleLoadActors = async () => {
    setActorsLoading(true);
    setActorsError(null);
    try {
      const response = await fetch("/api/ue4/actors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bridgePort: config.bridgePort }),
      });
      const data = (await response.json()) as {
        ok?: boolean;
        actors?: Ue4ActorInfo[];
        total?: number;
        error?: string;
      };
      if (!response.ok || !data.ok) {
        setActorsError(data.error || "Could not load level actors from UE 4.27.2.");
        return;
      }
      setActors(data.actors ?? []);
      setActorTotal(data.total ?? data.actors?.length ?? 0);
    } catch (err) {
      setActorsError(err instanceof Error ? err.message : "Request failed.");
    } finally {
      setActorsLoading(false);
    }
  };

  const filteredActors = useMemo(() => {
    const q = actorQuery.trim().toLowerCase();
    if (!q) return actors;
    return actors.filter(
      (a) =>
        a.label.toLowerCase().includes(q) ||
        a.className.toLowerCase().includes(q) ||
        a.name.toLowerCase().includes(q)
    );
  }, [actors, actorQuery]);

  return (
    <div className="h-full overflow-y-auto px-4 py-6 lg:px-8">
      <div className="mx-auto max-w-5xl space-y-6 pb-10">
        {isCloudHost && (
          <div className="flex items-start gap-3 rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-3.5 text-sm text-amber-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
            <p className="leading-relaxed">
              <strong className="font-semibold text-amber-100">Running in cloud preview:</strong>{" "}
              This page cannot reach <code className="font-mono text-xs">127.0.0.1</code> on your PC directly. Follow the setup guide below to export and run UE4.27 Bench locally alongside Unreal Engine 4.27.2 for full live control.
            </p>
          </div>
        )}

        {/* Live connection strip */}
        <section className="rounded-xl border border-line bg-surface p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-ink">
                Unreal Engine 4.27.2 Local Bridge
              </h2>
              <p className="mt-1 text-xs text-ink-muted">
                Connects strictly over localhost to execute Python scripts, inspect levels, and send console commands inside an open editor.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void onCheckStatus()}
              disabled={checking}
              className="inline-flex items-center gap-2 rounded-md bg-accent px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-accent-hover disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${checking ? "animate-spin" : ""}`} />
              <span>{checking ? "Checking..." : "Test connection"}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 border-t border-line pt-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-lg border border-line bg-canvas p-3">
              <p className="text-xs text-ink-faint">Python Bridge</p>
              <div className="mt-1.5 flex items-center gap-1.5 text-sm font-medium">
                {status?.bridge.connected ? (
                  <>
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                    <span className="text-emerald-300">Connected</span>
                  </>
                ) : (
                  <>
                    <XCircle className="h-4 w-4 shrink-0 text-ink-faint" />
                    <span className="text-ink-muted">Offline</span>
                  </>
                )}
              </div>
              <p className="mt-1 font-mono text-xs text-ink-faint tabular-nums">
                127.0.0.1:{config.bridgePort}
              </p>
            </div>

            <div className="rounded-lg border border-line bg-canvas p-3">
              <p className="text-xs text-ink-faint">Remote Control API</p>
              <div className="mt-1.5 flex items-center gap-1.5 text-sm font-medium">
                {status?.remoteControl.connected ? (
                  <>
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                    <span className="text-emerald-300">Connected</span>
                  </>
                ) : (
                  <>
                    <XCircle className="h-4 w-4 shrink-0 text-ink-faint" />
                    <span className="text-ink-muted">Offline</span>
                  </>
                )}
              </div>
              <p className="mt-1 font-mono text-xs text-ink-faint tabular-nums">
                127.0.0.1:{config.rcPort}
              </p>
            </div>

            <div className="rounded-lg border border-line bg-canvas p-3">
              <p className="text-xs text-ink-faint">Active Map</p>
              <p className="mt-1.5 truncate font-mono text-sm font-medium text-ink">
                {status?.bridge.info?.mapName || "Not detected"}
              </p>
              <p className="mt-1 text-xs text-ink-faint tabular-nums">
                {status?.bridge.info?.actorCount !== undefined
                  ? `${status.bridge.info.actorCount} actors loaded`
                  : "Waiting for bridge"}
              </p>
            </div>

            <div className="rounded-lg border border-line bg-canvas p-3">
              <p className="text-xs text-ink-faint">Engine Version</p>
              <p className="mt-1.5 truncate font-mono text-sm font-medium text-ink tabular-nums">
                {status?.bridge.info?.engineVersion || "UE 4.27.2 target"}
              </p>
              <p className="mt-1 text-xs text-ink-faint tabular-nums">
                {status?.bridge.info?.selectedActors
                  ? `${status.bridge.info.selectedActors.length} selected`
                  : "Python 3.7 main-thread"}
              </p>
            </div>
          </div>
        </section>

        {/* Sub-navigation */}
        <div className="flex flex-wrap items-center gap-1 rounded-lg border border-line bg-surface p-1">
          {(
            [
              { id: "setup", label: "Setup Guide & Files" },
              { id: "control", label: "Live Console & Python" },
              { id: "actors", label: "Level Actor Inspector" },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`rounded-md px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                tab === item.id
                  ? "bg-accent text-white"
                  : "text-ink-muted hover:bg-elevated hover:text-ink"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Tab 1: Setup Guide & Downloadable Files */}
        {tab === "setup" && (
          <div className="space-y-6">
            <section className="rounded-xl border border-line bg-surface p-5 space-y-4">
              <h3 className="text-base font-semibold text-ink">
                Bridge Paths &amp; Ports
              </h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <label className="block space-y-1 text-xs text-ink-muted">
                  <span>Python bridge port</span>
                  <input
                    type="number"
                    min={1024}
                    max={65535}
                    value={config.bridgePort}
                    onChange={(e) =>
                      onUpdateConfig({
                        ...config,
                        bridgePort: Number(e.target.value) || 30015,
                      })
                    }
                    className="w-full rounded-md border border-line bg-canvas px-3 py-2 font-mono text-xs text-ink tabular-nums focus:border-accent focus:outline-none"
                  />
                </label>
                <label className="block space-y-1 text-xs text-ink-muted">
                  <span>Remote Control port</span>
                  <input
                    type="number"
                    min={1024}
                    max={65535}
                    value={config.rcPort}
                    onChange={(e) =>
                      onUpdateConfig({
                        ...config,
                        rcPort: Number(e.target.value) || 30010,
                      })
                    }
                    className="w-full rounded-md border border-line bg-canvas px-3 py-2 font-mono text-xs text-ink tabular-nums focus:border-accent focus:outline-none"
                  />
                </label>
                <label className="block space-y-1 text-xs text-ink-muted">
                  <span>UE 4.27 install path</span>
                  <input
                    type="text"
                    value={config.ueInstallPath}
                    onChange={(e) =>
                      onUpdateConfig({ ...config, ueInstallPath: e.target.value })
                    }
                    className="w-full rounded-md border border-line bg-canvas px-3 py-2 font-mono text-xs text-ink focus:border-accent focus:outline-none"
                  />
                </label>
                <label className="block space-y-1 text-xs text-ink-muted">
                  <span>Project .uproject path</span>
                  <input
                    type="text"
                    value={config.projectPath}
                    onChange={(e) =>
                      onUpdateConfig({ ...config, projectPath: e.target.value })
                    }
                    className="w-full rounded-md border border-line bg-canvas px-3 py-2 font-mono text-xs text-ink focus:border-accent focus:outline-none"
                  />
                </label>
              </div>
            </section>

            <section className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
              <div className="p-5 space-y-2">
                <h3 className="text-base font-semibold text-ink">
                  01. Enable 3 built-in plugins in Unreal Engine 4.27.2
                </h3>
                <p className="text-sm text-[#D8DCE3]">
                  Open your project, go to <code className="rounded bg-subtle px-1.5 py-0.5 font-mono text-xs">Edit → Plugins</code>, enable these three built-in plugins, then click <strong>Restart Now</strong>:
                </p>
                <ul className="list-disc space-y-1 pl-5 text-sm text-[#D8DCE3]">
                  <li><strong>Python Editor Script Plugin</strong> (lets external scripts create assets, spawn actors, edit transforms, and save levels)</li>
                  <li><strong>Editor Scripting Utilities</strong> (provides <code className="font-mono text-xs">EditorLevelLibrary</code> and <code className="font-mono text-xs">EditorAssetLibrary</code>)</li>
                  <li><strong>Remote Control API</strong> (optional built-in HTTP server on port <span className="font-mono tabular-nums">{config.rcPort}</span> for calling exposed Blueprint functions and properties)</li>
                </ul>
              </div>

              <div className="p-5 space-y-2">
                <h3 className="text-base font-semibold text-ink">
                  02. Run UE4.27 Bench locally on the same PC
                </h3>
                <p className="text-sm text-[#D8DCE3]">
                  Export or push this app to GitHub, clone it onto the PC running Unreal Engine 4.27.2, add your key to <code className="font-mono text-xs">.env</code>, and start it:
                </p>
                <CodeBlock
                  language="bash"
                  label="Local terminal (PowerShell / cmd)"
                  code={`npm install\n# Create .env with: GEMINI_API_KEY="your_key_here"\nnpm run dev\n# Open http://localhost:3000 in your browser (or inside UE 4.27's Web Browser tab)`}
                />
              </div>

              <div className="p-5 space-y-2">
                <h3 className="text-base font-semibold text-ink">
                  03. Save and run ue427_bridge.py inside UE 4.27.2
                </h3>
                <p className="text-sm text-[#D8DCE3]">
                  Save the script below anywhere on disk (for example inside your project folder). In UE 4.27.2 run <code className="rounded bg-subtle px-1.5 py-0.5 font-mono text-xs">File → Execute Python Script...</code> and pick <strong>ue427_bridge.py</strong>. Every command executes safely on UE4&apos;s main Slate tick thread with full undo support.
                </p>
                <CodeBlock
                  language="python"
                  label="ue427_bridge.py"
                  downloadName="ue427_bridge.py"
                  code={bridgePy}
                />
              </div>

              <div className="p-5 space-y-2">
                <h3 className="text-base font-semibold text-ink">
                  04. Optional auto-start launcher &amp; DefaultEngine.ini
                </h3>
                <p className="text-sm text-[#D8DCE3]">
                  Save <code className="font-mono text-xs">Start_UE4_With_Bridge.bat</code> next to <code className="font-mono text-xs">ue427_bridge.py</code> to open UE 4.27.2 with the bridge running automatically. Append the INI snippet to <code className="font-mono text-xs">Config/DefaultEngine.ini</code> to auto-start UE4&apos;s built-in Remote Control server.
                </p>
                <CodeBlock
                  language="bash"
                  label="Start_UE4_With_Bridge.bat"
                  downloadName="Start_UE4_With_Bridge.bat"
                  code={launcherBat}
                />
                <CodeBlock
                  language="ini"
                  label="Config/DefaultEngine.ini (append)"
                  code={rcIni}
                />
              </div>
            </section>
          </div>
        )}

        {/* Tab 2: Live Console & Python Runner */}
        {tab === "control" && (
          <div className="space-y-6">
            <form
              onSubmit={(e) => void handleExecConsole(e)}
              className="rounded-xl border border-line bg-surface p-5 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-semibold text-ink">
                  Send UE 4.27.2 Console Command
                </h3>
                <span className="text-xs text-ink-faint">
                  {anyConnected ? "Live target ready" : "Start local bridge first"}
                </span>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  type="text"
                  value={consoleCmd}
                  onChange={(e) => setConsoleCmd(e.target.value)}
                  placeholder="stat fps, stat unit, ShowFlag.Collision 1, ..."
                  className="flex-1 rounded-md border border-line bg-canvas px-3 py-2 font-mono text-xs text-ink focus:border-accent focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={execLoading || !consoleCmd.trim()}
                  className="inline-flex items-center justify-center gap-2 rounded-md bg-accent px-4 py-2 text-xs font-medium text-white hover:bg-accent-hover disabled:opacity-45 whitespace-nowrap"
                >
                  <Terminal className="h-3.5 w-3.5" />
                  <span>Execute</span>
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {["stat fps", "stat unit", "stat gpu", "ShowFlag.Collision 1", "viewmode shadercomplexity"].map(
                  (cmd) => (
                    <button
                      key={cmd}
                      type="button"
                      onClick={() => {
                        setConsoleCmd(cmd);
                        void handleExecConsole(undefined, cmd);
                      }}
                      className="rounded-md border border-line bg-canvas px-2.5 py-1 font-mono text-xs text-ink-muted hover:bg-elevated hover:text-ink"
                    >
                      {cmd}
                    </button>
                  )
                )}
              </div>
            </form>

            <section className="rounded-xl border border-line bg-surface p-5 space-y-4">
              <div>
                <h3 className="text-base font-semibold text-ink">
                  Run UE 4.27.2 Python Script
                </h3>
                <p className="mt-1 text-xs text-ink-muted">
                  Full control over actors, components, folders, materials, lighting, redirects, and saving levels via UE4&apos;s Python API.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {BRIDGE_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setPythonCode(preset.code)}
                    className="rounded-lg border border-line bg-canvas p-3 text-left transition-colors hover:bg-elevated"
                  >
                    <p className="text-xs font-medium text-ink">{preset.label}</p>
                    <p className="mt-0.5 text-xs text-ink-faint">{preset.description}</p>
                  </button>
                ))}
              </div>

              <textarea
                rows={9}
                value={pythonCode}
                onChange={(e) => setPythonCode(e.target.value)}
                spellCheck={false}
                className="w-full rounded-lg border border-line bg-[#111317] p-4 font-mono text-xs leading-relaxed text-[#E3E7EE] focus:border-accent focus:outline-none"
              />

              <div className="flex items-center justify-between gap-3">
                <span className="text-xs text-ink-faint">
                  Tip: In the Assistant tab, any <code className="font-mono">python</code> block also has a <strong>Run in UE4</strong> button.
                </span>
                <button
                  type="button"
                  disabled={execLoading || !pythonCode.trim()}
                  onClick={() => void handleExecPython()}
                  className="inline-flex items-center gap-2 rounded-md bg-accent px-4 py-2 text-xs font-medium text-white hover:bg-accent-hover disabled:opacity-45 whitespace-nowrap"
                >
                  <Play className="h-3.5 w-3.5" />
                  <span>{execLoading ? "Running..." : "Run Python in UE4"}</span>
                </button>
              </div>

              {lastResult && (
                <div
                  className={`rounded-lg border p-3.5 font-mono text-xs whitespace-pre-wrap ${
                    lastResult.ok
                      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-200"
                      : "border-red-500/35 bg-red-500/10 text-red-200"
                  }`}
                >
                  <p className="mb-1 font-sans text-xs font-semibold">
                    {lastResult.ok ? "Execution succeeded" : "Execution failed"}
                  </p>
                  {lastResult.output || lastResult.error || "Done."}
                </div>
              )}
            </section>
          </div>
        )}

        {/* Tab 3: Level Actor Inspector */}
        {tab === "actors" && (
          <section className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative w-full sm:w-72">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-faint" />
                <input
                  type="text"
                  value={actorQuery}
                  onChange={(e) => setActorQuery(e.target.value)}
                  placeholder="Filter actors by name or class..."
                  className="w-full rounded-md border border-line bg-surface py-2 pl-9 pr-3 text-xs text-ink placeholder:text-ink-faint focus:border-accent focus:outline-none"
                />
              </div>
              <div className="flex items-center gap-3">
                {actorTotal > 0 && (
                  <span className="text-xs text-ink-muted tabular-nums">
                    Showing {filteredActors.length} of {actorTotal}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => void handleLoadActors()}
                  disabled={actorsLoading}
                  className="inline-flex items-center gap-2 rounded-md bg-accent px-4 py-2 text-xs font-medium text-white hover:bg-accent-hover disabled:opacity-50 whitespace-nowrap"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${actorsLoading ? "animate-spin" : ""}`} />
                  <span>{actorsLoading ? "Loading..." : "Refresh level actors"}</span>
                </button>
              </div>
            </div>

            {actorsError && (
              <div className="rounded-lg border border-red-500/35 bg-red-500/10 px-4 py-3 text-xs text-red-200">
                {actorsError}
              </div>
            )}

            <div className="overflow-x-auto rounded-xl border border-line bg-surface">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-line text-xs font-medium text-ink-muted">
                    <th className="px-4 py-3">Label</th>
                    <th className="px-4 py-3">Class</th>
                    <th className="px-4 py-3 text-right">X</th>
                    <th className="px-4 py-3 text-right">Y</th>
                    <th className="px-4 py-3 text-right">Z</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {filteredActors.map((a) => (
                    <tr key={a.name} className="hover:bg-elevated/60">
                      <td className="px-4 py-2.5 text-sm font-medium text-ink">{a.label}</td>
                      <td className="px-4 py-2.5 font-mono text-xs text-ink-muted">{a.className}</td>
                      <td className="px-4 py-2.5 text-right font-mono text-xs text-[#D8DCE3] tabular-nums">
                        {a.location[0].toFixed(1)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-xs text-[#D8DCE3] tabular-nums">
                        {a.location[1].toFixed(1)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-xs text-[#D8DCE3] tabular-nums">
                        {a.location[2].toFixed(1)}
                      </td>
                    </tr>
                  ))}
                  {filteredActors.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-4 py-10 text-center text-sm text-ink-muted">
                        {actors.length === 0
                          ? "Click \"Refresh level actors\" once your local UE 4.27.2 Python Bridge is running."
                          : "No actors match your search."}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
